import {
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { verify } from 'node:crypto';
import { credentials } from '@grpc/grpc-js';
import { GrpcTransport } from '@protobuf-ts/grpc-transport';
import {
  AccountAddress,
  BlockHash,
  buildBasicAccountSigner,
  ConcordiumGRPCClient,
  DataBlob,
  Transaction,
  TransactionExpiry,
  TransactionHash,
} from '@concordium/web-sdk';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import {
  TESTNET_GENESIS_HASH,
  TESTNET_PAYMENT_NETWORK,
} from '../../config/wallet-network.js';
import { CanonicalJsonHelpers } from '../../helpers/canonical-json.js';
import { PaymentTransactionHelpers } from '../../helpers/payment-transaction.js';
import type {
  AgentRun,
  ReportAnchorAttempt,
  SignedReceipt,
} from '../../types/run.js';
import { StorageService } from '../storage/storage.service.js';

@Injectable()
export class ReportAnchoringService implements OnModuleInit, OnModuleDestroy {
  private readonly transport = new GrpcTransport({
    host: 'grpc.testnet.concordium.com:20000',
    channelCredentials: credentials.createSsl(),
    timeout: 10_000,
  });
  private readonly chain = new ConcordiumGRPCClient(this.transport);
  private readonly logger = new Logger(ReportAnchoringService.name);
  private timer?: ReturnType<typeof setInterval>;
  private work?: Promise<void>;

  constructor(
    private readonly storage: StorageService,
    @Inject(ENVIRONMENT) private readonly environment: Environment,
  ) {}

  onModuleInit(): void {
    if (!this.environment.REPORT_ANCHOR_ACCOUNT) return;
    this.timer = setInterval(() => this.drain(), 2500);
    this.timer.unref();
    this.drain();
  }

  private drain(): void {
    if (this.work) return;
    this.work = this.storage
      .nextReportAnchor()
      .then((run) => {
        if (run) return this.process(run);
      })
      .catch(() => {
        this.logger.warn('Could not persist report anchor state');
      })
      .finally(() => {
        this.work = undefined;
      });
  }

  private async process(run: AgentRun): Promise<void> {
    try {
      await this.anchor(run);
    } catch (error) {
      this.logger.warn(
        error instanceof Error ? error.message : 'Report anchor failed',
      );
      if (
        error instanceof ConflictException &&
        run.receipt &&
        run.receipt.anchoring !== 'failed'
      ) {
        run.receipt.anchoring = 'failed';
        await this.storage.saveRun(run);
      }
    }
  }

  async queue(run: AgentRun): Promise<SignedReceipt> {
    const receipt = this.signedReceipt(run);
    if (
      receipt.anchoring === 'anchored' ||
      receipt.anchoring === 'queued' ||
      receipt.anchoring === 'pending'
    )
      return receipt;
    this.requirePublisher();
    const queued = { ...receipt, anchoring: 'queued' as const };
    return (await this.storage.updateRun(run, { ...run, receipt: queued }))
      ? queued
      : this.signedReceipt(await this.storage.getRun(run.id));
  }

  async anchor(run: AgentRun): Promise<SignedReceipt> {
    const receipt = this.signedReceipt(run);
    if (receipt.anchoring === 'anchored') return receipt;
    this.requirePublisher();
    const digest = receipt.reportDigest;
    try {
      const consensus = await this.chain.getConsensusStatus();
      if (
        BlockHash.toHexString(consensus.genesisBlock) !== TESTNET_GENESIS_HASH
      )
        throw new ServiceUnavailableException(
          'Could not verify the Concordium Testnet network',
        );

      const saved = await this.storage.findReportAnchorAttempt(run.id);
      if (saved) {
        if (saved.digest !== digest)
          throw new ConflictException(
            'The pending anchor belongs to a different report digest',
          );
        const hash = TransactionHash.fromHexString(saved.transaction);
        const status = await this.chain
          .getBlockItemStatus(hash)
          .catch((error) => {
            if (error?.code === 'NOT_FOUND') return undefined;
            throw error;
          });
        if (status?.status === 'finalized') {
          const summary = status.outcome.summary;
          if (
            summary?.type === 'accountTransaction' &&
            summary.transactionType === 'registerData'
          ) {
            if (
              summary.sender.address !== saved.publisher ||
              summary.dataRegistered.data !== digest
            )
              throw new ConflictException(
                'The finalized transaction does not match this report',
              );
            receipt.anchoring = 'anchored';
            await this.storage.finishReportAnchorAttempt(run);
            return receipt;
          }
          await this.resetAttempt(run, receipt);
          throw new ConflictException(
            'Testnet rejected the anchoring transaction. Try again to create a new anchor.',
          );
        }
        if (!status) {
          if (saved.expiresAt > Date.now()) await this.submit(saved);
          else {
            const block = await this.chain.getBlockInfo(
              consensus.lastFinalizedBlock,
            );
            if (block.blockSlotTime.getTime() >= saved.expiresAt) {
              await this.resetAttempt(run, receipt);
              throw new ConflictException(
                'The pending anchor expired. Try again to create a new anchor.',
              );
            }
          }
        }
        return receipt;
      }

      const sender = AccountAddress.fromBase58(
        this.environment.REPORT_ANCHOR_ACCOUNT,
      );
      const { nonce, allFinal } = await this.chain.getNextAccountNonce(sender);
      if (!allFinal) return receipt;
      const expiry = Math.floor(Date.now() / 1000) + 180;
      const signed = await Transaction.sign(
        Transaction.registerData({
          data: new DataBlob(
            Uint8Array.from(Buffer.from(digest, 'hex')).buffer,
          ),
        })
          .addMetadata({
            sender,
            nonce,
            expiry: TransactionExpiry.fromEpochSeconds(expiry),
          })
          .build(),
        buildBasicAccountSigner(this.environment.REPORT_ANCHOR_KEY),
      );
      const anchor = {
        network: TESTNET_PAYMENT_NETWORK,
        publisher: sender.address,
        transaction: PaymentTransactionHelpers.hash(
          Transaction.finalize(signed),
        ),
      };
      const attempt: ReportAnchorAttempt = {
        ...anchor,
        digest,
        expiresAt: expiry * 1000,
        signedTransaction: Transaction.toJSONString(signed),
      };
      receipt.anchoring = 'pending';
      receipt.anchor = anchor;
      await this.storage.saveReportAnchorAttempt(run, attempt);
      await this.submit(attempt);
      return receipt;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException(
        'Could not reach Concordium Testnet. Check the report anchor again.',
      );
    }
  }

  private signedReceipt(run: AgentRun): SignedReceipt {
    const { receipt, report } = run;
    if (run.stage !== 'completed' || !report || !receipt)
      throw new ConflictException(
        'Only completed, signed reports can be anchored',
      );
    if (!this.hasValidSignature(receipt, CanonicalJsonHelpers.digest(report)))
      throw new ConflictException('The report signature could not be verified');
    return receipt;
  }

  private requirePublisher(): void {
    if (!this.environment.REPORT_ANCHOR_ACCOUNT)
      throw new ServiceUnavailableException(
        'Testnet report anchoring is not configured',
      );
  }

  private hasValidSignature(receipt: SignedReceipt, digest: string): boolean {
    try {
      return (
        receipt.reportDigest === digest &&
        verify(
          null,
          Buffer.from(digest),
          receipt.publicKey,
          Buffer.from(receipt.signature, 'base64'),
        )
      );
    } catch {
      return false;
    }
  }

  private async submit(attempt: ReportAnchorAttempt) {
    const signed = Transaction.signableFromJSON(
      JSON.parse(attempt.signedTransaction),
    );
    const transaction = Transaction.finalize(signed);
    if (PaymentTransactionHelpers.hash(transaction) !== attempt.transaction)
      throw new ConflictException('The saved anchor transaction is invalid');
    const hash = await this.chain.sendTransaction(transaction);
    if (TransactionHash.toHexString(hash) !== attempt.transaction)
      throw new ServiceUnavailableException(
        'Testnet returned an unexpected transaction hash. Check the anchor again.',
      );
  }

  private async resetAttempt(run: AgentRun, receipt: SignedReceipt) {
    receipt.anchoring = 'failed';
    delete receipt.anchor;
    await this.storage.finishReportAnchorAttempt(run);
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.timer);
    try {
      await this.work;
    } finally {
      this.transport.close();
    }
  }
}

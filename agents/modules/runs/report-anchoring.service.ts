import {
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  OnModuleDestroy,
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
export class ReportAnchoringService implements OnModuleDestroy {
  private readonly transport = new GrpcTransport({
    host: 'grpc.testnet.concordium.com:20000',
    channelCredentials: credentials.createSsl(),
    timeout: 10_000,
  });
  private readonly chain = new ConcordiumGRPCClient(this.transport);
  private busy = false;

  constructor(
    private readonly storage: StorageService,
    @Inject(ENVIRONMENT) private readonly environment: Environment,
  ) {}

  async anchor(run: AgentRun): Promise<SignedReceipt> {
    const { receipt, report } = run;
    if (run.stage !== 'completed' || !report || !receipt)
      throw new ConflictException(
        'Only completed, signed reports can be anchored',
      );
    const digest = CanonicalJsonHelpers.digest(report);
    if (!this.hasValidSignature(receipt, digest))
      throw new ConflictException('The report signature could not be verified');
    if (receipt.anchoring === 'anchored') return receipt;
    if (!this.environment.REPORT_ANCHOR_ACCOUNT)
      throw new ServiceUnavailableException(
        'Testnet report anchoring is not configured',
      );
    if (this.busy)
      throw new ConflictException(
        'Another report anchor is being checked. Try again shortly.',
      );
    this.busy = true;
    try {
      const consensus = await this.chain.getConsensusStatus();
      if (
        BlockHash.toHexString(consensus.genesisBlock) !== TESTNET_GENESIS_HASH
      )
        throw new ServiceUnavailableException(
          'Could not verify the Concordium Testnet network',
        );

      const saved = this.storage.findReportAnchorAttempt(run.id);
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
            this.storage.finishReportAnchorAttempt(run);
            return receipt;
          }
          this.resetAttempt(run, receipt);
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
              this.resetAttempt(run, receipt);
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
      if (!allFinal)
        throw new ConflictException(
          'The anchor publisher has a pending Testnet transaction. Try again shortly.',
        );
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
      this.storage.saveReportAnchorAttempt(run, attempt);
      await this.submit(attempt);
      return receipt;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException(
        'Could not reach Concordium Testnet. Check the report anchor again.',
      );
    } finally {
      this.busy = false;
    }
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

  private resetAttempt(run: AgentRun, receipt: SignedReceipt) {
    receipt.anchoring = 'not_anchored';
    delete receipt.anchor;
    this.storage.finishReportAnchorAttempt(run);
  }

  onModuleDestroy(): void {
    this.transport.close();
  }
}

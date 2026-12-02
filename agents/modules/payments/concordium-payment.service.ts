import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { credentials } from '@grpc/grpc-js';
import { GrpcTransport } from '@protobuf-ts/grpc-transport';
import {
  AccountAddress,
  BlockHash,
  buildBasicAccountSigner,
  CcdAmount,
  ConcordiumGRPCClient,
  Transaction,
  TransactionHash,
} from '@concordium/web-sdk';
import { ExactConcordiumScheme } from '@x402/concordium/exact/facilitator';
import type { PaymentPayload } from '@x402/core/types';
import { z } from 'zod';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import {
  TESTNET_GENESIS_HASH,
  TESTNET_PAYMENT_NETWORK,
} from '../../config/wallet-network.js';
import { CanonicalJsonHelpers } from '../../helpers/canonical-json.js';
import { PaymentTransactionHelpers } from '../../helpers/payment-transaction.js';
import type {
  PaymentState,
  ScreeningPayment,
  ScreeningPaymentJob,
} from '../../types/screening-payment.js';

const partialSchema = z
  .object({
    sender: z.string(),
    signedTransaction: z
      .object({
        version: z.literal(1),
        header: z
          .object({
            nonce: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
          })
          .passthrough(),
        payload: z.record(z.string(), z.unknown()),
        signatures: z
          .object({
            sender: z
              .object({
                '0': z
                  .object({ '0': z.string().regex(/^[0-9a-f]{128}$/i) })
                  .strict(),
              })
              .strict(),
            sponsor: z.object({}).strict().optional(),
          })
          .strict(),
      })
      .strict(),
  })
  .strict();

@Injectable()
export class ConcordiumPaymentService implements OnModuleDestroy {
  private readonly transport = new GrpcTransport({
    host: 'grpc.testnet.concordium.com:20000',
    channelCredentials: credentials.createSsl(),
    timeout: 10000,
  });
  private readonly client = new ConcordiumGRPCClient(this.transport);

  constructor(@Inject(ENVIRONMENT) private readonly environment: Environment) {}

  async prepare(
    job: ScreeningPaymentJob,
    payload: PaymentPayload,
  ): Promise<Extract<PaymentState, { status: 'pending' }>> {
    const offer = job.quote.accepts[0];
    const proof = partialSchema.safeParse(payload?.payload);
    if (
      !proof.success ||
      proof.data.sender !== job.buyer ||
      payload.x402Version !== 2 ||
      payload.resource?.url !== job.quote.resource.url ||
      !payload.accepted ||
      CanonicalJsonHelpers.digest(payload.accepted) !==
        CanonicalJsonHelpers.digest(offer)
    ) {
      throw new BadRequestException('Payment proof does not match this quote');
    }
    const tx = proof.data.signedTransaction;
    const expected = JSON.parse(
      Transaction.toJSONString(
        PaymentTransactionHelpers.build(
          job.id,
          offer,
          job.buyer,
          tx.header.nonce,
        ),
      ),
    );
    if (
      CanonicalJsonHelpers.digest(tx.header) !==
        CanonicalJsonHelpers.digest(expected.header) ||
      CanonicalJsonHelpers.digest(tx.payload) !==
        CanonicalJsonHelpers.digest(expected.payload)
    ) {
      throw new BadRequestException(
        'Signed transaction does not match the quoted transfer',
      );
    }
    await this.checkNetwork();
    const facilitator = new ExactConcordiumScheme({
      signer: {
        getAddress: () => this.environment.PAID_SCREENING_SPONSOR,
        getNetwork: () => TESTNET_PAYMENT_NETWORK,
        getAccountInfo: (address) =>
          this.client.getAccountInfo(AccountAddress.fromBase58(address)),
        // submission goes through the persisted transaction below
        addSponsorSignature: async () => {
          throw new Error('Use the persisted settlement path');
        },
        submitTransaction: async () => {
          throw new Error('Use the persisted settlement path');
        },
        waitForFinalization: async () => {
          throw new Error('Use the persisted settlement path');
        },
        getTokenBalance: async () => undefined,
        getTokenDecimals: async () => 0,
      },
    });
    const verified = await facilitator.verify(payload, offer);
    if (!verified.isValid || verified.payer !== job.buyer)
      throw new BadRequestException('Testnet payment could not be verified');
    const signable = Transaction.signableFromJSON(tx);
    if (signable.version !== 1)
      throw new BadRequestException('Sponsored payment required');
    const sponsored = await Transaction.sponsor(
      signable,
      buildBasicAccountSigner(this.environment.PAID_SCREENING_SPONSOR_KEY),
    );
    const finalized = Transaction.finalize(sponsored);
    return {
      status: 'pending',
      signedTransaction: Transaction.toJSONString(sponsored),
      transaction: PaymentTransactionHelpers.hash(finalized),
    };
  }

  async prepareBrowser(job: ScreeningPaymentJob): Promise<string> {
    const consensus = await this.checkNetwork();
    const buyer = AccountAddress.fromBase58(job.buyer);
    const [{ nonce, allFinal }, account] = await Promise.all([
      this.client.getNextAccountNonce(buyer),
      this.client.getAccountInfo(buyer, consensus.lastFinalizedBlock),
    ]);
    const offer = job.quote.accepts[0];
    if (CcdAmount.toMicroCcd(account.accountAvailableBalance).lt(offer.amount))
      throw new BadRequestException(
        'Your Testnet wallet does not have enough available CCD for this payment',
      );
    const sequence = Number(nonce.toJSON());
    if (!allFinal || !Number.isSafeInteger(sequence))
      throw new ConflictException(
        'Wait for the buyer’s previous Testnet transaction to finalize',
      );
    const transfer = PaymentTransactionHelpers.build(
      job.id,
      offer,
      job.buyer,
      sequence,
    );
    const sponsored = await Transaction.sponsor(
      transfer,
      buildBasicAccountSigner(this.environment.PAID_SCREENING_SPONSOR_KEY),
    );
    return Transaction.toJSONString(sponsored);
  }

  async confirmBrowser(job: ScreeningPaymentJob, transaction: string) {
    await this.checkNetwork();
    const status = await this.client
      .getBlockItemStatus(TransactionHash.fromHexString(transaction))
      .catch((error) => {
        if (error?.code === 'NOT_FOUND') return undefined;
        throw error;
      });
    if (status?.status !== 'finalized') return undefined;
    const summary = status.outcome.summary;
    const offer = job.quote.accepts[0];
    if (
      summary?.type !== 'accountTransaction' ||
      summary.transactionType !== 'transferWithMemo' ||
      summary.sender.address !== job.buyer ||
      summary.sponsor?.sponsor.address !== offer.extra.feePayer ||
      summary.transfer.to.address !== offer.payTo ||
      CcdAmount.toMicroCcd(summary.transfer.amount).toString() !==
        offer.amount ||
      summary.memo.memo !==
        Buffer.from(PaymentTransactionHelpers.memo(job.id)).toString('hex')
    )
      throw new BadRequestException(
        'This finalized transaction does not match the screening quote',
      );
    return this.payment(job, transaction);
  }

  async confirm(
    job: ScreeningPaymentJob,
    state: Extract<PaymentState, { status: 'pending' }>,
  ): Promise<Exclude<PaymentState, { status: 'quoted' | 'browser' }>> {
    const signed = Transaction.finalize(
      Transaction.signableFromJSON(JSON.parse(state.signedTransaction)),
    );
    const transaction = PaymentTransactionHelpers.hash(signed);
    if (
      transaction !== state.transaction &&
      Buffer.from(Transaction.getAccountTransactionHash(signed)).toString(
        'hex',
      ) !== state.transaction
    )
      throw new ServiceUnavailableException(
        'Saved payment could not be verified',
      );

    const pending = { ...state, transaction };
    const consensus = await this.checkNetwork();
    const hash = TransactionHash.fromHexString(transaction);
    const offer = job.quote.accepts[0];
    const status = await this.client.getBlockItemStatus(hash).catch((error) => {
      if (error?.code === 'NOT_FOUND') return undefined;
      throw error;
    });
    if (!status) {
      const block = await this.client.getBlockInfo(
        consensus.lastFinalizedBlock,
      );
      if (block.blockSlotTime.getTime() >= job.expiresAt)
        return { status: 'rejected', transaction };
      if (Date.now() < job.expiresAt) {
        // replaying identical bytes can only submit the same transaction hash
        const submitted = await this.client
          .sendTransaction(signed)
          .catch(() => undefined);
        if (submitted && TransactionHash.toHexString(submitted) !== transaction)
          throw new ServiceUnavailableException(
            'The Testnet node returned an unexpected transaction hash',
          );
      }
      return pending;
    }
    if (status.status !== 'finalized') return pending;
    const summary = status.outcome.summary;
    if (summary?.type !== 'accountTransaction') return pending;
    if (summary.transactionType === 'failed')
      return { status: 'rejected', transaction };
    if (
      summary.transactionType !== 'transferWithMemo' ||
      summary.sender.address !== job.buyer ||
      summary.sponsor?.sponsor.address !== offer.extra.feePayer ||
      summary.transfer.to.address !== offer.payTo ||
      CcdAmount.toMicroCcd(summary.transfer.amount).toString() !== offer.amount
    ) {
      throw new ServiceUnavailableException(
        'Finalized payment could not be verified',
      );
    }
    return { status: 'settled', payment: this.payment(job, transaction) };
  }

  private payment(
    job: ScreeningPaymentJob,
    transaction: string,
  ): ScreeningPayment {
    const offer = job.quote.accepts[0];
    return {
      scheme: 'exact',
      network: TESTNET_PAYMENT_NETWORK,
      asset: 'CCD',
      amount: offer.amount,
      payer: job.buyer,
      payTo: offer.payTo,
      transaction,
    };
  }

  private async checkNetwork() {
    const consensus = await this.client.getConsensusStatus();
    if (BlockHash.toHexString(consensus.genesisBlock) !== TESTNET_GENESIS_HASH)
      throw new ServiceUnavailableException(
        'Could not verify the Concordium Testnet network',
      );
    return consensus;
  }

  onModuleDestroy() {
    this.transport.close();
  }
}

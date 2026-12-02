import { createHash } from 'node:crypto';
import {
  AccountAddress,
  Cbor,
  CcdAmount,
  DataBlob,
  SequenceNumber,
  Transaction,
  TransactionExpiry,
} from '@concordium/web-sdk';
import type { PaymentRequirements } from '@x402/core/types';

export abstract class PaymentTransactionHelpers {
  public static hash(transaction: Transaction.Finalized): string {
    // The node hashes the full block item, including the V1 transaction tag.
    return createHash('sha256')
      .update(Transaction.serializeBlockItem(transaction))
      .digest('hex');
  }

  public static memo(jobId: string) {
    return Uint8Array.from(Cbor.toBuffer(Cbor.encode(jobId)));
  }

  public static build(
    jobId: string,
    requirements: PaymentRequirements,
    buyer: string,
    nonce: number,
  ) {
    const memo = new DataBlob(this.memo(jobId).buffer);
    return Transaction.transfer(
      {
        toAddress: AccountAddress.fromBase58(requirements.payTo),
        amount: CcdAmount.fromMicroCcd(BigInt(requirements.amount)),
      },
      memo,
    )
      .addMetadata({
        sender: AccountAddress.fromBase58(buyer),
        nonce: SequenceNumber.create(nonce),
        expiry: TransactionExpiry.fromEpochSeconds(
          Number(requirements.extra.expiresAt),
        ),
      })
      .addSponsor(
        AccountAddress.fromBase58(String(requirements.extra.feePayer)),
      )
      .build();
  }
}

import { TESTNET_GENESIS_HASH } from '../../config/wallet-network.js';
import { setTimeout as delay } from 'node:timers/promises';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import {
  AccountAddress,
  verifyMessageSignature,
  BlockHash,
  ConcordiumGRPCClient,
} from '@concordium/web-sdk';
import type { AccountTransactionSignature } from '@concordium/web-sdk';
import { GrpcTransport } from '@protobuf-ts/grpc-transport';
import { credentials } from '@grpc/grpc-js';

@Injectable()
export class WalletVerifierService implements OnModuleDestroy {
  private readonly transport = new GrpcTransport({
    host: 'grpc.testnet.concordium.com:20000',
    channelCredentials: credentials.createSsl(),
    timeout: 10000,
  });
  private readonly client = new ConcordiumGRPCClient(this.transport);
  async verify(
    account: string,
    message: string,
    signature: AccountTransactionSignature,
  ): Promise<boolean> {
    const address = AccountAddress.fromBase58(account);
    const info = await this.finalizedAccount(address).catch(
      (error: unknown) => {
        if (
          !(error instanceof Error) ||
          !('code' in error) ||
          !['UNAVAILABLE', 'DEADLINE_EXCEEDED', 'NOT_FOUND'].includes(
            String(error.code),
          )
        )
          throw error;
        // A node behind the load balancer may not know the first finalized block yet.
        return delay(250).then(() => this.finalizedAccount(address));
      },
    );
    if (!info) return false;
    try {
      return await verifyMessageSignature(message, signature, info);
    } catch {
      return false;
    }
  }
  private async finalizedAccount(account: AccountAddress.Type) {
    const consensus = await this.client.getConsensusStatus();
    if (BlockHash.toHexString(consensus.genesisBlock) !== TESTNET_GENESIS_HASH)
      return undefined;
    return this.client.getAccountInfo(account, consensus.lastFinalizedBlock);
  }

  onModuleDestroy() {
    this.transport.close();
  }
}

import { TESTNET_GENESIS_HASH } from '../../config/wallet-network.js';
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
    const consensus = await this.client.getConsensusStatus();
    if (BlockHash.toHexString(consensus.genesisBlock) !== TESTNET_GENESIS_HASH)
      return false;
    const info = await this.client.getAccountInfo(
      AccountAddress.fromBase58(account),
      consensus.lastFinalizedBlock,
    );
    try {
      return await verifyMessageSignature(message, signature, info);
    } catch {
      return false;
    }
  }
  onModuleDestroy() {
    this.transport.close();
  }
}

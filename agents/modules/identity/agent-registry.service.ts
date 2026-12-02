import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { credentials } from '@grpc/grpc-js';
import { GrpcTransport } from '@protobuf-ts/grpc-transport';
import {
  AccountAddress,
  BlockHash,
  ConcordiumGRPCClient,
  Energy,
  Parameter,
  ReceiveName,
  ReturnValue,
} from '@concordium/web-sdk';
import {
  ENVIRONMENT,
  readSpecialistRegistry,
  type Environment,
} from '../../config/environment.js';
import { TESTNET_GENESIS_HASH } from '../../config/wallet-network.js';
import { AgentError } from '../../helpers/run-errors.js';
import { IdentityService } from './identity.service.js';

@Injectable()
export class AgentRegistryService implements OnModuleDestroy {
  private readonly transport = new GrpcTransport({
    host: 'grpc.testnet.concordium.com:20000',
    channelCredentials: credentials.createSsl(),
    timeout: 10000,
  });
  private readonly client = new ConcordiumGRPCClient(this.transport);
  private readonly registry;

  constructor(
    @Inject(ENVIRONMENT) environment: Environment,
    private readonly identity: IdentityService,
  ) {
    this.registry = readSpecialistRegistry(
      environment.SPECIALIST_REGISTRY_CONTRACT,
      environment.SPECIALIST_REGISTRY_OWNER,
    );
  }

  get configured(): boolean {
    return this.registry !== undefined;
  }

  async requireVerifiedSpecialist(): Promise<void> {
    const registry = this.registry;
    if (!registry) return;

    const owner = Buffer.from(AccountAddress.toBuffer(registry.owner)).toString(
      'hex',
    );
    const registration = this.identity.specialistRegistration();
    let verified = false;
    try {
      const consensus = await this.client.getConsensusStatus();
      if (
        BlockHash.toHexString(consensus.genesisBlock) !== TESTNET_GENESIS_HASH
      )
        throw new Error('Wrong network');

      const response = await this.client.invokeContract(
        {
          contract: registry.address,
          method: ReceiveName.fromString('trialtrust_registry.verify'),
          parameter: Parameter.fromHexString(owner + registration.parameter),
          energy: Energy.create(10000n),
        },
        consensus.lastFinalizedBlock,
      );
      if (response.tag === 'success' && response.returnValue)
        verified = ReturnValue.toHexString(response.returnValue) === '01';
    } catch {
      throw new AgentError(
        'SPECIALIST_REGISTRY_UNAVAILABLE',
        'Could not check the specialist registry on Concordium Testnet',
      );
    }

    if (!verified)
      throw new AgentError(
        'SPECIALIST_UNVERIFIED',
        'The specialist signing key and card could not be verified in the registry',
      );
  }

  onModuleDestroy(): void {
    this.transport.close();
  }
}

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { PaymentPayload } from '@x402/core/types';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import { TESTNET_PAYMENT_NETWORK } from '../../config/wallet-network.js';
import { AgentError } from '../../helpers/run-errors.js';
import { CanonicalJsonHelpers } from '../../helpers/canonical-json.js';
import { TrialCriteriaHelpers } from '../../helpers/trial-criteria.js';
import type { ScreeningPaymentJob } from '../../types/screening-payment.js';
import type { WalletSession } from '../../types/wallet-auth.js';
import type { ProvidedTrial } from '../trials/dto/provided-trial.dto.js';
import { AgentRegistryService } from '../identity/agent-registry.service.js';
import { RunsService } from '../runs/runs.service.js';
import { StorageService } from '../storage/storage.service.js';
import { ConcordiumPaymentService } from './concordium-payment.service.js';

@Injectable()
export class ScreeningPaymentService {
  private readonly processing = new Set<string>();
  constructor(
    private readonly storage: StorageService,
    private readonly runs: RunsService,
    private readonly concordium: ConcordiumPaymentService,
    private readonly registry: AgentRegistryService,
    @Inject(ENVIRONMENT) private readonly environment: Environment,
  ) {}

  quote(
    id: string,
    patientId: string,
    trial: ProvidedTrial,
    session?: WalletSession,
  ) {
    const buyer = this.requireBuyer(session);
    const input = { patientId, trials: [trial], maxTrials: 1 };
    const saved = this.storage.findPaymentJob(id);
    if (saved) {
      this.requireOwner(saved, buyer);
      if (
        CanonicalJsonHelpers.digest(saved.input) !==
        CanonicalJsonHelpers.digest(input)
      )
        throw new ConflictException(
          'This payment job already has a different screening request',
        );
      return this.view(saved);
    }
    if (this.storage.findRun(id))
      throw new ConflictException('Choose a new payment job identifier');
    this.runs.checkCapacity(input, buyer.owner);
    if (this.storage.getPatient(patientId).provenance !== 'synthetic')
      throw new BadRequestException(
        'Paid screening accepts synthetic cases only',
      );
    TrialCriteriaHelpers.providedTrial(trial);
    const expiresAt = Math.floor(Date.now() / 1000 + 300) * 1000;
    const job: ScreeningPaymentJob = {
      id,
      owner: buyer.owner,
      buyer: buyer.account,
      input,
      expiresAt,
      quote: {
        x402Version: 2,
        resource: {
          url: new URL(
            `/api/screening-payments/${id}/settle`,
            this.environment.CORS_ORIGIN,
          ).href,
          description: 'TrialTrust specialist screening',
          mimeType: 'application/json',
        },
        accepts: [
          {
            scheme: 'exact',
            network: TESTNET_PAYMENT_NETWORK,
            asset: 'CCD',
            amount: this.environment.PAID_SCREENING_MICRO_CCD,
            payTo: this.environment.PAID_SCREENING_RECIPIENT,
            maxTimeoutSeconds: 300,
            extra: {
              feePayer: this.environment.PAID_SCREENING_SPONSOR,
              expiresAt: expiresAt / 1000,
              memo: id,
            },
          },
        ],
      },
      state: { status: 'quoted' },
    };
    this.storage.createPaymentJob(job);
    return this.view(job);
  }

  get(id: string, session?: WalletSession) {
    return this.view(this.load(id, session));
  }

  async settle(
    id: string,
    payload: PaymentPayload | undefined,
    session?: WalletSession,
  ) {
    let job = this.load(id, session);
    if (this.processing.has(id)) return this.view(job);
    this.processing.add(id);
    try {
      if (job.state.status === 'quoted' && payload) {
        if (Date.now() >= job.expiresAt)
          throw new ConflictException('This payment quote expired');
        this.runs.checkCapacity(job.input, job.owner);
        try {
          await this.registry.requireVerifiedSpecialist();
        } catch (error) {
          if (error instanceof AgentError)
            throw new ServiceUnavailableException(error.message);
          throw error;
        }
        const state = await this.concordium.prepare(job, payload);
        const updated = { ...job, state };
        if (!this.storage.updatePaymentJob(job, updated))
          return this.get(id, session);
        job = updated;
      }
      if (job.state.status === 'pending') {
        const state = await this.concordium.confirm(job, job.state);
        if (
          state.status !== 'pending' ||
          state.transaction !== job.state.transaction
        ) {
          const updated = { ...job, state };
          if (!this.storage.updatePaymentJob(job, updated))
            return this.get(id, session);
          job = updated;
        }
      }
      if (job.state.status === 'settled')
        this.runs.createPaid(job.input, job.owner, job.id, job.state.payment);
      return this.view(job);
    } finally {
      this.processing.delete(id);
    }
  }

  private load(id: string, session?: WalletSession): ScreeningPaymentJob {
    const buyer = this.requireBuyer(session);
    const job = this.storage.findPaymentJob(id);
    if (!job) throw new NotFoundException('Payment job not found');
    this.requireOwner(job, buyer);
    return job;
  }

  private requireOwner(job: ScreeningPaymentJob, buyer: WalletSession) {
    if (job.owner !== buyer.owner || job.buyer !== buyer.account)
      throw new NotFoundException('Payment job not found');
  }

  private requireBuyer(session?: WalletSession): WalletSession {
    if (!this.environment.PAID_SCREENING_BUYER)
      throw new ServiceUnavailableException('Paid screening is disabled');
    if (
      !session ||
      session.network !== 'testnet' ||
      session.account !== this.environment.PAID_SCREENING_BUYER
    )
      throw new ForbiddenException('The configured Testnet buyer must sign in');
    return session;
  }

  private view(job: ScreeningPaymentJob) {
    const run = this.storage.findRun(job.id);
    return {
      id: job.id,
      status: job.state.status,
      expiresAt: job.expiresAt,
      quote: job.state.status === 'quoted' ? job.quote : undefined,
      transaction:
        job.state.status === 'settled'
          ? job.state.payment.transaction
          : job.state.status === 'quoted'
            ? undefined
            : job.state.transaction,
      payment: job.state.status === 'settled' ? job.state.payment : undefined,
      runId: run?.id,
      runStage: run?.stage,
    };
  }
}

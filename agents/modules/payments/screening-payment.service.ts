import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AccountAddress } from '@concordium/web-sdk';
import type { PaymentPayload } from '@x402/core/types';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import { TESTNET_PAYMENT_NETWORK } from '../../config/wallet-network.js';
import { AgentError } from '../../helpers/run-errors.js';
import { CanonicalJsonHelpers } from '../../helpers/canonical-json.js';
import { TrialCriteriaHelpers } from '../../helpers/trial-criteria.js';
import type { ScreeningPaymentJob } from '../../types/screening-payment.js';
import type { TrialSnapshot } from '../../types/trial.js';
import type { WalletSession } from '../../types/wallet-auth.js';
import type { CreateRun } from '../runs/dto/create-run.dto.js';
import { TrialsService } from '../trials/trials.service.js';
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
    private readonly trials: TrialsService,
  ) {}

  async quote(
    id: string,
    patientId: string,
    trial: ProvidedTrial,
    session?: WalletSession,
  ) {
    const buyer = this.requireBuyer(session);
    const input = { patientId, trials: [trial], maxTrials: 1 };
    const existing = await this.existingQuote(id, input, buyer);
    if (existing) return this.view(existing);
    await this.checkQuoteInput(input, buyer);
    TrialCriteriaHelpers.providedTrial(trial);
    return this.createQuote(id, input, buyer);
  }

  async quoteRegistry(
    id: string,
    patientId: string,
    trialIds: string[],
    session?: WalletSession,
  ) {
    const buyer = this.requireBuyer(session);
    const uniqueIds = [...new Set(trialIds)];
    const input = {
      patientId,
      trialIds: uniqueIds,
      maxTrials: uniqueIds.length,
    };
    const existing = await this.existingQuote(id, input, buyer);
    if (existing) return this.view(existing);
    await this.checkQuoteInput(input, buyer);
    const snapshots = await Promise.all(
      uniqueIds.map(async (trialId) => {
        try {
          const trial = await this.trials.get(trialId);
          TrialCriteriaHelpers.assertScreenable(trial);
          return trial;
        } catch (error) {
          if (error instanceof AgentError)
            throw new BadRequestException(error.message);
          throw error;
        }
      }),
    );
    // Avoid replacing an existing quote when registry lookups overlap.
    const latest = await this.existingQuote(id, input, buyer);
    return latest
      ? this.view(latest)
      : this.createQuote(id, input, buyer, snapshots);
  }

  private async existingQuote(
    id: string,
    input: CreateRun,
    buyer: WalletSession,
  ) {
    const saved = await this.storage.findPaymentJob(id);
    if (saved) {
      this.requireOwner(saved, buyer);
      if (
        CanonicalJsonHelpers.digest(saved.input) !==
        CanonicalJsonHelpers.digest(input)
      )
        throw new ConflictException(
          'This payment job already has a different screening request',
        );
      return saved;
    }
    if (await this.storage.findRun(id))
      throw new ConflictException('Choose a new payment job identifier');
    return undefined;
  }

  private async checkQuoteInput(input: CreateRun, buyer: WalletSession) {
    await this.runs.checkCapacity(input, buyer.owner);
    if (
      (await this.storage.getPatient(input.patientId)).provenance !==
      'synthetic'
    )
      throw new BadRequestException(
        'Paid screening accepts synthetic cases only',
      );
  }

  private async createQuote(
    id: string,
    input: CreateRun,
    buyer: WalletSession,
    registrySnapshots?: TrialSnapshot[],
  ) {
    const expiresAt = Math.floor(Date.now() / 1000 + 300) * 1000;
    const job: ScreeningPaymentJob = {
      id,
      owner: buyer.owner,
      buyer: buyer.account,
      input,
      ...(registrySnapshots ? { registrySnapshots } : {}),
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
    if (await this.storage.createPaymentJob(job)) return this.view(job);
    const existing = await this.existingQuote(id, input, buyer);
    if (!existing)
      throw new ConflictException('Could not save the payment quote');
    return this.view(existing);
  }

  async get(id: string, session?: WalletSession) {
    return this.view(await this.load(id, session));
  }

  async refreshQuote(id: string, session?: WalletSession) {
    const buyer = this.requireBuyer(session);
    const previous = await this.load(id, buyer);
    if (previous.state.status !== 'quoted' || previous.expiresAt > Date.now())
      throw new ConflictException(
        'Only expired quotes that have not reached the wallet can be refreshed',
      );
    await this.checkQuoteInput(previous.input, buyer);
    return this.createQuote(
      randomUUID(),
      previous.input,
      buyer,
      previous.registrySnapshots,
    );
  }

  browserAvailability(session?: WalletSession) {
    if (!this.environment.PAID_SCREENING_SPONSOR)
      return { available: false, reason: 'disabled' as const };
    if (session?.network !== 'testnet')
      return { available: false, reason: 'testnet_required' as const };
    const account = AccountAddress.fromBase58(session.account);
    if (
      [
        this.environment.PAID_SCREENING_SPONSOR,
        this.environment.PAID_SCREENING_RECIPIENT,
      ].some((address) =>
        AccountAddress.isAlias(account, AccountAddress.fromBase58(address)),
      )
    )
      return { available: false, reason: 'service_wallet' as const };
    return { available: true };
  }

  async prepareBrowser(id: string, session?: WalletSession) {
    const job = await this.load(id, session);
    if (job.expiresAt <= Date.now())
      throw new ConflictException('This wallet quote has expired');
    if (job.state.status === 'browser') {
      await this.verifySpecialist();
      return {
        ...(await this.view(job)),
        sponsoredTransaction: job.state.sponsoredTransaction,
      };
    }
    if (job.state.status !== 'quoted' || this.processing.has(id))
      throw new ConflictException('The payment is already being processed');
    this.processing.add(id);
    try {
      await this.runs.checkCapacity(job.input, job.owner);
      await this.verifySpecialist();
      const sponsoredTransaction = await this.concordium.prepareBrowser(job);
      const updated: ScreeningPaymentJob = {
        ...job,
        state: { status: 'browser', sponsoredTransaction },
      };
      if (!(await this.storage.updatePaymentJob(job, updated)))
        throw new ConflictException('The payment changed. Check its status.');
      return { ...(await this.view(updated)), sponsoredTransaction };
    } finally {
      this.processing.delete(id);
    }
  }

  async confirmBrowser(
    id: string,
    transaction: string,
    session?: WalletSession,
  ) {
    const job = await this.load(id, session);
    if (this.processing.has(id)) return this.view(job);
    if (job.state.status === 'settled') {
      if (job.state.payment.transaction !== transaction)
        throw new ConflictException(
          'This job was settled with a different transaction',
        );
      return this.settle(id, undefined, session);
    }
    if (job.state.status !== 'browser')
      throw new ConflictException('This job has no prepared wallet transfer');

    this.processing.add(id);
    try {
      const payment = await this.concordium.confirmBrowser(job, transaction);
      if (!payment) return this.view(job);
      const updated: ScreeningPaymentJob = {
        ...job,
        state: { status: 'settled', payment },
      };
      if (!(await this.storage.updatePaymentJob(job, updated)))
        return this.get(id, session);
      await this.runs.createPaid(
        job.input,
        job.owner,
        job.id,
        payment,
        job.registrySnapshots,
      );
      return this.view(updated);
    } finally {
      this.processing.delete(id);
    }
  }

  private async verifySpecialist() {
    try {
      await this.registry.requireVerifiedSpecialist();
    } catch (error) {
      if (error instanceof AgentError)
        throw new ServiceUnavailableException(error.message);
      throw error;
    }
  }

  async settle(
    id: string,
    payload: PaymentPayload | undefined,
    session?: WalletSession,
  ) {
    let job = await this.load(id, session);
    if (this.processing.has(id)) return this.view(job);
    this.processing.add(id);
    try {
      if (job.state.status === 'quoted' && payload) {
        if (Date.now() >= job.expiresAt)
          throw new ConflictException('This payment quote expired');
        await this.runs.checkCapacity(job.input, job.owner);
        await this.verifySpecialist();
        const state = await this.concordium.prepare(job, payload);
        const updated = { ...job, state };
        if (!(await this.storage.updatePaymentJob(job, updated)))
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
          if (!(await this.storage.updatePaymentJob(job, updated)))
            return this.get(id, session);
          job = updated;
        }
      }
      if (job.state.status === 'settled')
        await this.runs.createPaid(
          job.input,
          job.owner,
          job.id,
          job.state.payment,
          job.registrySnapshots,
        );
      return this.view(job);
    } finally {
      this.processing.delete(id);
    }
  }

  private async load(
    id: string,
    session?: WalletSession,
  ): Promise<ScreeningPaymentJob> {
    const buyer = this.requireBuyer(session);
    const job = await this.storage.findPaymentJob(id);
    if (!job) throw new NotFoundException('Payment job not found');
    this.requireOwner(job, buyer);
    return job;
  }

  private requireOwner(job: ScreeningPaymentJob, buyer: WalletSession) {
    if (job.owner !== buyer.owner || job.buyer !== buyer.account)
      throw new NotFoundException('Payment job not found');
  }

  private requireBuyer(session?: WalletSession): WalletSession {
    const { reason } = this.browserAvailability(session);
    if (reason === 'disabled')
      throw new ServiceUnavailableException('Paid screening is disabled');
    if (!session || reason === 'testnet_required')
      throw new ForbiddenException('Sign in with a Concordium Testnet wallet');
    if (reason === 'service_wallet')
      throw new ForbiddenException(
        'Use a customer wallet separate from the sponsor and recipient',
      );
    return session;
  }

  private async view(job: ScreeningPaymentJob) {
    const run = await this.storage.findRun(job.id);
    return {
      id: job.id,
      status: job.state.status,
      ...(job.registrySnapshots
        ? {
            studies: job.registrySnapshots.map(({ id, title }) => ({
              id,
              title,
            })),
          }
        : {}),
      expiresAt: job.expiresAt,
      quote:
        job.state.status === 'quoted' || job.state.status === 'browser'
          ? job.quote
          : undefined,
      transaction:
        job.state.status === 'settled'
          ? job.state.payment.transaction
          : job.state.status === 'pending' || job.state.status === 'rejected'
            ? job.state.transaction
            : undefined,
      payment: job.state.status === 'settled' ? job.state.payment : undefined,
      runId: run?.id,
      runStage: run?.stage,
    };
  }
}

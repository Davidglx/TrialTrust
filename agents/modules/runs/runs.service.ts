import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import { RunErrorHelpers } from '../../helpers/run-errors.js';
import {
  terminalStages,
  type AgentRun,
  type RunStage,
} from '../../types/run.js';
import type { TrialSnapshot } from '../../types/trial.js';
import type { ScreeningPayment } from '../../types/screening-payment.js';
import type { CreateRun } from './dto/create-run.dto.js';
import { IdentityService } from '../identity/identity.service.js';
import { IntelligenceService } from '../intelligence/intelligence.service.js';
import { PatientsService } from '../patients/patients.service.js';
import { StorageService } from '../storage/storage.service.js';
import { CoordinatorService } from './coordinator.service.js';
@Injectable()
export class RunsService implements OnModuleInit, OnModuleDestroy {
  private readonly queue: string[] = [];
  private readonly active = new Map<
    string,
    {
      controller: AbortController;
      task: Promise<void>;
    }
  >();
  private stopping = false;
  private pendingMutation: Promise<unknown> = Promise.resolve();
  private readonly logger = new Logger(RunsService.name);
  constructor(
    private readonly storage: StorageService,
    private readonly patients: PatientsService,
    private readonly intelligence: IntelligenceService,
    private readonly coordinator: CoordinatorService,
    private readonly identity: IdentityService,
    @Inject(ENVIRONMENT)
    private readonly environment: Environment,
  ) {}
  async onModuleInit(): Promise<void> {
    for (const run of await this.storage.unfinishedRuns()) {
      run.error = {
        code: 'SERVER_RESTARTED',
        message: run.payment
          ? 'Server restarted during this run. Resume the paid screening job to continue.'
          : 'Server restarted during this run. Start a new run to continue.',
      };
      await this.event(run, 'failed', 'Run interrupted by server restart');
    }
  }
  create(input: CreateRun, owner?: string): Promise<AgentRun> {
    return this.mutate(() => this.enqueue(input, owner, randomUUID()));
  }
  private mutate<T>(work: () => Promise<T>): Promise<T> {
    const result = this.pendingMutation.then(work);
    this.pendingMutation = result.catch(() => {});
    return result;
  }
  createPaid(
    input: CreateRun,
    owner: string,
    id: string,
    payment: ScreeningPayment,
    registrySnapshots?: TrialSnapshot[],
  ): Promise<AgentRun> {
    return this.mutate(async () => {
      const saved = await this.storage.findRun(id);
      if (!saved)
        return this.enqueue(input, owner, id, payment, registrySnapshots);
      await this.storage.requireOwner('run', id, owner);
      if (saved.payment?.transaction !== payment.transaction)
        throw new ConflictException('Payment does not match this run');
      if (saved.stage !== 'failed' && saved.stage !== 'cancelled') return saved;
      if (this.active.has(id)) return saved;
      await this.checkCapacity(input, owner);
      saved.error = null;
      saved.report = null;
      saved.receipt = null;
      await this.event(saved, 'queued', 'Paid run resumed');
      this.queue.push(id);
      queueMicrotask(() => this.drain());
      return saved;
    });
  }
  async checkCapacity(input: CreateRun, owner?: string): Promise<void> {
    await this.storage.requireOwner('patient', input.patientId, owner);
    if (this.stopping)
      throw new ServiceUnavailableException('Server is shutting down');
    if (!this.intelligence.isConfigured())
      throw new ServiceUnavailableException(
        'Screening is currently unavailable; contact your workspace administrator',
      );
    await this.patients.get(input.patientId);
    if (
      this.queue.length + this.active.size >=
      this.environment.MAX_QUEUED_RUNS + this.environment.MAX_CONCURRENT_RUNS
    ) {
      throw new ServiceUnavailableException('Agent run queue is full');
    }
  }
  private async enqueue(
    input: CreateRun,
    owner: string | undefined,
    id: string,
    payment?: ScreeningPayment,
    registrySnapshots?: TrialSnapshot[],
  ): Promise<AgentRun> {
    await this.checkCapacity(input, owner);
    const now = new Date().toISOString();
    const run: AgentRun = {
      id,
      input,
      stage: 'queued',
      createdAt: now,
      updatedAt: now,
      events: [
        { sequence: 1, stage: 'queued', message: 'Run accepted', at: now },
      ],
      report: null,
      receipt: null,
      error: null,
      ...(payment ? { payment } : {}),
      ...(registrySnapshots ? { registrySnapshots } : {}),
    };
    await this.storage.saveNewRun(run, owner);
    this.queue.push(run.id);
    queueMicrotask(() => this.drain());
    return run;
  }
  async get(id: string, owner?: string): Promise<AgentRun> {
    await this.storage.requireOwner('run', id, owner);
    return this.storage.getRun(id);
  }
  async list(owner?: string) {
    return (await this.storage.listRuns(owner)).map(
      ({ id, stage, createdAt, updatedAt, error }) => ({
        id,
        stage,
        createdAt,
        updatedAt,
        error,
      }),
    );
  }
  async report(id: string, owner?: string) {
    const run = await this.get(id, owner);
    if (run.stage !== 'completed' || !run.report || !run.receipt)
      throw new ConflictException('Report is not ready');
    return { report: run.report, receipt: run.receipt };
  }
  cancel(id: string, owner?: string): Promise<AgentRun> {
    return this.mutate(async () => {
      const run = await this.get(id, owner);
      if (terminalStages.has(run.stage)) return run;
      this.active.get(id)?.controller.abort();
      const index = this.queue.indexOf(id);
      if (index >= 0) this.queue.splice(index, 1);
      await this.event(run, 'cancelled', 'Run cancelled');
      return run;
    });
  }
  async onModuleDestroy(): Promise<void> {
    this.stopping = true;
    await Promise.allSettled(this.queue.splice(0).map((id) => this.cancel(id)));
    const tasks = [...this.active.values()];
    for (const item of tasks) item.controller.abort();
    await Promise.allSettled(tasks.map((item) => item.task));
  }
  private drain(): void {
    while (
      !this.stopping &&
      this.active.size < this.environment.MAX_CONCURRENT_RUNS &&
      this.queue.length
    ) {
      const id = this.queue.shift()!;
      const controller = new AbortController();
      const task = this.execute(id, controller.signal)
        .catch(() => {
          this.logger.error('Could not persist screening run state');
        })
        .finally(() => {
          this.active.delete(id);
          this.drain();
        });
      this.active.set(id, { controller, task });
    }
  }
  private async execute(id: string, signal: AbortSignal): Promise<void> {
    const run = await this.get(id);
    if (run.stage === 'cancelled') return;
    try {
      const report = await this.coordinator.execute(
        run,
        signal,
        (stage, message) =>
          this.mutate(async () => {
            signal.throwIfAborted();
            await this.event(run, stage, message);
          }),
      );
      await this.mutate(async () => {
        signal.throwIfAborted();
        run.report = run.payment ? { ...report, payment: run.payment } : report;
        run.receipt = this.identity.receipt(run.report);
        if (this.environment.REPORT_ANCHOR_ACCOUNT)
          run.receipt.anchoring = 'queued';
        await this.event(run, 'completed', 'Report ready for human review');
      });
    } catch (error) {
      await this.mutate(async () => {
        if (signal.aborted) {
          if ((await this.get(id)).stage !== 'cancelled')
            await this.event(run, 'cancelled', 'Run cancelled');
        } else {
          run.error = RunErrorHelpers.publicRunError(error);
          await this.event(run, 'failed', 'Run failed');
        }
      });
    }
  }
  private async event(
    run: AgentRun,
    stage: RunStage,
    message: string,
  ): Promise<void> {
    run.stage = stage;
    run.updatedAt = new Date().toISOString();
    run.events.push({
      sequence: run.events.length + 1,
      stage,
      message,
      at: run.updatedAt,
    });
    await this.storage.saveRun(run);
  }
}

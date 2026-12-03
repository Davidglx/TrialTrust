import {
  Inject,
  Injectable,
  NotFoundException,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import type { PatientRecord } from '../../types/patient.js';
import type { ScreeningPaymentJob } from '../../types/screening-payment.js';
import type { AgentRun, ReportAnchorAttempt } from '../../types/run.js';
import { openDatabase, type DatabaseConnection } from './database.js';

@Injectable()
export class StorageService implements OnApplicationShutdown {
  private readonly database;
  private readonly initialized: Promise<void>;

  constructor(@Inject(ENVIRONMENT) environment: Environment) {
    this.database = openDatabase(environment);
    this.initialized = this.createSchema();
  }

  private async createSchema(): Promise<void> {
    await this.database.transaction(async (db) => {
      await db.query(
        'CREATE TABLE IF NOT EXISTS patients (id TEXT PRIMARY KEY, payload TEXT NOT NULL)',
      );
      await db.query(
        `CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, payload TEXT NOT NULL${this.database.runOrderColumn})`,
      );
      await db.query(
        'CREATE TABLE IF NOT EXISTS record_owners (kind TEXT NOT NULL, id TEXT NOT NULL, owner TEXT NOT NULL, PRIMARY KEY(kind, id))',
      );
      await db.query(
        'CREATE TABLE IF NOT EXISTS screening_payment_jobs (id TEXT PRIMARY KEY, owner TEXT NOT NULL, payload TEXT NOT NULL)',
      );
      await db.query(
        'CREATE TABLE IF NOT EXISTS report_anchor_attempts (run_id TEXT PRIMARY KEY, payload TEXT NOT NULL)',
      );
      await db.query(
        'CREATE INDEX IF NOT EXISTS record_owners_by_owner ON record_owners(owner, kind)',
      );
    });
  }

  private async query(sql: string, ...params: string[]) {
    await this.initialized;
    return this.database.query(sql, ...params);
  }

  private async records<T>(sql: string, ...params: string[]): Promise<T[]> {
    const { rows } = await this.query(sql, ...params);
    return rows.map((row) => JSON.parse(row.payload) as T);
  }

  async assignOwner(
    kind: 'patient' | 'run',
    id: string,
    owner?: string,
  ): Promise<void> {
    await this.initialized;
    await this.insertOwner(this.database, kind, id, owner);
  }

  private async insertOwner(
    db: DatabaseConnection,
    kind: 'patient' | 'run',
    id: string,
    owner?: string,
  ): Promise<void> {
    if (owner)
      await db.query(
        'INSERT INTO record_owners (kind, id, owner) VALUES ($1, $2, $3)',
        kind,
        id,
        owner,
      );
  }

  async requireOwner(
    kind: 'patient' | 'run',
    id: string,
    owner?: string,
  ): Promise<void> {
    if (!owner) return;
    const { rows } = await this.query(
      'SELECT 1 FROM record_owners WHERE kind = $1 AND id = $2 AND owner = $3',
      kind,
      id,
      owner,
    );
    if (!rows.length) throw new NotFoundException('Record not found');
  }

  async savePatient(patient: PatientRecord, owner?: string): Promise<void> {
    await this.initialized;
    await this.database.transaction(async (db) => {
      await db.query(
        'INSERT INTO patients (id, payload) VALUES ($1, $2)',
        patient.id,
        JSON.stringify(patient),
      );
      await this.insertOwner(db, 'patient', patient.id, owner);
    });
  }

  async getPatient(id: string): Promise<PatientRecord> {
    const [patient] = await this.records<PatientRecord>(
      'SELECT payload FROM patients WHERE id = $1',
      id,
    );
    if (!patient) throw new NotFoundException('Patient record not found');
    return patient;
  }

  async saveNewRun(run: AgentRun, owner?: string): Promise<void> {
    await this.initialized;
    await this.database.transaction(async (db) => {
      await db.query(
        'INSERT INTO runs (id, payload) VALUES ($1, $2)',
        run.id,
        JSON.stringify(run),
      );
      await this.insertOwner(db, 'run', run.id, owner);
    });
  }

  async findPaymentJob(id: string): Promise<ScreeningPaymentJob | undefined> {
    const [job] = await this.records<ScreeningPaymentJob>(
      'SELECT payload FROM screening_payment_jobs WHERE id = $1',
      id,
    );
    return job;
  }

  async createPaymentJob(job: ScreeningPaymentJob): Promise<boolean> {
    const { changes } = await this.query(
      'INSERT INTO screening_payment_jobs (id, owner, payload) VALUES ($1, $2, $3) ON CONFLICT(id) DO NOTHING',
      job.id,
      job.owner,
      JSON.stringify(job),
    );
    return changes === 1;
  }

  async updatePaymentJob(
    previous: ScreeningPaymentJob,
    updated: ScreeningPaymentJob,
  ): Promise<boolean> {
    const { changes } = await this.query(
      'UPDATE screening_payment_jobs SET payload = $1 WHERE id = $2 AND owner = $3 AND payload = $4',
      JSON.stringify(updated),
      previous.id,
      previous.owner,
      JSON.stringify(previous),
    );
    return changes === 1;
  }

  async nextReportAnchor(): Promise<AgentRun | undefined> {
    const anchoring = this.database.json('receipt.anchoring');
    const [run] = await this.records<AgentRun>(
      `SELECT payload FROM runs
       WHERE ${this.database.json('stage')} = 'completed' AND ${anchoring} IN ('queued', 'pending')
       ORDER BY CASE WHEN ${anchoring} = 'pending' THEN 0 ELSE 1 END, ${this.database.runOrder}
       LIMIT 1`,
    );
    return run;
  }

  async findReportAnchorAttempt(
    id: string,
  ): Promise<ReportAnchorAttempt | undefined> {
    const [attempt] = await this.records<ReportAnchorAttempt>(
      'SELECT payload FROM report_anchor_attempts WHERE run_id = $1',
      id,
    );
    return attempt;
  }

  async saveReportAnchorAttempt(
    run: AgentRun,
    attempt: ReportAnchorAttempt,
  ): Promise<void> {
    await this.initialized;
    await this.database.transaction(async (db) => {
      await db.query(
        'INSERT INTO report_anchor_attempts (run_id, payload) VALUES ($1, $2)',
        run.id,
        JSON.stringify(attempt),
      );
      await this.upsertRun(db, run);
    });
  }

  async finishReportAnchorAttempt(run: AgentRun): Promise<void> {
    await this.initialized;
    await this.database.transaction(async (db) => {
      await this.upsertRun(db, run);
      await db.query(
        'DELETE FROM report_anchor_attempts WHERE run_id = $1',
        run.id,
      );
    });
  }

  async findRun(id: string): Promise<AgentRun | undefined> {
    const [run] = await this.records<AgentRun>(
      'SELECT payload FROM runs WHERE id = $1',
      id,
    );
    return run;
  }

  private async upsertRun(
    db: DatabaseConnection,
    run: AgentRun,
  ): Promise<void> {
    await db.query(
      'INSERT INTO runs (id, payload) VALUES ($1, $2) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload',
      run.id,
      JSON.stringify(run),
    );
  }

  async saveRun(run: AgentRun): Promise<void> {
    await this.initialized;
    await this.upsertRun(this.database, run);
  }

  async updateRun(previous: AgentRun, updated: AgentRun): Promise<boolean> {
    const { changes } = await this.query(
      'UPDATE runs SET payload = $1 WHERE id = $2 AND payload = $3',
      JSON.stringify(updated),
      previous.id,
      JSON.stringify(previous),
    );
    return changes === 1;
  }

  async getRun(id: string): Promise<AgentRun> {
    const run = await this.findRun(id);
    if (!run) throw new NotFoundException('Agent run not found');
    return run;
  }

  listRuns(owner?: string): Promise<AgentRun[]> {
    const order = this.database.runOrder;
    return owner
      ? this.records<AgentRun>(
          `SELECT runs.payload FROM runs JOIN record_owners ON record_owners.id = runs.id AND record_owners.kind = 'run' WHERE record_owners.owner = $1 ORDER BY runs.${order} DESC LIMIT 100`,
          owner,
        )
      : this.records<AgentRun>(
          `SELECT payload FROM runs ORDER BY ${order} DESC LIMIT 100`,
        );
  }

  unfinishedRuns(): Promise<AgentRun[]> {
    return this.records<AgentRun>(
      `SELECT payload FROM runs WHERE ${this.database.json('stage')} NOT IN ('completed', 'failed', 'cancelled')`,
    );
  }

  async onApplicationShutdown(): Promise<void> {
    await this.initialized.catch(() => {});
    await this.database.close();
  }
}

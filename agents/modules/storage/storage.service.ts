import {
  Inject,
  Injectable,
  NotFoundException,
  OnApplicationShutdown,
} from '@nestjs/common';
import { chmodSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import type { PatientRecord } from '../../types/patient.js';
import type { ScreeningPaymentJob } from '../../types/screening-payment.js';
import type { AgentRun, ReportAnchorAttempt } from '../../types/run.js';

@Injectable()
export class StorageService implements OnApplicationShutdown {
  private readonly database: DatabaseSync;
  constructor(@Inject(ENVIRONMENT) environment: Environment) {
    mkdirSync(environment.DATA_DIRECTORY, { recursive: true, mode: 0o700 });
    chmodSync(environment.DATA_DIRECTORY, 0o700);
    const path = join(environment.DATA_DIRECTORY, 'trialtrust.sqlite');
    this.database = new DatabaseSync(path);
    chmodSync(path, 0o600);
    this.database.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS patients (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS record_owners (kind TEXT NOT NULL, id TEXT NOT NULL, owner TEXT NOT NULL, PRIMARY KEY(kind, id));
      CREATE TABLE IF NOT EXISTS screening_payment_jobs (id TEXT PRIMARY KEY, owner TEXT NOT NULL, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS report_anchor_attempts (run_id TEXT PRIMARY KEY, payload TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS record_owners_by_owner ON record_owners(owner, kind);
    `);
  }
  assignOwner(kind: 'patient' | 'run', id: string, owner?: string): void {
    if (owner)
      this.database
        .prepare('INSERT INTO record_owners (kind, id, owner) VALUES (?, ?, ?)')
        .run(kind, id, owner);
  }
  requireOwner(kind: 'patient' | 'run', id: string, owner?: string): void {
    if (
      owner &&
      !this.database
        .prepare(
          'SELECT 1 FROM record_owners WHERE kind = ? AND id = ? AND owner = ?',
        )
        .get(kind, id, owner)
    )
      throw new NotFoundException('Record not found');
  }
  savePatient(patient: PatientRecord): void {
    this.database
      .prepare('INSERT INTO patients (id, payload) VALUES (?, ?)')
      .run(patient.id, JSON.stringify(patient));
  }
  getPatient(id: string): PatientRecord {
    const row = this.database
      .prepare('SELECT payload FROM patients WHERE id = ?')
      .get(id);
    if (!row) throw new NotFoundException('Patient record not found');
    return JSON.parse(row.payload as string) as PatientRecord;
  }
  saveNewRun(run: AgentRun, owner?: string): void {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      this.database
        .prepare('INSERT INTO runs (id, payload) VALUES (?, ?)')
        .run(run.id, JSON.stringify(run));
      this.assignOwner('run', run.id, owner);
      this.database.exec('COMMIT');
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
  findPaymentJob(id: string): ScreeningPaymentJob | undefined {
    const row = this.database
      .prepare('SELECT payload FROM screening_payment_jobs WHERE id = ?')
      .get(id);
    return row
      ? (JSON.parse(row.payload as string) as ScreeningPaymentJob)
      : undefined;
  }
  createPaymentJob(job: ScreeningPaymentJob): void {
    this.database
      .prepare(
        'INSERT INTO screening_payment_jobs (id, owner, payload) VALUES (?, ?, ?)',
      )
      .run(job.id, job.owner, JSON.stringify(job));
  }
  updatePaymentJob(
    previous: ScreeningPaymentJob,
    updated: ScreeningPaymentJob,
  ): boolean {
    return (
      this.database
        .prepare(
          'UPDATE screening_payment_jobs SET payload = ? WHERE id = ? AND owner = ? AND payload = ?',
        )
        .run(
          JSON.stringify(updated),
          previous.id,
          previous.owner,
          JSON.stringify(previous),
        ).changes === 1
    );
  }
  nextReportAnchor(): AgentRun | undefined {
    const row = this.database
      .prepare(
        `SELECT payload FROM runs
         WHERE json_extract(payload, '$.stage') = 'completed'
           AND json_extract(payload, '$.receipt.anchoring') IN ('queued', 'pending')
         ORDER BY CASE WHEN json_extract(payload, '$.receipt.anchoring') = 'pending' THEN 0 ELSE 1 END, rowid
         LIMIT 1`,
      )
      .get();
    return row ? (JSON.parse(row.payload as string) as AgentRun) : undefined;
  }
  findReportAnchorAttempt(id: string): ReportAnchorAttempt | undefined {
    const row = this.database
      .prepare('SELECT payload FROM report_anchor_attempts WHERE run_id = ?')
      .get(id);
    return row
      ? (JSON.parse(row.payload as string) as ReportAnchorAttempt)
      : undefined;
  }
  saveReportAnchorAttempt(run: AgentRun, attempt: ReportAnchorAttempt): void {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      this.database
        .prepare(
          'INSERT INTO report_anchor_attempts (run_id, payload) VALUES (?, ?)',
        )
        .run(run.id, JSON.stringify(attempt));
      this.saveRun(run);
      this.database.exec('COMMIT');
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
  finishReportAnchorAttempt(run: AgentRun): void {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      this.saveRun(run);
      this.database
        .prepare('DELETE FROM report_anchor_attempts WHERE run_id = ?')
        .run(run.id);
      this.database.exec('COMMIT');
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
  findRun(id: string): AgentRun | undefined {
    const row = this.database
      .prepare('SELECT payload FROM runs WHERE id = ?')
      .get(id);
    return row ? (JSON.parse(row.payload as string) as AgentRun) : undefined;
  }
  saveRun(run: AgentRun): void {
    this.database
      .prepare(
        'INSERT INTO runs (id, payload) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload',
      )
      .run(run.id, JSON.stringify(run));
  }
  getRun(id: string): AgentRun {
    const run = this.findRun(id);
    if (!run) throw new NotFoundException('Agent run not found');
    return run;
  }
  listRuns(owner?: string): AgentRun[] {
    if (owner)
      return this.database
        .prepare(
          "SELECT runs.payload FROM runs JOIN record_owners ON record_owners.id = runs.id AND record_owners.kind = 'run' WHERE record_owners.owner = ? ORDER BY runs.rowid DESC LIMIT 100",
        )
        .all(owner)
        .map((row) => JSON.parse(row.payload as string) as AgentRun);
    return this.database
      .prepare('SELECT payload FROM runs ORDER BY rowid DESC LIMIT 100')
      .all()
      .map((row) => JSON.parse(row.payload as string) as AgentRun);
  }
  unfinishedRuns(): AgentRun[] {
    return this.database
      .prepare(
        "SELECT payload FROM runs WHERE json_extract(payload, '$.stage') NOT IN ('completed', 'failed', 'cancelled')",
      )
      .all()
      .map((row) => JSON.parse(row.payload as string) as AgentRun);
  }
  onApplicationShutdown(): void {
    this.database.close();
  }
}

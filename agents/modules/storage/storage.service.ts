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
import type { AgentRun } from '../../types/run.js';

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
    `);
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
  saveRun(run: AgentRun): void {
    this.database
      .prepare(
        'INSERT INTO runs (id, payload) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload',
      )
      .run(run.id, JSON.stringify(run));
  }
  getRun(id: string): AgentRun {
    const row = this.database
      .prepare('SELECT payload FROM runs WHERE id = ?')
      .get(id);
    if (!row) throw new NotFoundException('Agent run not found');
    return JSON.parse(row.payload as string) as AgentRun;
  }
  listRuns(): AgentRun[] {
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

import { chmodSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import type { Environment } from '../../config/environment.js';

type Row = Record<string, string>;
type Result = { rows: Row[]; changes: number };

export interface DatabaseConnection {
  query(sql: string, ...params: string[]): Promise<Result>;
}

export interface Database extends DatabaseConnection {
  readonly runOrder: string;
  readonly runOrderColumn: string;
  json(field: string): string;
  transaction<T>(
    work: (connection: DatabaseConnection) => Promise<T>,
  ): Promise<T>;
  close(): Promise<void>;
}

export function openDatabase(environment: Environment): Database {
  if (environment.DATABASE_URL) {
    const ca = environment.DATABASE_SSL_CA_FILE;
    const connection = new URL(environment.DATABASE_URL);
    if (ca) {
      for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert'])
        connection.searchParams.delete(key);
    }
    const pool = new pg.Pool({
      connectionString: connection.href,
      ...(ca
        ? { ssl: { ca: readFileSync(ca, 'utf8'), rejectUnauthorized: true } }
        : {}),
      max: 6,
      connectionTimeoutMillis: 5_000,
      statement_timeout: 5_000,
    });
    pool.on('error', () =>
      process.stderr.write('Idle database connection closed\n'),
    );
    const query: DatabaseConnection['query'] = async (sql, ...params) => {
      const result = await pool.query<Row>(sql, params);
      return { rows: result.rows, changes: result.rowCount ?? 0 };
    };
    return {
      query,
      runOrder: 'sequence',
      runOrderColumn: ', sequence BIGINT GENERATED ALWAYS AS IDENTITY',
      json: (field) => `payload::json #>> '{${field.replaceAll('.', ',')}}'`,
      async transaction(work) {
        const client = await pool.connect();
        try {
          return await transaction(
            {
              query: async (sql, ...params) => {
                const result = await client.query<Row>(sql, params);
                return { rows: result.rows, changes: result.rowCount ?? 0 };
              },
            },
            'BEGIN',
            work,
          );
        } finally {
          client.release();
        }
      },
      close: () => pool.end(),
    };
  }

  mkdirSync(environment.DATA_DIRECTORY, { recursive: true, mode: 0o700 });
  chmodSync(environment.DATA_DIRECTORY, 0o700);
  const path = join(environment.DATA_DIRECTORY, 'trialtrust.sqlite');
  const sqlite = new DatabaseSync(path);
  chmodSync(path, 0o600);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  const connection: DatabaseConnection = {
    async query(sql, ...params) {
      const statement = sqlite.prepare(sql.replace(/\$\d+/g, '?'));
      return /^\s*SELECT\b/i.test(sql)
        ? { rows: statement.all(...params) as Row[], changes: 0 }
        : { rows: [], changes: Number(statement.run(...params).changes) };
    },
  };
  // SQLite transactions share a connection, so keep unrelated queries outside them.
  let pending: Promise<unknown> = Promise.resolve();
  function serialize<T>(work: () => Promise<T>): Promise<T> {
    const result = pending.then(work);
    pending = result.catch(() => {});
    return result;
  }
  return {
    query: (sql, ...params) =>
      serialize(() => connection.query(sql, ...params)),
    runOrder: 'rowid',
    runOrderColumn: '',
    json: (field) => `json_extract(payload, '$.${field}')`,
    transaction: (work) =>
      serialize(() => transaction(connection, 'BEGIN IMMEDIATE', work)),
    close: () => serialize(async () => sqlite.close()),
  };
}

async function transaction<T>(
  connection: DatabaseConnection,
  begin: string,
  work: (connection: DatabaseConnection) => Promise<T>,
): Promise<T> {
  await connection.query(begin);
  try {
    const result = await work(connection);
    await connection.query('COMMIT');
    return result;
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  }
}

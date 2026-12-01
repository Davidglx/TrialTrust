import { spawn } from 'node:child_process';
import { closeSync, mkdirSync, openSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import type { Environment } from '../config/environment.js';
export abstract class LocalBackendHelpers {
  public static async startLocalBackend(
    environment: Environment,
    cwd = process.cwd(),
  ) {
    if (!['127.0.0.1', 'localhost', '::1'].includes(environment.HOST))
      throw new Error('Local background startup requires a loopback host');
    const host = environment.HOST === '::1' ? '[::1]' : environment.HOST;
    const url = `http://${host}:${environment.PORT}/api/health`;
    async function ready() {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(500),
          headers: { Authorization: `Bearer ${environment.API_ACCESS_TOKEN}` },
        });
        const health = await response.json();
        return response.ok && health.service === 'trialtrust-agents';
      } catch {
        return false;
      }
    }
    if (await ready()) return { started: false };
    mkdirSync(environment.DATA_DIRECTORY, { recursive: true, mode: 0o700 });
    const log = openSync(
      join(environment.DATA_DIRECTORY, 'backend.log'),
      'a',
      0o600,
    );
    const child = spawn(process.execPath, ['dist/main.js'], {
      cwd,
      env: {
        ...process.env,
        ...environment,
        PORT: String(environment.PORT),
        MAX_CONCURRENT_RUNS: String(environment.MAX_CONCURRENT_RUNS),
        MAX_QUEUED_RUNS: String(environment.MAX_QUEUED_RUNS),
      },
      detached: true,
      stdio: ['ignore', log, log],
    });
    closeSync(log);
    let failed = false;
    child.once('error', () => {
      failed = true;
    });
    child.unref();
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      if (await ready()) return { started: true, pid: child.pid };
      if (failed || child.exitCode !== null || child.signalCode !== null) break;
      await setTimeout(50);
    }
    child.kill('SIGTERM');
    throw new Error('Backend did not become ready; check data/backend.log');
  }
}

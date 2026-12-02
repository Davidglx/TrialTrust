import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn, spawnSync } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { LocalBackendHelpers } from '../helpers/local-backend.js';
import { environment } from './fixtures.js';
async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = (server.address() as AddressInfo).port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}
test('background startup waits for health, protects its log and reuses the healthy backend', async (t) => {
  const env = environment();
  env.value.PORT = await freePort();
  env.value.API_ACCESS_TOKEN = 'test-local-access-token-32-characters';
  let pid: number | undefined;
  t.after(() => {
    if (pid) process.kill(pid, 'SIGTERM');
    env.cleanup();
  });
  const result = await LocalBackendHelpers.startLocalBackend(env.value);
  pid = result.pid;
  assert.equal(result.started, true);
  assert.ok(pid);
  const response = await fetch(
    `http://127.0.0.1:${env.value.PORT}/api/health`,
    {
      headers: { Authorization: `Bearer ${env.value.API_ACCESS_TOKEN}` },
    },
  );
  assert.equal(response.status, 200);
  const second = await LocalBackendHelpers.startLocalBackend(env.value);
  assert.deepEqual(second, { started: false });
  assert.equal(
    statSync(join(env.value.DATA_DIRECTORY, 'backend.log')).mode & 0o777,
    0o600,
  );
});
test('background startup refuses non-loopback binding and reports launch failures safely', async (t) => {
  const env = environment();
  env.value.PORT = await freePort();
  env.value.API_ACCESS_TOKEN = 'test-local-access-token-32-characters';
  t.after(() => env.cleanup());
  await assert.rejects(
    LocalBackendHelpers.startLocalBackend({ ...env.value, HOST: '0.0.0.0' }),
    /loopback/,
  );
  await assert.rejects(
    LocalBackendHelpers.startLocalBackend(env.value, env.value.DATA_DIRECTORY),
    /did not become ready/,
  );
  await assert.rejects(
    LocalBackendHelpers.startLocalBackend(
      env.value,
      join(env.value.DATA_DIRECTORY, 'missing'),
    ),
    /did not become ready/,
  );
  assert.ok(
    !readFileSync(
      join(env.value.DATA_DIRECTORY, 'backend.log'),
      'utf8',
    ).includes(env.value.API_ACCESS_TOKEN),
  );
});
test('local entrypoint exits successfully while its detached backend stays available', async (t) => {
  const env = environment();
  env.value.PORT = await freePort();
  env.value.API_ACCESS_TOKEN = 'test-local-access-token-32-characters';
  let pid: number | undefined;
  t.after(() => {
    if (pid) process.kill(pid, 'SIGTERM');
    env.cleanup();
  });
  const launcher = spawn(process.execPath, ['dist/scripts/local.js'], {
    env: {
      ...process.env,
      ...Object.fromEntries(
        Object.entries(env.value).map(([key, value]) => [key, String(value)]),
      ),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  launcher.stdout.on('data', (chunk) => {
    output += String(chunk);
  });
  launcher.stderr.on('data', (chunk) => {
    output += String(chunk);
  });
  const [code] = await once(launcher, 'exit');
  const log = readFileSync(
    join(env.value.DATA_DIRECTORY, 'backend.log'),
    'utf8',
  );
  pid = Number(log.match(/\[Nest\] (\d+)/)?.[1]);
  assert.ok(pid, log);
  assert.equal(code, 0, output);
  assert.match(output, /started in the background/);
  const response = await fetch(
    `http://127.0.0.1:${env.value.PORT}/api/health`,
    {
      headers: { Authorization: `Bearer ${env.value.API_ACCESS_TOKEN}` },
    },
  );
  assert.equal(response.status, 200);
  const reused = spawnSync(process.execPath, ['dist/scripts/local.js'], {
    env: {
      ...process.env,
      ...Object.fromEntries(
        Object.entries(env.value).map(([key, value]) => [key, String(value)]),
      ),
    },
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.equal(reused.status, 0, reused.stderr);
  assert.match(reused.stdout, /already running/);
});
test('local entrypoint rejects invalid configuration without printing credentials', () => {
  const result = spawnSync(process.execPath, ['dist/scripts/local.js'], {
    env: {
      ...process.env,
      HOST: '0.0.0.0',
      API_ACCESS_TOKEN: '',
      ANTHROPIC_API_KEY: 'never-print-this-local-secret',
    },
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Local backend startup failed/);
  assert.ok(
    !(result.stdout + result.stderr).includes('never-print-this-local-secret'),
  );
});

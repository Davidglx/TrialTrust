import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer, type AddressInfo } from 'node:net';
import { environment } from './fixtures.js';

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = (server.address() as AddressInfo).port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}
test('real main entrypoint starts a loopback server and shuts down cleanly', async (t) => {
  const env = environment();
  const port = await freePort();
  const child = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      WALLET_AUTH_ENABLED: 'false',
      PORT: String(port),
      DATA_DIRECTORY: env.value.DATA_DIRECTORY,
      ANTHROPIC_API_KEY: '',
      API_ACCESS_TOKEN: '',
    },
    stdio: 'pipe',
  });
  let logs = '';
  child.stdout.on('data', (chunk) => {
    logs += String(chunk);
  });
  child.stderr.on('data', (chunk) => {
    logs += String(chunk);
  });
  const exited = once(child, 'exit');
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      await exited;
    }
    env.cleanup();
  });
  const deadline = Date.now() + 8_000;
  let result: Response | undefined;
  while (Date.now() < deadline) {
    try {
      result = await fetch(`http://127.0.0.1:${port}/api/health`);
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    if (child.exitCode !== null) throw new Error(logs);
  }
  assert.equal(result?.status, 200, logs);
  const health = await result!.json();
  assert.equal(health.aiConfigured, false);
  const missingKeyRun = await fetch(`http://127.0.0.1:${port}/api/runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patientId: '11111111-1111-4111-8111-111111111111',
      trials: [
        {
          id: 'test',
          title: 'Test protocol',
          eligibilityText: 'Inclusion criteria: Adults',
        },
      ],
    }),
  });
  assert.equal(missingKeyRun.status, 503);
  child.kill('SIGTERM');
  await exited;
});
test('invalid public-server configuration fails startup without logging credentials', async () => {
  const child = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      HOST: '0.0.0.0',
      API_ACCESS_TOKEN: '',
      ANTHROPIC_API_KEY: 'never-print-this-secret',
    },
    stdio: 'pipe',
  });
  let logs = '';
  child.stdout.on('data', (chunk) => {
    logs += String(chunk);
  });
  child.stderr.on('data', (chunk) => {
    logs += String(chunk);
  });
  const [code] = await once(child, 'exit');
  assert.notEqual(code, 0);
  assert.ok(!logs.includes('never-print-this-secret'));
});

test('entrypoint reports a port conflict and exits without exposing secrets', async (t) => {
  const env = environment();
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = (server.address() as AddressInfo).port;
  t.after(() => {
    server.close();
    env.cleanup();
  });
  const child = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      WALLET_AUTH_ENABLED: 'false',
      PORT: String(port),
      DATA_DIRECTORY: env.value.DATA_DIRECTORY,
      API_ACCESS_TOKEN: '',
      ANTHROPIC_API_KEY: '',
    },
    stdio: 'pipe',
  });
  let logs = '';
  child.stdout.on('data', (chunk) => {
    logs += String(chunk);
  });
  child.stderr.on('data', (chunk) => {
    logs += String(chunk);
  });
  const [code] = await once(child, 'exit');
  assert.equal(code, 1);
  assert.match(logs, /Backend startup failed/);
});

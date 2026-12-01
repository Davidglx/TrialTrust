// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { generateKeyPairSync, sign } from 'node:crypto';
import { PatientHelpers } from '../../src/helpers/patient-helpers';
import { AgentHelpers } from '../../src/helpers/agent-helpers';
import { ReportHelpers } from '../../src/helpers/report-helpers';
import { event, completedRun, runId } from './fixtures';
describe('patient input validation', () => {
  it('preserves explicit provenance for text and structured imports', () => {
    expect(PatientHelpers.buildPatientInput('summary', '  asthma  ', 'real')).toEqual({
      provenance: 'real',
      text: 'asthma',
    });
    expect(
      PatientHelpers.buildPatientInput('json', '{"resourceType":"Bundle"}', 'synthetic'),
    ).toEqual({
      provenance: 'synthetic',
      structured: { resourceType: 'Bundle' },
    });
  });
  it('rejects empty, oversized, malformed, array and multiline overflow inputs', () => {
    for (const [mode, text] of [
      ['summary', ' '],
      ['json', '{bad'],
      ['json', '[]'],
      ['json', 'null'],
      ['summary', 'x'.repeat(60001)],
      ['summary', Array(501).fill('line').join('\n')],
    ] as const)
      expect(() => PatientHelpers.buildPatientInput(mode, text, 'synthetic')).toThrow();
  });
  it('accepts supported files and rejects empty, unsupported or oversized uploads', () => {
    expect(PatientHelpers.validatePatientFile(new File(['ok'], 'record.PDF'))).toBeNull();
    expect(PatientHelpers.validatePatientFile(new File(['ok'], 'record.exe'))).toMatch(/PDF/);
    expect(PatientHelpers.validatePatientFile(new File([], 'record.txt'))).toMatch(/empty/);
    expect(
      PatientHelpers.validatePatientFile(
        new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'record.json'),
      ),
    ).toMatch(/5 MiB/);
  });
});
describe('run progress and routing', () => {
  it('uses actual stages and deduplicates events in sequence order', () => {
    expect(AgentHelpers.isTerminalRun('completed')).toBe(true);
    expect(AgentHelpers.isTerminalRun('screening')).toBe(false);
    expect(AgentHelpers.stageIndex('screening')).toBe(2);
    expect(AgentHelpers.stageIndex('failed')).toBe(-1);
    expect(
      AgentHelpers.mergeRunEvents([event(3), event(1)], [event(3), event(2)]).map(
        (value) => value.sequence,
      ),
    ).toEqual([1, 2, 3]);
  });
  it('accepts only a UUID run parameter and formats the run timestamp', () => {
    expect(AgentHelpers.readRunId('?run=' + runId)).toBe(runId);
    expect(AgentHelpers.readRunId('?run=../../secret')).toBeNull();
    expect(AgentHelpers.readRunId('')).toBeNull();
    expect(AgentHelpers.formatRunTime('2026-11-30T00:00:00Z')).toMatch(/30/);
  });
});
describe('authenticated server-sent event parsing', () => {
  it('rejects invalid payloads and unrelated events', () => {
    expect(
      AgentHelpers.parseProgressEvent('event: progress\ndata: ' + JSON.stringify(event(1))),
    ).toEqual(event(1));
    for (const frame of [
      'event: ping\ndata: {}',
      'event: progress\ndata: bad',
      'event: progress\ndata: null',
      'event: progress\ndata: {"sequence":0}',
      'event: progress\ndata: ' + JSON.stringify({ ...event(1), stage: 'invented' }),
    ])
      expect(AgentHelpers.parseProgressEvent(frame)).toBeNull();
  });
  it('handles split UTF-8 chunks, CRLF frames, comments and multiple events', async () => {
    const encoded = new TextEncoder().encode(
      ': connected\r\n\r\nevent: progress\r\ndata: ' +
        JSON.stringify({ ...event(1), message: 'Données' }) +
        '\r\n\r\nevent: progress\ndata: ' +
        JSON.stringify(event(2)) +
        '\n\n',
    );
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < encoded.length; i += 7) controller.enqueue(encoded.slice(i, i + 7));
        controller.close();
      },
    });
    const onEvent = vi.fn();
    await AgentHelpers.consumeProgressStream(
      new Response(stream),
      onEvent,
      new AbortController().signal,
    );
    expect(onEvent).toHaveBeenCalledTimes(2);
    expect(onEvent.mock.calls[0][0].message).toBe('Données');
  });
  it('rejects missing streams, oversized frames and aborted reads', async () => {
    await expect(
      AgentHelpers.consumeProgressStream(
        new Response(null),
        () => {},
        new AbortController().signal,
      ),
    ).rejects.toThrow(/unavailable/);
    await expect(
      AgentHelpers.consumeProgressStream(
        new Response('x'.repeat(65537)),
        () => {},
        new AbortController().signal,
      ),
    ).rejects.toThrow(/size/);
    const controller = new AbortController();
    controller.abort();
    await expect(
      AgentHelpers.consumeProgressStream(new Response('data'), () => {}, controller.signal),
    ).rejects.toThrow();
  });
});
describe('report signature verification', () => {
  it('canonicalizes objects like the backend, including nested arrays and optional properties', () => {
    expect(
      ReportHelpers.canonicalReportJson({
        z: undefined,
        b: [null, true, { b: 2, a: 1 }],
        a: 'x',
      }),
    ).toBe('{"a":"x","b":[null,true,{"a":1,"b":2}]}');
  });
  it('verifies payment metadata against the signed report', async () => {
    const pair = generateKeyPairSync('ed25519');
    const value = completedRun();
    const payment = {
      scheme: 'exact',
      network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27',
      asset: 'CCD',
      amount: '10000',
      payer: 'test payer',
      payTo: 'test recipient',
      transaction: 'a'.repeat(64),
    } as const;
    const report = { ...value.report!, payment };
    const publicKey = pair.publicKey.export({ type: 'spki', format: 'pem' }).toString();
    const reportDigest = await ReportHelpers.hashReport(report);
    const receipt = {
      ...value.receipt!,
      payment,
      reportDigest,
      publicKey,
      keyId: await ReportHelpers.hashReport(publicKey),
      signature: sign(null, Buffer.from(reportDigest), pair.privateKey).toString('base64'),
    };
    expect(await ReportHelpers.verifyReportSignature({ report, receipt })).toBe(true);
    expect(
      await ReportHelpers.verifyReportSignature({
        report,
        receipt: { ...receipt, payment: { ...payment, transaction: 'b'.repeat(64) } },
      }),
    ).toBe(false);
  });
  it('verifies actual Ed25519 signatures and detects modified reports and receipts', async () => {
    const pair = generateKeyPairSync('ed25519');
    const value = completedRun();
    const report = value.report!;
    const publicKey = pair.publicKey.export({ type: 'spki', format: 'pem' }).toString();
    const reportDigest = await ReportHelpers.hashReport(report);
    const receipt = {
      ...value.receipt!,
      reportDigest,
      publicKey,
      keyId: await ReportHelpers.hashReport(publicKey),
      signature: sign(null, Buffer.from(reportDigest), pair.privateKey).toString('base64'),
    };
    expect(await ReportHelpers.verifyReportSignature({ report, receipt })).toBe(true);
    expect(
      await ReportHelpers.verifyReportSignature({
        report: { ...report, model: 'tampered' },
        receipt,
      }),
    ).toBe(false);
    expect(
      await ReportHelpers.verifyReportSignature({
        report,
        receipt: { ...receipt, keyId: 'wrong' },
      }),
    ).toBe(false);
    expect(
      await ReportHelpers.verifyReportSignature({
        report,
        receipt: { ...receipt, signature: 'invalid' },
      }),
    ).toBe(false);
    expect(
      await ReportHelpers.verifyReportSignature({
        report,
        receipt: {
          ...receipt,
          publicKey: 'bad pem',
          keyId: await ReportHelpers.hashReport('bad pem'),
        },
      }),
    ).toBe(false);
  });
});

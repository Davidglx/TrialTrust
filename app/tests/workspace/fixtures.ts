import type { AgentClient, AgentHealth } from '../../src/types/agent-api';
import type { PatientRecord } from '../../src/types/api-patient';
import type { AgentRun, RunEvent } from '../../src/types/api-run';
import type { TrialSnapshot } from '../../src/types/api-trial';
import { vi } from 'vitest';
export const patientId = '11111111-1111-4111-8111-111111111111';
export const runId = '22222222-2222-4222-8222-222222222222';
export const time = '2026-11-30T00:00:00.000Z';
export const patient: PatientRecord = {
  id: patientId,
  provenance: 'synthetic',
  createdAt: time,
  sources: [
    { id: 'text:1', label: 'Patient summary, line 1', text: '55 years old' },
    { id: 'text:2', label: 'Patient summary, line 2', text: 'Type 2 diabetes diagnosed in 2018' },
  ],
};
export const trial: TrialSnapshot = {
  id: 'NCT12345678',
  title: 'A study of metabolic health',
  conditions: ['Type 2 diabetes'],
  status: 'RECRUITING',
  eligibilityText:
    'Inclusion criteria:\nAge 40 to 75\nDocumented type 2 diabetes\neGFR at least 60',
  criteria: [
    { id: 'criterion:1', kind: 'inclusion', text: 'Age 40 to 75' },
    { id: 'criterion:2', kind: 'inclusion', text: 'Documented type 2 diabetes' },
    { id: 'criterion:3', kind: 'inclusion', text: 'eGFR at least 60' },
  ],
  source: 'clinicaltrials.gov',
  sourceUrl: 'https://clinicaltrials.gov/study/NCT12345678',
  retrievedAt: time,
  lastUpdated: '2026-11-20',
  digest: 'trial-digest',
};
export const health: AgentHealth = {
  status: 'ok',
  service: 'trialtrust-agents',
  model: 'claude-haiku-5-5',
  aiConfigured: true,
  registry: 'clinicaltrials.gov',
  identity: 'local',
  payments: 'not_connected',
};
export function event(sequence: number, stage: RunEvent['stage'] = 'screening'): RunEvent {
  return {
    sequence,
    stage,
    message:
      stage === 'completed'
        ? 'Report ready for human review'
        : 'Comparing patient sources with criteria',
    at: time,
  };
}
export function queuedRun(): AgentRun {
  return {
    id: runId,
    input: { patientId, maxTrials: 1, trialIds: [trial.id] },
    stage: 'queued',
    createdAt: time,
    updatedAt: time,
    events: [event(1, 'queued')],
    report: null,
    receipt: null,
    error: null,
  };
}
export function completedRun(): AgentRun {
  return {
    ...queuedRun(),
    stage: 'completed',
    events: [event(1, 'queued'), event(2, 'intake'), event(3, 'screening'), event(4, 'completed')],
    report: {
      version: '1',
      runId,
      patientId,
      provenance: 'synthetic',
      createdAt: time,
      model: 'claude-haiku-5-5',
      usage: { inputTokens: 100, outputTokens: 200, calls: 2 },
      profile: { ageYears: 55, conditions: ['Type 2 diabetes'], facts: [] },
      trials: [trial],
      results: [
        {
          trialId: trial.id,
          trialDigest: trial.digest,
          reviewStatus: 'more_information_needed',
          findings: [
            {
              criterionId: 'criterion:1',
              status: 'met',
              explanation: 'Recorded age is within range.',
              evidence: [{ sourceId: 'text:1', quote: '55 years old' }],
              missingInformation: [],
            },
            {
              criterionId: 'criterion:2',
              status: 'not_met',
              explanation: 'A synthetic conflict for testing.',
              evidence: [{ sourceId: 'text:2', quote: 'Type 2 diabetes' }],
              missingInformation: [],
            },
            {
              criterionId: 'criterion:3',
              status: 'unknown',
              explanation: 'Kidney-function result absent.',
              evidence: [],
              missingInformation: ['Current eGFR result with date and units'],
            },
          ],
        },
      ],
      requiresHumanReview: true,
    },
    receipt: {
      algorithm: 'Ed25519',
      reportDigest: 'report-digest',
      signature: 'signature',
      publicKey: 'public-key',
      keyId: 'key-id',
      anchoring: 'not_anchored',
      payment: null,
    },
  };
}
export function fakeClient(): AgentClient {
  return {
    health: vi.fn(async () => health),
    patients: {
      create: vi.fn(async () => patient),
      get: vi.fn(async () => patient),
      upload: vi.fn(async () => patient),
    },
    trials: { search: vi.fn(async () => ({ trials: [trial], nextPageToken: null })) },
    runs: {
      create: vi.fn(async () => queuedRun()),
      get: vi.fn(async () => completedRun()),
      list: vi.fn(async () => []),
      getReportAnchor: vi.fn(async () => completedRun().receipt!),
      anchorReport: vi.fn(async () => completedRun().receipt!),
      cancel: vi.fn(async () => ({ ...queuedRun(), stage: 'cancelled' as const })),
      events: vi.fn(async (_id, _after, onEvent) => {
        onEvent(event(3, 'screening'));
        onEvent(event(4, 'completed'));
      }),
    },
  };
}

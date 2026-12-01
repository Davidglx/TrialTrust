import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { readEnvironment } from '../config/environment.js';
import { CanonicalJsonHelpers } from '../helpers/canonical-json.js';
import { PatientSourceHelpers } from '../helpers/patient-sources.js';
import { EvidenceValidationHelpers } from '../helpers/evidence-validation.js';
import { TrialCriteriaHelpers } from '../helpers/trial-criteria.js';
import { ValidationHelpers } from '../helpers/validation.js';
import { AgentError, RunErrorHelpers } from '../helpers/run-errors.js';
import { patientInputSchema } from '../modules/patients/dto/create-patient.dto.js';
import { createRunSchema } from '../modules/runs/dto/create-run.dto.js';
import { trialSearchSchema } from '../modules/trials/dto/search-trials.dto.js';
import { providedTrialSchema } from '../modules/trials/dto/provided-trial.dto.js';
import { findings, patient, profile, trial } from './fixtures.js';
test('environment defaults to Haiku and loopback; rejects invalid or unauthenticated public binding', () => {
  const env = readEnvironment({});
  assert.equal(env.HOST, '127.0.0.1');
  assert.equal(env.ANTHROPIC_MODEL, 'claude-haiku-5-5');
  assert.throws(() => readEnvironment({ HOST: '0.0.0.0' }), /requires/);
  assert.throws(() => readEnvironment({ PORT: 'zero' }), /Invalid/);
  assert.throws(() => readEnvironment({ API_ACCESS_TOKEN: 'short' }), /32/);
  assert.equal(
    readEnvironment({ HOST: '0.0.0.0', API_ACCESS_TOKEN: 'x'.repeat(32) }).HOST,
    '0.0.0.0',
  );
});
test('canonical hashes are stable under key reordering and change with content', () => {
  assert.equal(
    CanonicalJsonHelpers.digest({ b: 2, a: { c: 1 } }),
    CanonicalJsonHelpers.digest({ a: { c: 1 }, b: 2 }),
  );
  assert.notEqual(
    CanonicalJsonHelpers.digest({ a: 1 }),
    CanonicalJsonHelpers.digest({ a: 2 }),
  );
  assert.equal(
    CanonicalJsonHelpers.canonicalJson([null, true, { b: undefined, a: 'x' }]),
    '[null,true,{"a":"x"}]',
  );
  assert.throws(() => CanonicalJsonHelpers.canonicalJson(undefined));
});
test('DTOs reject empty patients, extra fields, invalid trial ids and cost-limit bypasses', () => {
  for (const input of [
    {},
    { text: ' ' },
    { text: 'ok', apiKey: 'no' },
    { structured: [] },
  ])
    assert.equal(patientInputSchema.safeParse(input).success, false);
  assert.equal(
    patientInputSchema.parse({ text: 'Any condition' }).provenance,
    'synthetic',
  );
  assert.equal(
    patientInputSchema.parse({
      structured: { resourceType: 'Bundle' },
      provenance: 'real',
    }).provenance,
    'real',
  );
  assert.equal(
    createRunSchema.safeParse({ patientId: patient().id, maxTrials: 6 })
      .success,
    false,
  );
  assert.equal(
    createRunSchema.safeParse({ patientId: patient().id, trialIds: ['bad'] })
      .success,
    false,
  );
  assert.equal(
    createRunSchema.safeParse({
      patientId: patient().id,
      trialIds: ['NCT12345678'],
      trials: [{ id: 'x', title: 'x', eligibilityText: 'x' }],
    }).success,
    false,
  );
  assert.equal(
    trialSearchSchema.parse({ condition: 'Asthma', pageSize: '2' }).pageSize,
    2,
  );
  assert.equal(
    trialSearchSchema.safeParse({ condition: 'Asthma', pageSize: 500 }).success,
    false,
  );
  assert.equal(
    providedTrialSchema.safeParse({
      id: '../bad',
      title: 'x',
      eligibilityText: 'x',
    }).success,
    false,
  );
});
test('patient sources preserve exact quotes with stable ids and bound combined input size', () => {
  const result = PatientSourceHelpers.buildPatientSources({
    provenance: 'synthetic',
    text: ' age 55\n\r\n asthma ',
    structured: { resourceType: 'Condition' },
  });
  assert.deepEqual(
    result.map((source) => source.id),
    ['text:1', 'text:2', 'structured:1'],
  );
  assert.equal(result[1].text, 'asthma');
  assert.throws(() =>
    PatientSourceHelpers.buildPatientSources({ provenance: 'synthetic' }),
  );
  assert.throws(() =>
    PatientSourceHelpers.buildPatientSources({
      provenance: 'synthetic',
      text: 'x'.repeat(40000),
      structured: { x: 'x'.repeat(40000) },
    }),
  );
  assert.throws(() =>
    PatientSourceHelpers.buildPatientSources({
      provenance: 'synthetic',
      structured: { x: 'x'.repeat(60001) },
    }),
  );
  assert.throws(() =>
    PatientSourceHelpers.buildPatientSources({
      provenance: 'synthetic',
      text: Array(501).fill('line').join('\n'),
    }),
  );
});
test('criterion parser retains every nonempty block and inclusion/exclusion direction', () => {
  const result = TrialCriteriaHelpers.splitCriteria(
    'Minimum age: 18\n\n**Inclusion Criteria:**\n* Asthma\nExclusion criteria: smoking\n* recent treatment',
  );
  assert.equal(result.length, 4);
  assert.deepEqual(
    result.map((item) => item.kind),
    ['unspecified', 'inclusion', 'exclusion', 'exclusion'],
  );
  assert.throws(() => TrialCriteriaHelpers.splitCriteria(' '));
  assert.throws(() =>
    TrialCriteriaHelpers.splitCriteria(Array(81).fill('criterion').join('\n')),
  );
});
test('evidence validation rejects hallucinated profile quotes and downgrades uncited findings', () => {
  const p = patient();
  const t = trial();
  const f = findings();
  assert.equal(
    EvidenceValidationHelpers.evidenceExists(
      { sourceId: 'text:1', quote: '55' },
      p,
    ),
    true,
  );
  assert.equal(
    EvidenceValidationHelpers.evidenceExists(
      { sourceId: 'wrong', quote: '55' },
      p,
    ),
    false,
  );
  assert.deepEqual(
    EvidenceValidationHelpers.validateProfile(profile(), p),
    profile(),
  );
  const bad = profile();
  bad.facts[0].evidence[0].quote = 'invented';
  assert.throws(
    () => EvidenceValidationHelpers.validateProfile(bad, p),
    /INVALID_PATIENT_CITATION/,
  );
  assert.equal(
    EvidenceValidationHelpers.validateFindings(f, p, t).reviewStatus,
    'more_information_needed',
  );
  f.findings[0].evidence[0].quote = 'invented';
  assert.equal(
    EvidenceValidationHelpers.validateFindings(f, p, t).findings[0].status,
    'unknown',
  );
  f.findings[1].evidence = [];
  assert.equal(
    EvidenceValidationHelpers.validateFindings(f, p, t).findings[1].status,
    'unknown',
  );
});
test('screening requires complete unique criteria coverage and computes conflicts conservatively', () => {
  const p = patient();
  const t = trial();
  assert.throws(
    () =>
      EvidenceValidationHelpers.validateFindings(
        { findings: findings().findings.slice(1) },
        p,
        t,
      ),
    /COVERAGE/,
  );
  const duplicate = findings();
  duplicate.findings[2].criterionId = 'criterion:1';
  assert.throws(
    () => EvidenceValidationHelpers.validateFindings(duplicate, p, t),
    /COVERAGE/,
  );
  const conflict = findings();
  conflict.findings[0].status = 'not_met';
  assert.equal(
    EvidenceValidationHelpers.validateFindings(conflict, p, t).reviewStatus,
    'potential_conflict',
  );
  const all = findings();
  all.findings[2] = { ...all.findings[0], criterionId: 'criterion:3' };
  assert.equal(
    EvidenceValidationHelpers.validateFindings(all, p, t).reviewStatus,
    'criteria_supported',
  );
});
test('validation and public errors never disclose raw patient/provider content', () => {
  assert.throws(
    () => ValidationHelpers.parseInput(z.string(), 1),
    /validation/,
  );
  assert.equal(ValidationHelpers.parseInput(z.string(), 'ok'), 'ok');
  assert.deepEqual(
    RunErrorHelpers.publicRunError(new Error('secret patient record')),
    {
      code: 'RUN_FAILED',
      message:
        'The run could not be completed. No eligibility decision was made.',
    },
  );
  assert.equal(
    RunErrorHelpers.publicRunError(new AgentError('NO_TRIALS', 'No trials'))
      .code,
    'NO_TRIALS',
  );
});

import 'reflect-metadata';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { readEnvironment } from '../config/environment.js';
import type { PatientRecord, PatientProfile } from '../types/patient.js';
import type { AgentRun, ScreeningReport } from '../types/run.js';
import { TrialCriteriaHelpers } from '../helpers/trial-criteria.js';
import type { SpecialistResult } from '../types/screening.js';
import type { TrialSnapshot } from '../types/trial.js';
export function environment() {
  const directory = mkdtempSync(join(tmpdir(), 'trialtrust-test-'));
  return {
    value: readEnvironment({
      DATA_DIRECTORY: directory,
      WALLET_AUTH_ENABLED: 'false',
      ANTHROPIC_API_KEY: 'test-key',
    }),
    cleanup: () => rmSync(directory, { recursive: true, force: true }),
  };
}
export function patient(): PatientRecord {
  return {
    id: randomUUID(),
    provenance: 'synthetic',
    createdAt: new Date().toISOString(),
    sources: [
      { id: 'text:1', label: 'Summary, line 1', text: '55 years old' },
      {
        id: 'text:2',
        label: 'Summary, line 2',
        text: 'Type 2 diabetes diagnosed in 2018',
      },
    ],
  };
}
export function profile(): PatientProfile {
  return {
    ageYears: 55,
    conditions: ['Type 2 diabetes'],
    facts: [
      {
        label: 'diagnosis',
        value: 'Type 2 diabetes',
        evidence: [{ sourceId: 'text:2', quote: 'Type 2 diabetes' }],
      },
    ],
  };
}
export function trial(): TrialSnapshot {
  return TrialCriteriaHelpers.providedTrial({
    id: 'provided-1',
    title: 'Synthetic protocol',
    conditions: ['Type 2 diabetes'],
    eligibilityText:
      'Inclusion criteria:\nAge 40 to 75\nDocumented diagnosis\neGFR at least 60',
  });
}
export function findings(): SpecialistResult {
  return {
    findings: [
      {
        criterionId: 'criterion:1',
        status: 'met' as const,
        explanation: 'Age is within range',
        evidence: [{ sourceId: 'text:1', quote: '55 years old' }],
        missingInformation: [],
      },
      {
        criterionId: 'criterion:2',
        status: 'met' as const,
        explanation: 'Diagnosis documented',
        evidence: [{ sourceId: 'text:2', quote: 'Type 2 diabetes' }],
        missingInformation: [],
      },
      {
        criterionId: 'criterion:3',
        status: 'unknown' as const,
        explanation: 'No eGFR provided',
        evidence: [],
        missingInformation: ['Current eGFR result with date and units'],
      },
    ],
  };
}
export function run(patientId = patient().id): AgentRun {
  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    input: {
      patientId,
      maxTrials: 3,
      trials: [
        {
          id: 'provided-1',
          title: 'Synthetic protocol',
          conditions: [],
          eligibilityText: trial().eligibilityText,
        },
      ],
    },
    stage: 'queued',
    createdAt: now,
    updatedAt: now,
    events: [],
    report: null,
    receipt: null,
    error: null,
  };
}
export function report(): ScreeningReport {
  return {
    version: '1',
    runId: randomUUID(),
    patientId: randomUUID(),
    provenance: 'synthetic',
    createdAt: new Date().toISOString(),
    model: 'claude-haiku-5-5',
    usage: { inputTokens: 10, outputTokens: 20, calls: 2 },
    profile: profile(),
    trials: [trial()],
    results: [],
    requiresHumanReview: true,
  };
}
export function study(id = 'NCT12345678') {
  return {
    protocolSection: {
      identificationModule: { nctId: id, briefTitle: 'Registry protocol' },
      statusModule: {
        overallStatus: 'RECRUITING',
        lastUpdatePostDateStruct: { date: '2026-11-20' },
      },
      conditionsModule: { conditions: ['Asthma'] },
      eligibilityModule: {
        eligibilityCriteria:
          'Inclusion Criteria:\nAsthma diagnosis\nExclusion Criteria:\nSmoking',
        minimumAge: '18 Years',
        maximumAge: '75 Years',
        sex: 'ALL',
      },
    },
  };
}
export function modelResponse(data: unknown, stopReason = 'end_turn') {
  return {
    content: [{ type: 'text', text: JSON.stringify(data) }],
    stop_reason: stopReason,
    usage: { input_tokens: 100, output_tokens: 80 },
  };
}
export function pdfBuffer(text = 'Synthetic patient age 55') {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(`BT /F1 12 Tf 72 720 Td (${text}) Tj ET`)} >>\nstream\nBT /F1 12 Tf 72 720 Td (${text}) Tj ET\nendstream`,
  ];
  let content = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(content));
    content += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(content);
  content += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => String(offset).padStart(10, '0') + ' 00000 n \n')
    .join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(content);
}
export function upload(
  originalname: string,
  buffer: Buffer,
): Express.Multer.File {
  return {
    originalname,
    buffer,
    size: buffer.length,
    mimetype: 'application/octet-stream',
  } as Express.Multer.File;
}

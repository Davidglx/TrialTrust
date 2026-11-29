import type { CaseId } from '../types/workflow';

export function jobLogs(stage: number, event: number, caseId: CaseId): string[] {
  const logs = [
    [
      [
        'Opened patient-summary.txt',
        'Age: 55 · Type 2 diabetes · HbA1c: 8.2%',
        'Patient context attached to the screening request.',
      ],
      [
        'Searching the sample trial collection…',
        'Selected a fictional type 2 diabetes study.',
        'Trial criteria ready for comparison.',
      ],
      [
        'Read eligibility-criteria.json',
        'Age 40–75 · Type 2 diabetes · eGFR ≥60',
        'Source version attached to Case 014.',
      ],
    ],
    [
      [
        'Opened specialist-agent-card.json',
        'Reading the example provider and capabilities.',
        'Agent card inspection complete (simulated).',
      ],
      [
        'Comparing example card digests…',
        'Published card matches the sample registry entry.',
        'Identity verification is simulated in this run.',
      ],
      [
        'Bundling patient context and study criteria.',
        'Prepared the sample specialist request.',
        'Handoff complete. No payment or signing executed.',
      ],
    ],
    [
      [
        'Reading patient-summary.txt · line 1',
        'Found: 55 years · Required: 40–75',
        'Age criterion supported. Source attached.',
      ],
      [
        'Reading patient-summary.txt · line 2',
        'Found: documented type 2 diabetes',
        'Diagnosis criterion supported. Source attached.',
      ],
      caseId === 'missing'
        ? [
            'Searching the fictional laboratory record…',
            'No eGFR observation supplied.',
            'Kidney-function criterion needs evidence.',
          ]
        : [
            'Reading the supplied fictional laboratory result…',
            'Found: eGFR 72 · Required: at least 60',
            'Kidney-function criterion supported. Source attached.',
          ],
    ],
    [
      [
        'Collecting criterion findings…',
        caseId === 'missing'
          ? 'Age supported · Diagnosis supported · eGFR missing'
          : 'Age supported · Diagnosis supported · eGFR supported',
        'Source references attached to the report.',
      ],
      [
        'Preparing the example receipt envelope…',
        'Provider and report version included.',
        'Transaction and signature fields remain null.',
      ],
      [
        'Assembling screening-report.json',
        caseId === 'missing'
          ? 'Outcome: more information needed.'
          : 'Outcome: ready for human review.',
        'Sample report ready. Final decision stays with the study team.',
      ],
    ],
  ];
  return logs[stage][event];
}

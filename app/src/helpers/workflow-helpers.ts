import type { ActivityStage } from '../types/agent-activity';
import type { WorkflowTimeline, CaseId, SampleCase, WorkflowStep } from '../types/workflow';
export abstract class WorkflowHelpers {
  public static readonly activityStages: readonly ActivityStage[] = [
    {
      actor: 'Coordinator',
      title: 'Finding a trial to review',
      summary:
        'Use the recorded diagnosis to search the sample trial collection. Attach the criteria to the case.',
      working: 'Coordinator is gathering the trial criteria…',
      handoff: 'Trial criteria attached. Preparing the specialist handoff.',
      events: [
        {
          kind: 'source',
          label: 'Read the patient summary',
          detail:
            'Case 014 includes age 55, a type 2 diabetes diagnosis, and HbA1c 8.2%. This preview uses synthetic data only.',
        },
        {
          kind: 'search',
          label: 'Find a type 2 diabetes trial',
          detail:
            'This replay uses an illustrative collection. It does not query a live trial registry.',
        },
        {
          kind: 'source',
          label: 'Attach the eligibility criteria',
          detail:
            'The teaching example includes an age range of 40 to 75, a documented diagnosis, and an eGFR threshold.',
        },
      ],
    },
    {
      actor: 'Coordinator',
      title: 'Checking the specialist before handoff',
      summary:
        'The planned identity checks connect the specialist to a registered owner and published agent card.',
      working: 'Coordinator is previewing the specialist identity checks…',
      handoff: 'Identity-check example complete. Case passed to the specialist.',
      events: [
        {
          kind: 'identity',
          label: 'Inspect the specialist agent card',
          detail:
            'A live integration will retrieve the card and check its registered owner and active status. This action is simulated.',
        },
        {
          kind: 'identity',
          label: 'Compare the agent card digest',
          detail:
            'The planned check compares the published card digest with the registry. No registry verification runs in this preview.',
        },
        {
          kind: 'report',
          label: 'Prepare the screening handoff',
          detail:
            'The illustrative request carries the case context and the selected criteria. Signing and payment are not executed.',
        },
      ],
    },
    {
      actor: 'Specialist',
      title: 'Matching each criterion to its source',
      summary:
        'Record the evidence for each finding. Keep absent results visible for the study team.',
      working: 'Specialist is comparing the patient evidence with the criteria…',
      handoff: 'Criterion findings returned to the coordinator.',
      events: [
        {
          kind: 'source',
          label: 'Compare age 55 with the 40–75 range',
          detail:
            'Source: fictional patient summary, line 1. The recorded age supports this sample criterion.',
        },
        {
          kind: 'source',
          label: 'Locate the recorded diabetes diagnosis',
          detail:
            'Source: fictional patient summary, line 2. Type 2 diabetes is documented in the teaching example.',
        },
        {
          kind: 'search',
          label: 'Check the kidney-function evidence',
          detail: 'Compare the available eGFR observation with the illustrative threshold.',
        },
      ],
    },
    {
      actor: 'Specialist',
      title: 'Preparing the record for human review',
      summary:
        'Gather the findings and source references into one report. The study team retains the final decision.',
      working: 'Specialist is preparing the example review record…',
      handoff: 'Sample report returned to the coordinator for review.',
      events: [
        {
          kind: 'report',
          label: 'Collect findings and source references',
          detail:
            'Each illustrative finding keeps its patient-source reference or an explicit missing-evidence note.',
        },
        {
          kind: 'report',
          label: 'Prepare the example receipt envelope',
          detail:
            'The download includes the example report context. Transaction and cryptographic-signature fields remain null.',
        },
        {
          kind: 'report',
          label: 'Make the sample report available',
          detail:
            'The example can be downloaded for inspection. It is not a clinical eligibility decision.',
        },
      ],
    },
  ];

  public static readonly steps: readonly WorkflowStep[] = [
    {
      id: 'discover',
      title: 'Find candidate trials',
      actor: 'coordinator',
      duration: '1.2s',
      description:
        'The coordinator passes the case context and trial criteria to the screening specialist.',
      logs: [
        'coordinator received synthetic case 014',
        'search scope set to type 2 diabetes',
        'candidate found in the illustrative trial collection',
        'trial snapshot attached to the screening request',
      ],
    },
    {
      id: 'verify',
      title: 'Verify the specialist',
      actor: 'coordinator to specialist',
      duration: '0.8s',
      description:
        'Before the handoff, the coordinator checks the specialist’s identity and the integrity of its published card.',
      logs: [
        'request specialist agent card',
        'check registered owner and active status',
        'compare card digest with registered digest',
        'verify response to a fresh signing challenge',
        'handoff allowed in this illustrative run',
      ],
    },
    {
      id: 'screen',
      title: 'Check the criteria',
      actor: 'specialist to coordinator',
      duration: '2.1s',
      description:
        'The specialist returns a finding for each criterion, with a source reference or a request for more information.',
      logs: [
        'age criterion linked to patient summary, line 1',
        'condition criterion linked to patient summary, line 2',
        'laboratory criterion checked against available observations',
        'criterion findings returned to the coordinator',
      ],
    },
    {
      id: 'receipt',
      title: 'Keep the receipt',
      actor: 'specialist',
      duration: '0.3s',
      description:
        'The planned receipt links the report to its provider, source snapshot, and payment for independent review.',
      logs: [
        'collect source references and report version',
        'attach provider and task identifiers',
        'prepare report digest and receipt envelope',
        'route screening report to a human reviewer',
      ],
    },
  ];

  public static readonly sampleCases = {
    missing: {
      label: 'Missing evidence',
      summary: '55 years old · Type 2 diabetes · HbA1c 8.2%',
      outcome: 'More information needed',
      detail:
        'Kidney function is required by this sample criterion. The patient summary has no eGFR result.',
      observation: 'eGFR result absent',
    },
    complete: {
      label: 'Evidence supplied',
      summary: '55 years old · Type 2 diabetes · HbA1c 8.2% · eGFR 72',
      outcome: 'Ready for human review',
      detail:
        'The added eGFR result supports the sample threshold of 60 or above. A study team would review the full protocol.',
      observation: 'eGFR 72 mL/min/1.73 m²',
    },
  } satisfies Record<CaseId, SampleCase>;

  public static readonly ACTION_MS = 1500;
  public static readonly ACTIONS_PER_STAGE = 3;
  public static readonly STAGE_COUNT = 4;
  public static readonly STAGE_MS = WorkflowHelpers.ACTION_MS * WorkflowHelpers.ACTIONS_PER_STAGE;
  public static readonly TOTAL_MS = WorkflowHelpers.STAGE_MS * WorkflowHelpers.STAGE_COUNT;
  public static readTimeline(milliseconds: number): WorkflowTimeline {
    const elapsed = Math.min(WorkflowHelpers.TOTAL_MS, Math.max(0, milliseconds));
    const completedActions = Math.floor(elapsed / WorkflowHelpers.ACTION_MS);
    const activeIndex = Math.min(
      WorkflowHelpers.STAGE_COUNT - 1,
      Math.floor(elapsed / WorkflowHelpers.STAGE_MS),
    );
    const eventIndex = Math.min(
      WorkflowHelpers.ACTIONS_PER_STAGE - 1,
      Math.floor((elapsed - activeIndex * WorkflowHelpers.STAGE_MS) / WorkflowHelpers.ACTION_MS),
    );
    const eventProgress =
      elapsed === WorkflowHelpers.TOTAL_MS
        ? 1
        : (elapsed % WorkflowHelpers.ACTION_MS) / WorkflowHelpers.ACTION_MS;
    return {
      elapsed,
      completedActions,
      activeIndex,
      eventIndex,
      eventProgress,
      progress: elapsed / WorkflowHelpers.TOTAL_MS,
    };
  }
  public static jobLogs(stage: number, event: number, caseId: CaseId): string[] {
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
}

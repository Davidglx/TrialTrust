import type { ActivityStage } from '../../types/agent-activity';

export const activityStages: ActivityStage[] = [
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

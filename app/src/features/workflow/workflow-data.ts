import type { CaseId, SampleCase, WorkflowStep } from '../../types/workflow';

export const steps: WorkflowStep[] = [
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

export const sampleCases = {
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

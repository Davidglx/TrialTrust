import type { IntakeMode, SyntheticCase } from '../types/workspace';
import type { PatientInput, PatientProvenance, PatientSource } from '../types/api-patient';
export abstract class PatientHelpers {
  public static readonly syntheticCases: readonly SyntheticCase[] = [
    {
      id: 'metabolic',
      label: 'Metabolic health',
      condition: 'Type 2 diabetes',
      description: 'An absent lab result to follow through screening.',
      text: '55 years old\nType 2 diabetes diagnosed in 2018\nHbA1c 8.2 percent, measured this month\nTaking metformin\nNo kidney-function laboratory result has been supplied.',
    },
    {
      id: 'respiratory',
      label: 'Respiratory care',
      condition: 'Asthma',
      description: 'Documented asthma with a recent lung-function result.',
      text: '34 years old\nAsthma diagnosed in 2012\nDaily inhaled corticosteroid and rescue albuterol\nFEV1 76 percent predicted, measured this month\nNo smoking history reported\nTwo asthma exacerbations in the past year.',
    },
    {
      id: 'oncology',
      label: 'Oncology',
      condition: 'Breast cancer',
      description: 'A diagnosis with treatment details still needed.',
      text: '49 years old\nBreast cancer diagnosed this year\nPathology describes invasive ductal carcinoma\nHormone-receptor and HER2 results have not been supplied\nTreatment history and current performance status are not documented.',
    },
  ];

  public static sourceContext(
    source: PatientSource,
    sources: PatientSource[] = [],
  ): PatientSource[] {
    const family = source.id.split(':')[0];
    const related = sources.filter((item) => item.id.split(':')[0] === family);
    return related.some((item) => item.id === source.id) ? related : [source];
  }
  public static buildPatientInput(
    mode: IntakeMode,
    text: string,
    provenance: PatientProvenance,
  ): PatientInput {
    if (!text.trim())
      throw new Error(mode === 'json' ? 'Add a JSON patient record.' : 'Add a patient summary.');
    if (text.length > 60000) throw new Error('Patient input must be under 60,000 characters.');
    if (mode === 'json') {
      let structured: unknown;
      try {
        structured = JSON.parse(text);
      } catch {
        throw new Error('The JSON could not be read. Check its syntax.');
      }
      if (!structured || typeof structured !== 'object' || Array.isArray(structured))
        throw new Error('Provide a JSON object, such as a patient record or FHIR bundle.');
      return { provenance, structured: structured as Record<string, unknown> };
    }
    if (text.split(/\r?\n/).filter((line) => line.trim()).length > 500)
      throw new Error('Use no more than 500 nonempty lines.');
    return { provenance, text: text.trim() };
  }
  public static validatePatientFile(file: File): string | null {
    if (!/\.(pdf|txt|json)$/i.test(file.name)) return 'Choose a PDF, TXT, or JSON file.';
    if (!file.size) return 'This file is empty.';
    if (file.size > 5 * 1024 * 1024) return 'Files must be 5 MiB or smaller.';
    return null;
  }
}

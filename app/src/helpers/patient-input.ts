import type { IntakeMode } from '../types/workspace';
import type { PatientInput, PatientProvenance } from '../types/api-patient';
export function buildPatientInput(
  mode: IntakeMode,
  text: string,
  provenance: PatientProvenance,
): PatientInput {
  if (!text.trim())
    throw new Error(mode === 'json' ? 'Add a JSON patient record.' : 'Add a patient summary.');
  if (text.length > 60_000) throw new Error('Patient input must be under 60,000 characters.');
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
export function validatePatientFile(file: File): string | null {
  if (!/\.(pdf|txt|json)$/i.test(file.name)) return 'Choose a PDF, TXT, or JSON file.';
  if (!file.size) return 'This file is empty.';
  if (file.size > 5 * 1024 * 1024) return 'Files must be 5 MiB or smaller.';
  return null;
}

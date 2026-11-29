import { z } from 'zod';

export interface PatientSource {
  id: string;
  label: string;
  text: string;
}
export interface PatientRecord {
  id: string;
  externalId?: string;
  provenance: 'synthetic' | 'real';
  createdAt: string;
  sources: PatientSource[];
}

export const evidenceReferenceSchema = z
  .object({
    sourceId: z.string().min(1),
    quote: z.string().min(1).max(2_000),
  })
  .strict();
export const patientProfileSchema = z
  .object({
    conditions: z.array(z.string().min(1).max(200)).max(20),
    ageYears: z.number().min(0).max(130).nullable(),
    facts: z
      .array(
        z
          .object({
            label: z.string().min(1).max(300),
            value: z.string().min(1).max(1_000),
            evidence: z.array(evidenceReferenceSchema).min(1).max(5),
          })
          .strict(),
      )
      .max(100),
  })
  .strict();
export type PatientProfile = z.infer<typeof patientProfileSchema>;
export type EvidenceReference = z.infer<typeof evidenceReferenceSchema>;

import { z } from 'zod';

export const patientInputSchema = z
  .object({
    externalId: z.string().trim().min(1).max(100).optional(),
    provenance: z.enum(['synthetic', 'real']).default('synthetic'),
    text: z.string().trim().min(1).max(60_000).optional(),
    structured: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()
  .refine(
    (value) => Boolean(value.text || value.structured),
    'Provide text or structured patient data',
  );
export type PatientInput = z.infer<typeof patientInputSchema>;

export const uploadPatientSchema = z
  .object({
    externalId: z.string().trim().min(1).max(100).optional(),
    provenance: z.enum(['synthetic', 'real']).default('synthetic'),
  })
  .strict();

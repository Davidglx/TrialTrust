import { z } from 'zod';
import { evidenceReferenceSchema } from './patient.js';

export const specialistResultSchema = z
  .object({
    findings: z
      .array(
        z
          .object({
            criterionId: z.string().min(1),
            status: z.enum(['met', 'not_met', 'unknown']),
            explanation: z.string().min(1).max(2_000),
            evidence: z.array(evidenceReferenceSchema).max(10),
            missingInformation: z.array(z.string().min(1).max(500)).max(10),
          })
          .strict(),
      )
      .min(1)
      .max(80),
  })
  .strict();
export type SpecialistResult = z.infer<typeof specialistResultSchema>;
export type Finding = SpecialistResult['findings'][number] & {
  method?: 'deterministic_rule' | 'model_proposal';
};
export interface ModelUsage {
  inputTokens: number;
  outputTokens: number;
  calls: number;
}
export interface Completion<T> {
  data: T;
  usage: ModelUsage;
}
export interface ScreeningResult {
  trialId: string;
  trialDigest: string;
  findings: Finding[];
  reviewStatus:
    'criteria_supported' | 'potential_conflict' | 'more_information_needed';
}

import { z } from 'zod';
import { screeningRuleSchema } from '../../../types/screening-rule.js';

export const providedTrialSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{1,100}$/),
    title: z.string().trim().min(1).max(500),
    conditions: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
    eligibilityText: z.string().trim().min(1).max(30_000),
    rules: z.array(screeningRuleSchema).min(1).max(80).optional(),
  })
  .strict();
export type ProvidedTrial = z.infer<typeof providedTrialSchema>;

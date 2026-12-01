import { z } from 'zod';
import { providedTrialSchema } from '../../trials/dto/provided-trial.dto.js';

export const createRunSchema = z
  .object({
    patientId: z.uuid(),
    search: z
      .object({
        registry: z.enum(['clinicaltrials.gov', 'isrctn']).optional(),
        conditions: z
          .array(z.string().trim().min(1).max(200))
          .min(1)
          .max(3)
          .optional(),
        location: z.string().trim().min(1).max(200).optional(),
      })
      .strict()
      .optional(),
    trialIds: z
      .array(z.string().regex(/^(?:NCT|ISRCTN)\d{8}$/))
      .min(1)
      .max(5)
      .optional(),
    trials: z.array(providedTrialSchema).min(1).max(5).optional(),
    maxTrials: z.number().int().min(1).max(5).default(3),
  })
  .strict()
  .refine(
    (value) => !(value.trialIds && value.trials),
    'Use trialIds or provided trials, not both',
  );
export type CreateRun = z.infer<typeof createRunSchema>;

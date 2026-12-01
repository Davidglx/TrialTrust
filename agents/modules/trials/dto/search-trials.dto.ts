import { z } from 'zod';

export const trialSearchSchema = z
  .object({
    registry: z.enum(['clinicaltrials.gov', 'isrctn']).optional(),
    condition: z.string().trim().min(1).max(200),
    location: z.string().trim().min(1).max(200).optional(),
    pageSize: z.coerce.number().int().min(1).max(20).default(5),
    pageToken: z.string().min(1).max(2_000).optional(),
  })
  .strict();
export type TrialSearch = z.infer<typeof trialSearchSchema>;

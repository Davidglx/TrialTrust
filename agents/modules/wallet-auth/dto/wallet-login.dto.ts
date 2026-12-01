import { z } from 'zod';
export const walletChallengeSchema = z
  .object({
    account: z.string().min(40).max(60),
    genesisHash: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict();
const keyIndex = z
  .string()
  .regex(/^(0|[1-9]\d{0,2})$/)
  .refine((value) => Number(value) <= 255);
export const walletVerifySchema = z
  .object({
    id: z.string().regex(/^[a-f0-9]{64}$/),
    signature: z
      .record(
        keyIndex,
        z.record(keyIndex, z.string().regex(/^[a-fA-F0-9]{128}$/)),
      )
      .refine(
        (value) =>
          Object.keys(value).length > 0 &&
          Object.values(value).every((keys) => Object.keys(keys).length > 0),
      ),
  })
  .strict();

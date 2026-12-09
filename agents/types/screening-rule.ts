import { z } from 'zod';

const factId = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,79}$/);
const ageYears = z.number().int().min(0).max(130);
const unitCode = z.string().trim().min(1).max(40);
const comparison = {
  criterionId: z.string().regex(/^criterion:[1-9]\d*$/),
  criterionText: z.string().min(1).max(30_000),
  factId,
  operator: z.enum(['lt', 'lte', 'eq', 'gte', 'gt']),
};

export const screeningRuleSchema = z.discriminatedUnion('kind', [
  z
    .object({
      ...comparison,
      kind: z.literal('age_years'),
      threshold: ageYears,
    })
    .strict(),
  z
    .object({
      ...comparison,
      kind: z.literal('calendar_date'),
      threshold: z.iso.date(),
    })
    .strict(),
  z
    .object({
      ...comparison,
      kind: z.literal('lab_quantity'),
      threshold: z.number(),
      unit: unitCode,
    })
    .strict(),
]);
export type ScreeningRule = z.infer<typeof screeningRuleSchema>;

export const screeningFactSchema = z.discriminatedUnion('kind', [
  z
    .object({ id: factId, kind: z.literal('age_years'), value: ageYears })
    .strict(),
  z
    .object({
      id: factId,
      kind: z.literal('calendar_date'),
      value: z.iso.date(),
    })
    .strict(),
  z
    .object({
      id: factId,
      kind: z.literal('lab_quantity'),
      value: z.number(),
      unit: unitCode,
    })
    .strict(),
]);

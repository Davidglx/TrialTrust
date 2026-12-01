import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
export abstract class ValidationHelpers {
  public static parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
    const result = schema.safeParse(value);
    if (!result.success)
      throw new BadRequestException({
        code: 'INVALID_INPUT',
        message: 'Request validation failed',
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    return result.data;
  }
}

import { resolve } from 'node:path';
import { z } from 'zod';

const environmentSchema = z.object({
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3100),
  ANTHROPIC_API_KEY: z.string().default(''),
  ANTHROPIC_MODEL: z.string().default('claude-haiku-5-5'),
  ANTHROPIC_WORKSPACE_ID: z.string().default(''),
  API_ACCESS_TOKEN: z.string().default(''),
  CORS_ORIGIN: z.string().url().default('http://localhost:4180'),
  DATA_DIRECTORY: z.string().default('./data'),
  MAX_CONCURRENT_RUNS: z.coerce.number().int().min(1).max(4).default(1),
  MAX_QUEUED_RUNS: z.coerce.number().int().min(1).max(100).default(10),
});

export function readEnvironment(input: NodeJS.ProcessEnv = process.env) {
  const result = environmentSchema.safeParse(input);
  if (!result.success)
    throw new Error('Invalid backend environment configuration');
  const value = result.data;
  if (
    !['127.0.0.1', '::1', 'localhost'].includes(value.HOST) &&
    value.API_ACCESS_TOKEN.length < 32
  ) {
    throw new Error(
      'A non-loopback host requires API_ACCESS_TOKEN with at least 32 characters',
    );
  }
  if (value.API_ACCESS_TOKEN && value.API_ACCESS_TOKEN.length < 32) {
    throw new Error('API_ACCESS_TOKEN must contain at least 32 characters');
  }
  return { ...value, DATA_DIRECTORY: resolve(value.DATA_DIRECTORY) };
}

export type Environment = ReturnType<typeof readEnvironment>;
export const ENVIRONMENT = Symbol('environment');

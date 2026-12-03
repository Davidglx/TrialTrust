import { AccountAddress, ContractAddress } from '@concordium/web-sdk';
import { resolve } from 'node:path';
import { z } from 'zod';
import { readSpecialistBadge } from './specialist-badge.js';

const environmentSchema = z.object({
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3100),
  ANTHROPIC_API_KEY: z.string().default(''),
  ANTHROPIC_MODEL: z.string().default('claude-haiku-5-5'),
  ANTHROPIC_WORKSPACE_ID: z.string().default(''),
  WALLET_AUTH_ENABLED: z.enum(['true', 'false']).default('true'),
  WALLET_ALLOWED_ORIGINS: z
    .string()
    .default(
      'http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:4180',
    ),
  API_ACCESS_TOKEN: z.string().default(''),
  CORS_ORIGIN: z.string().url().default('http://localhost:4180'),
  DATA_DIRECTORY: z.string().default('./data'),
  SPECIALIST_REGISTRY_CONTRACT: z.string().default(''),
  SPECIALIST_REGISTRY_OWNER: z.string().default(''),
  SPECIALIST_CIS8004_BADGE: z.string().default(''),
  SPECIALIST_CIS8004_OWNER: z.string().default(''),
  SPECIALIST_CIS8004_CARD: z.string().default(''),
  ML_SERVICE_URL: z.string().default(''),
  ML_SERVICE_INTERNAL_HOST: z
    .string()
    .regex(/^(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)+)?$/)
    .max(63)
    .default(''),
  ML_SERVICE_TOKEN: z.string().default(''),
  ML_RETRIEVAL_MODE: z
    .enum(['auto', 'bm25', 'semantic', 'hybrid', 'learned'])
    .default('learned'),
  PAID_SCREENING_RECIPIENT: z.string().default(''),
  PAID_SCREENING_SPONSOR: z.string().default(''),
  PAID_SCREENING_SPONSOR_KEY: z.string().default(''),
  PAID_SCREENING_MICRO_CCD: z
    .string()
    .regex(/^(?:[1-9][0-9]{0,5}|1000000)$/)
    .default('10000'),
  REPORT_ANCHOR_ACCOUNT: z.string().default(''),
  REPORT_ANCHOR_KEY: z.string().default(''),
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
  if (value.ML_SERVICE_URL) {
    let url: URL;
    try {
      url = new URL(value.ML_SERVICE_URL);
    } catch {
      throw new Error('Invalid ML service URL');
    }
    const supportedHost =
      ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      url.origin === 'http://ml:3200';
    if (
      url.protocol !== 'http:' ||
      !supportedHost ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/'
    ) {
      throw new Error(
        'ML service URL must be a loopback HTTP origin or http://ml:3200',
      );
    }
    value.ML_SERVICE_URL = url.origin;
  } else if (
    value.ML_SERVICE_INTERNAL_HOST &&
    input.ML_SERVICE_URL === undefined
  ) {
    value.ML_SERVICE_URL = `http://${value.ML_SERVICE_INTERNAL_HOST}:3200`;
  }
  const paymentAccounts = [
    value.PAID_SCREENING_RECIPIENT,
    value.PAID_SCREENING_SPONSOR,
  ];
  if (paymentAccounts.some(Boolean) || value.PAID_SCREENING_SPONSOR_KEY) {
    try {
      if (
        value.WALLET_AUTH_ENABLED !== 'true' ||
        !/^[0-9a-fA-F]{64}$/.test(value.PAID_SCREENING_SPONSOR_KEY)
      )
        throw new Error();
      if (
        AccountAddress.isAlias(
          AccountAddress.fromBase58(value.PAID_SCREENING_RECIPIENT),
          AccountAddress.fromBase58(value.PAID_SCREENING_SPONSOR),
        )
      )
        throw new Error();
    } catch {
      throw new Error(
        'Paid screening requires wallet authentication and separate Testnet recipient and sponsor accounts with a valid sponsor key',
      );
    }
  }
  if (value.REPORT_ANCHOR_ACCOUNT || value.REPORT_ANCHOR_KEY) {
    try {
      AccountAddress.fromBase58(value.REPORT_ANCHOR_ACCOUNT);
      if (!/^[0-9a-fA-F]{64}$/.test(value.REPORT_ANCHOR_KEY)) throw new Error();
    } catch {
      throw new Error(
        'Report anchoring requires a valid Testnet publisher account and key',
      );
    }
  }
  readSpecialistRegistry(
    value.SPECIALIST_REGISTRY_CONTRACT,
    value.SPECIALIST_REGISTRY_OWNER,
  );
  readSpecialistBadge(
    value.SPECIALIST_CIS8004_BADGE,
    value.SPECIALIST_CIS8004_OWNER,
    value.SPECIALIST_CIS8004_CARD,
  );
  return { ...value, DATA_DIRECTORY: resolve(value.DATA_DIRECTORY) };
}

export function readSpecialistRegistry(contract: string, owner: string) {
  if (!contract && !owner) return undefined;
  const coordinates = /^(\d{1,20}),(\d{1,20})$/.exec(contract);
  try {
    if (!coordinates) throw new Error();
    const index = BigInt(coordinates[1]);
    const subindex = BigInt(coordinates[2]);
    if (index > 0xffffffffffffffffn || subindex > 0xffffffffffffffffn)
      throw new Error();
    return {
      address: ContractAddress.create(index, subindex),
      owner: AccountAddress.fromBase58(owner),
    };
  } catch {
    throw new Error(
      'Specialist registry requires a Testnet contract index,subindex and account owner',
    );
  }
}

export type Environment = ReturnType<typeof readEnvironment>;
export const ENVIRONMENT = Symbol('environment');

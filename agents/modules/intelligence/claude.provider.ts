import Anthropic from '@anthropic-ai/sdk';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
export const CLAUDE_CLIENT = Symbol('claude-client');
export const claudeProvider = {
  provide: CLAUDE_CLIENT,
  inject: [ENVIRONMENT],
  useFactory: (environment: Environment) =>
    new Anthropic({
      apiKey: environment.ANTHROPIC_API_KEY || 'not-configured',
      maxRetries: 0,
      timeout: 90_000,
      ...(environment.ANTHROPIC_WORKSPACE_ID
        ? {
            defaultHeaders: {
              'anthropic-workspace-id': environment.ANTHROPIC_WORKSPACE_ID,
            },
          }
        : {}),
    }),
};

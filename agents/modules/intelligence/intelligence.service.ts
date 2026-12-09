import { Inject, Injectable } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import { EvidenceValidationHelpers } from '../../helpers/evidence-validation.js';
import { evaluateScreeningRules } from '../../helpers/screening-rules.js';
import { TrialCriteriaHelpers } from '../../helpers/trial-criteria.js';
import { AgentError } from '../../helpers/run-errors.js';
import {
  patientProfileSchema,
  type PatientRecord,
  type PatientProfile,
} from '../../types/patient.js';
import {
  specialistResultSchema,
  type Completion,
  type ScreeningResult,
  type Finding,
} from '../../types/screening.js';
import type { TrialSnapshot } from '../../types/trial.js';
import { intakePrompt, screeningPrompt } from './screening-prompts.js';
import { CLAUDE_CLIENT } from './claude.provider.js';
const criteriaPerRequest = 16;
@Injectable()
export class IntelligenceService {
  constructor(
    @Inject(CLAUDE_CLIENT)
    private readonly client: Anthropic,
    @Inject(ENVIRONMENT)
    private readonly environment: Environment,
  ) {}
  isConfigured(): boolean {
    return Boolean(this.environment.ANTHROPIC_API_KEY);
  }
  async intake(
    patient: PatientRecord,
    signal: AbortSignal,
  ): Promise<Completion<PatientProfile>> {
    const result = await this.complete(
      patientProfileSchema,
      intakePrompt,
      { patientSources: patient.sources },
      3000,
      signal,
    );
    return {
      ...result,
      data: EvidenceValidationHelpers.validateProfile(result.data, patient),
    };
  }
  async screen(
    patient: PatientRecord,
    trial: TrialSnapshot,
    signal: AbortSignal,
  ): Promise<Completion<ScreeningResult>> {
    TrialCriteriaHelpers.assertScreenable(trial);
    const findings: Finding[] = evaluateScreeningRules(patient, trial);
    const evaluated = new Set(findings.map(({ criterionId }) => criterionId));
    const modelCriteria = trial.criteria.filter(({ id }) => !evaluated.has(id));
    const usage = { inputTokens: 0, outputTokens: 0, calls: 0 };
    for (
      let offset = 0;
      offset < modelCriteria.length;
      offset += criteriaPerRequest
    ) {
      signal.throwIfAborted();
      const criteria = modelCriteria.slice(offset, offset + criteriaPerRequest);
      const result = await this.complete(
        specialistResultSchema,
        screeningPrompt,
        {
          patientSources: patient.sources,
          trial,
          criterionIds: criteria.map(({ id }) => id),
        },
        8000,
        signal,
      );
      EvidenceValidationHelpers.validateFindingCoverage(
        result.data.findings,
        criteria,
      );
      for (const finding of result.data.findings)
        findings.push({ ...finding, method: 'model_proposal' });
      usage.calls += result.usage.calls;
      usage.inputTokens += result.usage.inputTokens;
      usage.outputTokens += result.usage.outputTokens;
    }
    signal.throwIfAborted();
    return {
      data: EvidenceValidationHelpers.validateFindings(
        { findings },
        patient,
        trial,
      ),
      usage,
    };
  }
  private async complete<T>(
    schema: z.ZodType<T>,
    system: string,
    data: unknown,
    maxTokens: number,
    signal: AbortSignal,
  ): Promise<Completion<T>> {
    if (!this.isConfigured())
      throw new AgentError(
        'AI_NOT_CONFIGURED',
        'Screening is currently unavailable; contact your workspace administrator',
      );
    try {
      const response = await this.client.messages.create(
        {
          model: this.environment.ANTHROPIC_MODEL,
          max_tokens: maxTokens,
          system,
          messages: [{ role: 'user', content: JSON.stringify(data) }],
          output_config: { format: zodOutputFormat(schema) },
        },
        { signal },
      );
      if (response.stop_reason !== 'end_turn')
        throw new AgentError(
          'AI_INCOMPLETE',
          'Screening ended before all findings were returned; no report was issued',
        );
      const text = response.content
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('');
      const parsed = schema.safeParse(JSON.parse(text));
      if (!parsed.success)
        throw new AgentError(
          'AI_INVALID_OUTPUT',
          'The screening result could not be validated',
        );
      return {
        data: parsed.data,
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          calls: 1,
        },
      };
    } catch (error) {
      if (signal.aborted || error instanceof AgentError) throw error;
      if (error instanceof Anthropic.AuthenticationError)
        throw new AgentError(
          'AI_AUTHENTICATION_FAILED',
          'Screening is currently unavailable; contact your workspace administrator',
        );
      if (error instanceof Anthropic.RateLimitError)
        throw new AgentError(
          'AI_RATE_LIMITED',
          'Screening is busy; try again later',
        );
      throw new AgentError(
        'AI_REQUEST_FAILED',
        'The screening request failed; no automatic retry was attempted',
      );
    }
  }
}

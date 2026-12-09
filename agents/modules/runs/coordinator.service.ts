import { Inject, Injectable } from '@nestjs/common';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import { promptDigests } from '../intelligence/screening-prompts.js';
import { CanonicalJsonHelpers } from '../../helpers/canonical-json.js';
import { AgentError } from '../../helpers/run-errors.js';
import { TrialCriteriaHelpers } from '../../helpers/trial-criteria.js';
import type { AgentRun, RunStage, ScreeningReport } from '../../types/run.js';
import type { TrialSnapshot } from '../../types/trial.js';
import type { ModelUsage, ScreeningResult } from '../../types/screening.js';
import { AgentRegistryService } from '../identity/agent-registry.service.js';
import { IdentityService } from '../identity/identity.service.js';
import { IntelligenceService } from '../intelligence/intelligence.service.js';
import { PatientsService } from '../patients/patients.service.js';
import { TrialsService } from '../trials/trials.service.js';
@Injectable()
export class CoordinatorService {
  constructor(
    private readonly patients: PatientsService,
    private readonly trials: TrialsService,
    private readonly intelligence: IntelligenceService,
    private readonly identity: IdentityService,
    @Inject(ENVIRONMENT)
    private readonly environment: Environment,
    private readonly registry: AgentRegistryService,
  ) {}
  async execute(
    run: AgentRun,
    signal: AbortSignal,
    progress: (stage: RunStage, message: string) => void | Promise<void>,
  ): Promise<ScreeningReport> {
    const patient = await this.patients.get(run.input.patientId);
    signal.throwIfAborted();
    await progress('intake', 'Extracting documented patient facts');
    const intake = await this.intelligence.intake(patient, signal);
    const usage: ModelUsage = { ...intake.usage };
    signal.throwIfAborted();
    await progress('discovery', 'Collecting trial eligibility snapshots');
    const snapshots = new Map<string, TrialSnapshot>();
    let oversizedCandidates = false;
    if (run.registrySnapshots) {
      for (const trial of run.registrySnapshots) snapshots.set(trial.id, trial);
    } else if (run.input.trials) {
      for (const input of run.input.trials.slice(0, run.input.maxTrials)) {
        if (snapshots.has(input.id))
          throw new AgentError(
            'DUPLICATE_TRIAL',
            'Provided trial identifiers must be unique',
          );
        const snapshot = TrialCriteriaHelpers.providedTrial(input);
        snapshots.set(snapshot.id, snapshot);
      }
    } else if (run.input.trialIds) {
      for (const id of [...new Set(run.input.trialIds)].slice(
        0,
        run.input.maxTrials,
      )) {
        signal.throwIfAborted();
        const snapshot = await this.trials.get(id, signal);
        snapshots.set(snapshot.id, snapshot);
      }
    } else {
      const conditions =
        run.input.search?.conditions ?? intake.data.conditions.slice(0, 3);
      if (!conditions.length)
        throw new AgentError(
          'CONDITION_REQUIRED',
          'No documented condition found; supply search conditions',
        );
      for (const condition of conditions) {
        signal.throwIfAborted();
        const result = await this.trials.search(
          {
            condition,
            registry: run.input.search?.registry,
            location: run.input.search?.location,
            pageSize: 20,
          },
          signal,
        );
        for (const trial of result.trials) {
          if (trial.criteria.length > 80) {
            oversizedCandidates = true;
            continue;
          }
          if (snapshots.size < run.input.maxTrials)
            snapshots.set(trial.id, trial);
        }
        if (snapshots.size >= run.input.maxTrials) break;
      }
    }
    if (!snapshots.size && oversizedCandidates)
      throw new AgentError(
        'NO_SCREENABLE_TRIALS',
        'The matching studies have protocols beyond the automatic screening limit. Review their registry records or try another search.',
      );
    for (const trial of snapshots.values())
      TrialCriteriaHelpers.assertScreenable(trial);
    if (!snapshots.size)
      throw new AgentError(
        'NO_TRIALS_FOUND',
        'No recruiting trials matched the search',
      );
    const results: ScreeningResult[] = [];
    for (const trial of snapshots.values()) {
      signal.throwIfAborted();
      await progress(
        'verification',
        this.registry.configured
          ? 'Checking the specialist registry and handoff signature'
          : 'Verifying the local specialist handoff signature',
      );
      await this.registry.requireVerifiedSpecialist();
      signal.throwIfAborted();
      const handoff = this.identity.handoff(
        CanonicalJsonHelpers.digest(patient),
        trial.digest,
      );
      if (
        !this.identity.verifyHandoff(
          handoff,
          CanonicalJsonHelpers.digest(patient),
          trial.digest,
        )
      )
        throw new AgentError(
          'HANDOFF_INVALID',
          'Specialist handoff verification failed',
        );
      await progress(
        'screening',
        `Screening trial ${results.length + 1} of ${snapshots.size}`,
      );
      const result = await this.intelligence.screen(patient, trial, signal);
      usage.calls += result.usage.calls;
      usage.inputTokens += result.usage.inputTokens;
      usage.outputTokens += result.usage.outputTokens;
      results.push(result.data);
    }
    signal.throwIfAborted();
    await progress('report', 'Signing the evidence report for human review');
    return {
      version: '1',
      runId: run.id,
      patientId: patient.id,
      provenance: patient.provenance,
      createdAt: new Date().toISOString(),
      model: this.environment.ANTHROPIC_MODEL,
      promptDigests,
      usage,
      profile: intake.data,
      trials: [...snapshots.values()],
      results,
      requiresHumanReview: true,
    };
  }
}

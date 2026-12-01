import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { z } from 'zod';
import { CanonicalJsonHelpers } from '../../helpers/canonical-json.js';
import { TrialCriteriaHelpers } from '../../helpers/trial-criteria.js';
import type { TrialSearchResult, TrialSnapshot } from '../../types/trial.js';
import type { TrialSearch } from './dto/search-trials.dto.js';
const studySchema = z.object({
  protocolSection: z.object({
    identificationModule: z.object({
      nctId: z.string().regex(/^NCT\d{8}$/),
      briefTitle: z.string(),
    }),
    statusModule: z.object({
      overallStatus: z.string(),
      lastUpdatePostDateStruct: z.object({ date: z.string() }).optional(),
    }),
    conditionsModule: z
      .object({ conditions: z.array(z.string()).optional() })
      .optional(),
    eligibilityModule: z.object({
      eligibilityCriteria: z.string().max(30000),
      minimumAge: z.string().optional(),
      maximumAge: z.string().optional(),
      sex: z.string().optional(),
    }),
  }),
});
@Injectable()
export class TrialsService {
  async search(
    input: TrialSearch,
    signal?: AbortSignal,
  ): Promise<TrialSearchResult> {
    const query = new URLSearchParams({
      'query.cond': input.condition,
      'filter.overallStatus': 'RECRUITING,NOT_YET_RECRUITING',
      pageSize: String(input.pageSize),
      format: 'json',
    });
    if (input.location) query.set('query.locn', input.location);
    if (input.pageToken) query.set('pageToken', input.pageToken);
    const data = z
      .object({
        studies: z.array(z.unknown()).default([]),
        nextPageToken: z.string().optional(),
      })
      .safeParse(await this.request(`/studies?${query}`, signal));
    if (!data.success)
      throw new ServiceUnavailableException(
        'Trial registry returned an invalid response',
      );
    return {
      trials: data.data.studies.map((study) => this.normalize(study)),
      nextPageToken: data.data.nextPageToken ?? null,
    };
  }
  async get(id: string, signal?: AbortSignal): Promise<TrialSnapshot> {
    if (!/^NCT\d{8}$/.test(id))
      throw new BadRequestException('Invalid ClinicalTrials.gov identifier');
    return this.normalize(await this.request(`/studies/${id}`, signal));
  }
  normalize(input: unknown): TrialSnapshot {
    const parsed = studySchema.safeParse(input);
    if (!parsed.success)
      throw new ServiceUnavailableException(
        'Trial registry record is missing eligibility data',
      );
    const {
      identificationModule: id,
      statusModule: status,
      conditionsModule,
      eligibilityModule: eligibility,
    } = parsed.data.protocolSection;
    const demographics = [
      eligibility.minimumAge && `Minimum age: ${eligibility.minimumAge}`,
      eligibility.maximumAge && `Maximum age: ${eligibility.maximumAge}`,
      eligibility.sex && `Sex eligibility: ${eligibility.sex}`,
    ]
      .filter(Boolean)
      .join('\n');
    const eligibilityText = [demographics, eligibility.eligibilityCriteria]
      .filter(Boolean)
      .join('\n\n');
    const snapshot = {
      id: id.nctId,
      title: id.briefTitle,
      conditions: conditionsModule?.conditions ?? [],
      status: status.overallStatus,
      eligibilityText,
      criteria: TrialCriteriaHelpers.splitCriteria(eligibilityText),
      source: 'clinicaltrials.gov' as const,
      sourceUrl: `https://clinicaltrials.gov/study/${id.nctId}`,
      retrievedAt: new Date().toISOString(),
      lastUpdated: status.lastUpdatePostDateStruct?.date ?? null,
    };
    return { ...snapshot, digest: CanonicalJsonHelpers.digest(snapshot) };
  }
  private async request(path: string, signal?: AbortSignal): Promise<unknown> {
    try {
      const response = await fetch(`https://clinicaltrials.gov/api/v2${path}`, {
        headers: { Accept: 'application/json' },
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(20000)])
          : AbortSignal.timeout(20000),
      });
      if (response.status === 404)
        throw new NotFoundException('Trial not found');
      if (!response.ok)
        throw new ServiceUnavailableException('Trial registry is unavailable');
      return await response.json();
    } catch (error) {
      if (signal?.aborted) throw error;
      if (
        error instanceof NotFoundException ||
        error instanceof ServiceUnavailableException
      )
        throw error;
      throw new ServiceUnavailableException('Trial registry request failed');
    }
  }
}

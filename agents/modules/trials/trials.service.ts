import {
  BadRequestException,
  Injectable,
  Optional,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { z } from 'zod';
import { RetrievalService } from '../retrieval/retrieval.service.js';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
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
  constructor(@Optional() private readonly retrieval?: RetrievalService) {}
  async search(
    input: TrialSearch,
    signal?: AbortSignal,
  ): Promise<TrialSearchResult> {
    if (input.registry === 'isrctn') {
      const result = await this.searchIsrctn(input, signal);
      return this.retrieval
        ? this.retrieval.rank(input.condition, result, signal)
        : result;
    }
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
    const result = {
      trials: data.data.studies.map((study) => this.normalize(study)),
      nextPageToken: data.data.nextPageToken ?? null,
    };
    return this.retrieval
      ? this.retrieval.rank(input.condition, result, signal)
      : result;
  }
  async get(id: string, signal?: AbortSignal): Promise<TrialSnapshot> {
    if (/^ISRCTN\d{8}$/.test(id)) {
      const records = await this.requestIsrctn(
        `/trial/${id}/format/who`,
        signal,
      );
      if (records.length !== 1) throw new NotFoundException('Trial not found');
      const trial = this.normalizeIsrctn(records[0]);
      if (trial.id !== id)
        throw new ServiceUnavailableException(
          'ISRCTN returned a different trial identifier',
        );
      return trial;
    }
    if (!/^NCT\d{8}$/.test(id))
      throw new BadRequestException('Invalid trial registry identifier');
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
  private async searchIsrctn(
    input: TrialSearch,
    signal?: AbortSignal,
  ): Promise<TrialSearchResult> {
    if (input.pageToken)
      throw new BadRequestException(
        'ISRCTN search does not support page tokens',
      );
    const quote = (value: string) => `"${value.replace(/["\\]/g, ' ')}"`;
    const terms = [`condition:${quote(input.condition)}`];
    if (input.location)
      terms.push(`recruitmentCountry:${quote(input.location)}`);
    const query = new URLSearchParams({
      q: terms.join(' AND '),
      limit: String(Math.min(20, input.pageSize * 4)),
    });
    const records = await this.requestIsrctn(
      `/query/format/who?${query}`,
      signal,
    );
    return {
      trials: records
        .map((record) => this.normalizeIsrctn(record))
        .filter(
          (trial) =>
            trial.status === 'RECRUITING' ||
            trial.status === 'NOT_YET_RECRUITING',
        )
        .slice(0, input.pageSize),
      nextPageToken: null,
    };
  }
  normalizeIsrctn(input: unknown): TrialSnapshot {
    const text = z.string().trim().max(30000);
    const data = z
      .object({
        main: z.object({
          trial_id: z.string().regex(/^ISRCTN\d{8}$/),
          public_title: text.min(1),
          recruitment_status: text.min(1),
          hc_freetext: text.optional(),
        }),
        criteria: z.object({
          inclusion_criteria: text,
          exclusion_criteria: text,
          agemin: text.optional(),
          agemax: text.optional(),
          gender: text.optional(),
        }),
      })
      .safeParse(input);
    if (!data.success)
      throw new ServiceUnavailableException(
        'ISRCTN record is missing eligibility data',
      );
    const { main, criteria } = data.data;
    if (!criteria.inclusion_criteria && !criteria.exclusion_criteria)
      throw new ServiceUnavailableException(
        'ISRCTN record is missing eligibility data',
      );
    const eligibilityText = [
      criteria.agemin && `Minimum age: ${criteria.agemin}`,
      criteria.agemax && `Maximum age: ${criteria.agemax}`,
      criteria.gender && `Sex eligibility: ${criteria.gender}`,
      'Inclusion criteria:',
      criteria.inclusion_criteria,
      'Exclusion criteria:',
      criteria.exclusion_criteria,
    ]
      .filter(Boolean)
      .join('\n');
    const snapshot = {
      id: main.trial_id,
      title: main.public_title,
      conditions: main.hc_freetext ? [main.hc_freetext] : [],
      status: main.recruitment_status.toUpperCase().replace(/ /g, '_'),
      eligibilityText,
      criteria: TrialCriteriaHelpers.splitCriteria(eligibilityText),
      source: 'isrctn' as const,
      sourceUrl: `https://www.isrctn.com/${main.trial_id}`,
      retrievedAt: new Date().toISOString(),
      lastUpdated: null,
    };
    return { ...snapshot, digest: CanonicalJsonHelpers.digest(snapshot) };
  }
  private async requestIsrctn(
    path: string,
    signal?: AbortSignal,
  ): Promise<unknown[]> {
    try {
      const response = await fetch(`https://www.isrctn.com/api${path}`, {
        headers: { Accept: 'application/xml' },
        redirect: 'error',
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(20000)])
          : AbortSignal.timeout(20000),
      });
      if (response.status === 404)
        throw new NotFoundException('Trial not found');
      if (!response.ok)
        throw new ServiceUnavailableException('ISRCTN registry is unavailable');
      const xml = await response.text();
      if (
        xml.length > 2000000 ||
        /<!DOCTYPE|<!ENTITY/i.test(xml) ||
        XMLValidator.validate(xml) !== true
      )
        throw new ServiceUnavailableException(
          'ISRCTN returned an invalid response',
        );
      const parsed = new XMLParser({
        parseTagValue: false,
        isArray: (name: string) => name === 'trial',
      }).parse(xml);
      if (!Object.hasOwn(parsed, 'trials'))
        throw new ServiceUnavailableException(
          'ISRCTN returned an invalid response',
        );
      return parsed.trials?.trial ?? [];
    } catch (error) {
      if (
        signal?.aborted ||
        error instanceof NotFoundException ||
        error instanceof ServiceUnavailableException
      )
        throw error;
      throw new ServiceUnavailableException('ISRCTN registry request failed');
    }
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

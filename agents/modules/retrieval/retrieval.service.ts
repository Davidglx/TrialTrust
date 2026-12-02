import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { z } from 'zod';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import { CanonicalJsonHelpers } from '../../helpers/canonical-json.js';
import type { TrialSearchResult } from '../../types/trial.js';
const responseSchema = z
  .object({
    version: z.literal('1'),
    mode: z.enum(['bm25', 'semantic', 'hybrid', 'learned']),
    corpus_digest: z.string().regex(/^[a-f0-9]{64}$/),
    model_revisions: z.record(z.string(), z.string()),
    scope: z.literal('supplied_candidates'),
    requires_human_review: z.literal(true),
    ranking: z
      .array(
        z
          .object({
            id: z.string(),
            rank: z.number().int().positive(),
            score: z.number().finite(),
            bm25_score: z.number().finite(),
            semantic_score: z.number().finite().nullable(),
          })
          .strict(),
      )
      .max(20),
  })
  .strict();
@Injectable()
export class RetrievalService {
  constructor(@Inject(ENVIRONMENT) private readonly environment: Environment) {}
  async rank(
    query: string,
    result: TrialSearchResult,
    signal?: AbortSignal,
  ): Promise<TrialSearchResult> {
    signal?.throwIfAborted();
    if (!this.environment.ML_SERVICE_URL || !result.trials.length)
      return result;
    const documents = result.trials.map((trial) => ({
      id: trial.id,
      title: trial.title.slice(0, 500),
      text: [trial.conditions.join('; '), trial.eligibilityText]
        .join('\n')
        .slice(0, 12000),
    }));
    const digest = CanonicalJsonHelpers.digest(
      [...documents].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    );
    const timeout = AbortSignal.timeout(60000);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    try {
      const response = await fetch(
        `${this.environment.ML_SERVICE_URL}/v1/rank`,
        {
          method: 'POST',
          redirect: 'error',
          signal: requestSignal,
          headers: {
            'content-type': 'application/json',
            ...(this.environment.ML_SERVICE_TOKEN
              ? { authorization: `Bearer ${this.environment.ML_SERVICE_TOKEN}` }
              : {}),
          },
          body: JSON.stringify({
            query,
            documents,
            mode: this.environment.ML_RETRIEVAL_MODE,
            top_k: documents.length,
          }),
        },
      );
      if (!response.ok || !response.body) throw new Error('unavailable');
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          size += part.value.byteLength;
          if (size > 64000) throw new Error('oversized');
          chunks.push(part.value);
        }
      } finally {
        await reader.cancel();
      }
      const data = responseSchema.parse(
        JSON.parse(Buffer.concat(chunks).toString('utf8')),
      );
      const ids = new Set(documents.map((doc) => doc.id));
      const requestedMode = this.environment.ML_RETRIEVAL_MODE;
      const modeMatches =
        requestedMode === 'auto'
          ? data.mode === 'bm25' || data.mode === 'learned'
          : data.mode === requestedMode;
      if (
        !modeMatches ||
        data.corpus_digest !== digest ||
        data.ranking.length !== ids.size ||
        new Set(data.ranking.map((item) => item.id)).size !== ids.size ||
        data.ranking.some(
          (item, index) =>
            !ids.has(item.id) ||
            item.rank !== index + 1 ||
            (index > 0 && item.score > data.ranking[index - 1].score),
        )
      )
        throw new Error('mismatch');
      requestSignal.throwIfAborted();
      const byId = new Map(result.trials.map((trial) => [trial.id, trial]));
      return {
        ...result,
        trials: data.ranking.map((item) => byId.get(item.id)!),
        retrieval: {
          mode: data.mode,
          corpusDigest: digest,
          modelRevisions: data.model_revisions,
          scope: data.scope,
        },
      };
    } catch {
      signal?.throwIfAborted();
      throw new ServiceUnavailableException(
        'Trial relevance ranking is unavailable; try again later',
      );
    }
  }
}

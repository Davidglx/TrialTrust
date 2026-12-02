import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { readEnvironment } from '../config/environment.js';
import { CanonicalJsonHelpers } from '../helpers/canonical-json.js';
import { RetrievalService } from '../modules/retrieval/retrieval.service.js';
import { trialSearchSchema } from '../modules/trials/dto/search-trials.dto.js';
import { TrialsService } from '../modules/trials/trials.service.js';

const registry = z.enum(['clinicaltrials.gov', 'isrctn']);
const query = trialSearchSchema.pick({ condition: true }).extend({
  registry,
  pageSize: z.literal(5),
});
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const snapshot = z.object({
  id: z.string(),
  title: z.string(),
  conditions: z.array(z.string()),
  status: z.string(),
  eligibilityText: z.string(),
  criteria: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['inclusion', 'exclusion', 'unspecified']),
      text: z.string(),
    }),
  ),
  source: registry,
  sourceUrl: z.string().nullable(),
  retrievedAt: z.iso.datetime(),
  lastUpdated: z.string().nullable(),
  digest,
});
const captureSchema = z.object({
  capturedAt: z.iso.datetime(),
  searches: z
    .array(z.object({ query, trials: z.array(snapshot).max(5) }))
    .min(1),
});
const reviewsSchema = z.object({
  captureSha256: digest,
  searches: z
    .array(
      z.object({
        query,
        judgments: z.record(
          z.string(),
          z.object({
            grade: z.union([z.literal(0), z.literal(1), z.literal(2)]),
            reason: z.string().min(1),
          }),
        ),
      }),
    )
    .min(1),
});
const methods = ['registry', 'bm25', 'learned'] as const;

function ndcg(grades: number[]) {
  const gain = (ordered: number[]) =>
    ordered.reduce(
      (sum, grade, index) => sum + (2 ** grade - 1) / Math.log2(index + 2),
      0,
    );
  const ideal = gain(grades.toSorted((a, b) => b - a));
  return ideal ? gain(grades) / ideal : null;
}

async function capture(conditions: string[]) {
  const service = new TrialsService();
  const searches: z.infer<typeof captureSchema>['searches'] = [];
  const capturedAt = new Date().toISOString();
  for (const condition of conditions) {
    for (const source of registry.options) {
      const input = query.parse({ condition, registry: source, pageSize: 5 });
      const result = await service.search(input);
      searches.push({
        query: input,
        trials: snapshot.array().parse(result.trials),
      });
    }
  }
  return captureSchema.parse({ capturedAt, searches });
}

async function evaluate(capturePath: string, reviewsPath: string) {
  const bytes = await readFile(capturePath);
  const captured = captureSchema.parse(JSON.parse(bytes.toString('utf8')));
  const reviewed = reviewsSchema.parse(
    JSON.parse(await readFile(reviewsPath, 'utf8')),
  );
  const captureSha256 = createHash('sha256').update(bytes).digest('hex');
  if (
    captureSha256 !== reviewed.captureSha256 ||
    captured.searches.length !== reviewed.searches.length
  )
    throw new Error('Reviews must match the exact captured result file.');

  const createRanker = (mode: 'bm25' | 'learned') =>
    new RetrievalService(
      readEnvironment({
        ML_SERVICE_URL: process.env.ML_SERVICE_URL || 'http://127.0.0.1:3200',
        ML_SERVICE_TOKEN: process.env.ML_SERVICE_TOKEN,
        ML_RETRIEVAL_MODE: mode,
      }),
    );
  const bm25Ranker = createRanker('bm25');
  const learnedRanker = createRanker('learned');
  const scoresByMethod: Record<(typeof methods)[number], number[]> = {
    registry: [],
    bm25: [],
    learned: [],
  };
  const searches = [];
  for (const [index, search] of captured.searches.entries()) {
    const review = reviewed.searches[index];
    const ids = search.trials.map((trial) => trial.id);
    if (
      search.query.registry !== review.query.registry ||
      search.query.condition !== review.query.condition ||
      !ids.length ||
      new Set(ids).size !== ids.length ||
      Object.keys(review.judgments).length !== ids.length ||
      ids.some((id) => !Object.hasOwn(review.judgments, id)) ||
      search.trials.some(
        ({ digest, ...record }) =>
          record.source !== search.query.registry ||
          digest !== CanonicalJsonHelpers.digest(record),
      )
    ) {
      throw new Error(
        `Review does not cover the captured page for ${search.query.registry}: ${search.query.condition}.`,
      );
    }
    const result = { trials: search.trials, nextPageToken: null };
    const [bm25, learned] = await Promise.all([
      bm25Ranker.rank(search.query.condition, result),
      learnedRanker.rank(search.query.condition, result),
    ]);
    const ordering = {
      registry: ids,
      bm25: bm25.trials.map((trial) => trial.id),
      learned: learned.trials.map((trial) => trial.id),
    };
    const scores = Object.fromEntries(
      methods.map((method) => {
        const score = ndcg(
          ordering[method].map((id) => review.judgments[id].grade),
        );
        if (score !== null) scoresByMethod[method].push(score);
        return [method, score];
      }),
    );
    searches.push({
      query: search.query,
      corpusDigest: learned.retrieval?.corpusDigest,
      modelRevisions: learned.retrieval?.modelRevisions,
      candidates: search.trials.map(({ id, sourceUrl, digest }) => ({
        id,
        sourceUrl,
        digest,
      })),
      judgments: review.judgments,
      ordering,
      ndcgAt5: scores,
    });
  }
  const meanNdcgAt5 = Object.fromEntries(
    methods.map((method) => {
      const values = scoresByMethod[method];
      return [
        method,
        values.length
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : null,
      ];
    }),
  );
  return {
    capturedAt: captured.capturedAt,
    captureSha256,
    metric: 'nDCG@5',
    meanNdcgAt5,
    searches,
  };
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (
    command === 'capture' &&
    args.length &&
    new Set(args.map((arg) => arg.trim().toLowerCase())).size === args.length
  ) {
    console.log(JSON.stringify(await capture(args), null, 2));
  } else if (command === 'evaluate' && args.length === 2) {
    console.log(JSON.stringify(await evaluate(args[0], args[1]), null, 2));
  } else {
    throw new Error(
      'Use capture <distinct conditions...> or evaluate <capture.json> <reviews.json>.',
    );
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Registry benchmark failed.',
  );
  process.exitCode = 1;
});

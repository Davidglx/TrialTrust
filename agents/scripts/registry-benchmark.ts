import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { readEnvironment } from '../config/environment.js';
import { CanonicalJsonHelpers } from '../helpers/canonical-json.js';
import { RetrievalService } from '../modules/retrieval/retrieval.service.js';
import { trialSearchSchema } from '../modules/trials/dto/search-trials.dto.js';
import { TrialsService } from '../modules/trials/trials.service.js';
import { renderRegistryReview } from './registry-review.js';
import type { TrialSnapshot, TrialSearchResult } from '../types/trial.js';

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
            reason: z.string().trim().min(1),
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

async function loadCapture(path: string) {
  const bytes = await readFile(path);
  const captured = captureSchema.parse(JSON.parse(bytes.toString('utf8')));
  for (const { query, trials } of captured.searches) {
    if (
      new Set(trials.map((trial) => trial.id)).size !== trials.length ||
      trials.some(
        ({ digest, ...record }) =>
          record.source !== query.registry ||
          digest !== CanonicalJsonHelpers.digest(record),
      )
    ) {
      throw new Error(
        `Invalid captured page for ${query.registry}: ${query.condition}.`,
      );
    }
  }
  return {
    captured,
    captureSha256: createHash('sha256').update(bytes).digest('hex'),
  };
}

type Method = (typeof methods)[number];
type Scores = Record<Method, number | null>;
type EvaluatedPage = {
  query: z.infer<typeof query>;
  corpusDigest?: string;
  modelRevisions?: Record<string, string>;
  candidates: Pick<TrialSnapshot, 'id' | 'sourceUrl' | 'digest'>[];
  judgments: z.infer<typeof reviewsSchema>['searches'][number]['judgments'];
  ordering: Record<Method, string[]>;
  ndcgAt5: Scores;
};

function summarize(rows: EvaluatedPage[]) {
  return {
    capturedPages: rows.length,
    emptyPages: rows.filter((row) => row.candidates.length === 0).length,
    noRelevantPages: rows.filter(
      (row) => row.candidates.length > 0 && row.ndcgAt5.registry === null,
    ).length,
    scoredPages: rows.filter((row) => row.ndcgAt5.registry !== null).length,
    meanNdcgAt5: {
      registry: mean('registry'),
      bm25: mean('bm25'),
      learned: mean('learned'),
    },
  };

  function mean(method: Method) {
    const scores = rows
      .map((row) => row.ndcgAt5[method])
      .filter((score) => score !== null);
    return scores.length
      ? scores.reduce((sum, score) => sum + score, 0) / scores.length
      : null;
  }
}

async function evaluate(capturePath: string, reviewsPath: string) {
  const { captured, captureSha256 } = await loadCapture(capturePath);
  const reviewed = reviewsSchema.parse(
    JSON.parse(await readFile(reviewsPath, 'utf8')),
  );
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
  const searches: EvaluatedPage[] = [];
  for (const [index, search] of captured.searches.entries()) {
    const review = reviewed.searches[index];
    const ids = search.trials.map((trial) => trial.id);
    if (
      search.query.registry !== review.query.registry ||
      search.query.condition !== review.query.condition ||
      Object.keys(review.judgments).length !== ids.length ||
      ids.some((id) => !Object.hasOwn(review.judgments, id))
    ) {
      throw new Error(
        `Review does not cover the captured page for ${search.query.registry}: ${search.query.condition}.`,
      );
    }
    const result: TrialSearchResult = {
      trials: search.trials,
      nextPageToken: null,
    };
    const [bm25, learned] = ids.length
      ? await Promise.all([
          bm25Ranker.rank(search.query.condition, result),
          learnedRanker.rank(search.query.condition, result),
        ])
      : [result, result];
    const ordering = {
      registry: ids,
      bm25: bm25.trials.map((trial) => trial.id),
      learned: learned.trials.map((trial) => trial.id),
    };
    const scores = {
      registry: score('registry'),
      bm25: score('bm25'),
      learned: score('learned'),
    };
    function score(method: Method) {
      return ndcg(ordering[method].map((id) => review.judgments[id].grade));
    }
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
  return {
    capturedAt: captured.capturedAt,
    captureSha256,
    metric: 'nDCG@5',
    ...summarize(searches),
    byRegistry: Object.fromEntries(
      registry.options.map((source) => [
        source,
        summarize(
          searches.filter((search) => search.query.registry === source),
        ),
      ]),
    ),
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
  } else if (command === 'review' && args.length === 1) {
    const { captured, captureSha256 } = await loadCapture(args[0]);
    console.log(renderRegistryReview(captured, captureSha256));
  } else if (command === 'evaluate' && args.length === 2) {
    console.log(JSON.stringify(await evaluate(args[0], args[1]), null, 2));
  } else {
    throw new Error(
      'Use capture <distinct conditions...>, review <capture.json>, or evaluate <capture.json> <reviews.json>.',
    );
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Registry benchmark failed.',
  );
  process.exitCode = 1;
});

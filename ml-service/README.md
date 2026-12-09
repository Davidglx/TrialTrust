# TrialTrust ML

Local trial relevance ranking with a BM25 baseline, frozen MedCPT query/article encoders, reciprocal-rank fusion, and a small trained linear reranker. The FastAPI service ranks supplied candidates. It does not discover studies outside that candidate pool, infer criterion satisfaction, or decide eligibility. Existing Claude screening and evidence checks remain separate.

[TrialTrust overview](../README.md) · [Backend integration](../agents/README.md#local-ml-candidate-ranking)

![Ranking sketch. Public registry candidates are reordered by keyword or learned ranking and returned as ordered studies.](../docs/assets/ranking-sketch.svg)

## Docker Compose

From the repository root, start the frontend, agents backend, and ML service with one command.

```sh
docker compose up --build -d
```

On a fresh checkout, trial search uses BM25 keyword ranking. For learned ranking, run the pinned model download command below and then run `docker compose restart ml`. Compose mounts the local model files and the checked-in ranker read-only. The agents backend uses the algorithm reported by the ML service for each result page. The ML endpoint is also available on host loopback port 3200. Set `ML_PORT` if you need a different host port.

Use the shell or project-root `.env` to override `ML_RETRIEVAL_MODE` or `ML_SERVICE_URL` for Compose. The default mode is `auto`. An explicitly empty URL restores registry ordering. If you set `ML_SERVICE_TOKEN` for the ML service in the shell or project-root `.env`, set the same value in `agents/.env`.

## Run locally

Use Python 3.12 and [uv](https://docs.astral.sh/uv/). Dependencies are resolved in `uv.lock`; Linux uses CPU-only PyTorch wheels. Neural dependencies are optional so the baseline and ordinary tests run without model downloads.

```sh
cd ml-service
uv sync --locked --extra dense
uv run --locked --extra dense python -m trialtrust_ml.download_models
ML_ENABLE_DENSE=1 ML_MODEL_DIRECTORY=.cache/models \
  ML_RANKER_PATH=benchmarks/sigir-results-ranker.json HF_HUB_OFFLINE=1 \
  uv run --locked --extra dense uvicorn trialtrust_ml.api:app \
  --host 127.0.0.1 --port 3200 --no-access-log --limit-concurrency 4
```

The download command fetches the official NCBI query and article checkpoints at the revisions recorded in `trialtrust_ml/retrieval.py`, using safetensors. Inference loads only local files, never downloads weights, never executes remote model code, and keeps no cross-request patient-text or query cache. The optional trained artifact is plain JSON, not pickle. Run the service with access logging disabled as above.

For a baseline-only server, use `uv sync --locked` and omit `ML_ENABLE_DENSE` and `ML_RANKER_PATH`. Request `mode: "bm25"`. Requests for unloaded semantic or learned modes return 503; there is no silent fallback.

For a host-run NestJS backend, set `ML_SERVICE_URL=http://127.0.0.1:3200` and `ML_RETRIEVAL_MODE=auto` in `agents/.env`. Use the same `ML_SERVICE_TOKEN` in both services if you configure one. Both ClinicalTrials.gov and ISRCTN searches use the adapter when enabled, including coordinator discovery. The request contains the search condition and public candidate trial text.

The adapter validates mode, candidate digest, exact identifier coverage, ordered ranks, and finite scores. It preserves original signed snapshot contents and registry page tokens. Each page is ranked independently; pagination is not a globally ranked collection. The workspace shows “Relevance-ranked” only when the returned results carry ranking metadata. It preserves the backend order and clears the indicator when switching registries or resetting the search. Ranking failures are explicit, and screening cancellation aborts the adapter request. Local backend restarts invalidate wallet sessions, so reconnect afterward.

## HTTP contract

`GET /health` returns `semantic_ready` and `learned_ready`. The `auto` request mode uses learned ranking when it is ready and BM25 otherwise. The response reports the mode that ran.

```sh
curl http://127.0.0.1:3200/v1/rank \
  -H 'content-type: application/json' \
  --data '{"query":"asthma","mode":"auto","top_k":2,"documents":[{"id":"demo-asthma","title":"Asthma treatment study","text":"Adults receiving inhaled corticosteroids"},{"id":"demo-diabetes","title":"Diabetes treatment study","text":"Adults with elevated HbA1c"}]}'
```

Add a Bearer authorization header when a service token is configured. Response fields include `ranking`, `corpus_digest`, `model_revisions`, `scope: "supplied_candidates"`, and `requires_human_review: true`. Explicit modes are `bm25`, `semantic`, `hybrid`, and `learned`. Scores are relevance ordering values, not probabilities of eligibility.

The request limit is 1 MB, 100 unique documents, 300,000 document characters total, and 2,000 query characters. The NestJS adapter uses at most 20 registry results, 500 title characters and 12,000 text characters per candidate. The original trial snapshot remains complete. MedCPT uses the authors' CLS embeddings and dot product, with query truncation at 64 tokens and document title/text pairs at 512 tokens. Full historical benchmark text and these bounded live registry projections are different input settings.

## Reproduce evaluation

The importer uses a fixed [TrialGPT](https://github.com/ncbi-nlp/TrialGPT) commit and records SHA-256 hashes for the public SIGIR corpus, queries, judgments, and upstream license. Downloads and corpus vectors stay in ignored `benchmark-data/`; only metrics, provenance, case identifiers, and the small fitted artifact are checked in.

```sh
cd ml-service
uv run --locked --extra dense python -m trialtrust_ml.benchmark --download \
  --models .cache/models --output benchmarks/sigir-results.json
uv run --locked python -m trialtrust_ml.benchmark \
  --output benchmarks/sigir-bm25.json
```

The fixed split contains 40 development cases and 18 held-out cases. It removes exact duplicated query text before splitting, never fits on held-out cases, and uses fixed hyperparameters with no test-set tuning. The linear ranker learns from normalized BM25 scores, normalized dense scores, and query-term overlap. It uses judgments of grade >=1 as its positive training label. Ranking judgments are not criterion-level labels.

The benchmark ranks each case's available, fully judged pool. Unjudged pairs are excluded, never treated as negative examples. Six judgments reference records absent from the distributed corpus; their omission is recorded. The corpus contains 3,621 records and 111 trial IDs occur across development and held-out pools. Results therefore measure held-out cases, not unseen trials or global-registry retrieval. Near-duplicate leakage and pretrained-model contamination have not been measured.

Held-out results from `benchmarks/sigir-results.json`:

| Method | nDCG@10 | Recall@20, grade >=1 | Recall@20, grade 2 |
| --- | ---: | ---: | ---: |
| BM25 | 0.1684 | 0.3520 | 0.2576 |
| MedCPT | 0.1773 | 0.4254 | 0.2534 |
| Reciprocal-rank fusion | 0.1781 | 0.3856 | 0.1888 |
| Trained reranker | 0.2886 | 0.4465 | 0.3280 |

The paired reranker-minus-BM25 nDCG@10 difference is 0.1203, with a fixed-seed 2,000-resample percentile bootstrap interval of [0.0233, 0.2162]. The small sample limits generalization. Semantic-only and fusion improvements have intervals spanning zero; fusion also reduces grade-2 recall. No superiority claim is made for them. The learned mode was strongest on development nDCG@10 and is available for prototype review ordering; these findings do not establish deployment or clinical performance.

The JSON includes per-case held-out metrics, both recall thresholds, sample counts, bootstrap intervals, source/model revisions, dependency-lock hash, package versions, and cache status. Query timings use precomputed public corpus embeddings and exclude initial corpus encoding; they are not live HTTP latency measurements. CPU model encoding can take several minutes.

Attribution: Qiao Jin et al., *Matching Patients to Clinical Trials with Large Language Models*; Bevan Koopman and Guido Zuccon, *A Test Collection for Matching Patients to Clinical Trials* ([original collection](https://data.csiro.au/collection/csiro:17152)); [MedCPT model documentation](https://huggingface.co/ncbi/MedCPT-Query-Encoder). The importer retains the TrialGPT public-domain notice; follow the original datasets' terms for further use. This implementation is not an execution of the full TrialGPT matching pipeline.

## Live registry pilot

On 2 December 2026, the backend’s registry search returned the first five recruiting or not-yet-recruiting candidates for asthma, type 2 diabetes, and knee osteoarthritis from ClinicalTrials.gov and ISRCTN. Each of the 30 candidates was assigned a topical relevance grade before reranking. Grade 2 means the condition defined the study aim or population. Grade 1 means it was one of several cohorts or qualifying conditions. Grade 0 means the condition was incidental to the study.

| Registry | Pages | Registry order | BM25 | Learned |
| --- | ---: | ---: | ---: | ---: |
| ClinicalTrials.gov | 3 | 0.938 | 1.000 | 0.790 |
| ISRCTN | 3 | 0.980 | 0.987 | 0.970 |
| Overall | 6 | 0.959 | 0.994 | 0.880 |

Scores are mean nDCG@5 on the same five candidates per page. Higher values place directly relevant candidates nearer the top. This exploratory pilot, graded by one AI reviewer, used three broad queries and mostly relevant results. It measures ordering within the pages found by the registries. See [the results and judgments](benchmarks/live-registry-ranking.json).

From the repository root, build the backend and capture the first page of each search from both registries. Keep the capture in the ignored benchmark data directory.

```sh
npm run build --prefix agents
mkdir -p ml-service/benchmark-data
node agents/dist/scripts/registry-benchmark.js capture \
  asthma 'type 2 diabetes' 'knee osteoarthritis' \
  > ml-service/benchmark-data/live-registry-capture.json
```

For a broader comparison, use the same condition strings for both registries. This set spans several specialties and includes search qualifiers such as study population and disease stage.

```sh
node agents/dist/scripts/registry-benchmark.js capture \
  'chronic obstructive pulmonary disease' 'chronic kidney disease' 'heart failure' \
  'obstructive sleep apnea' 'Parkinson disease' 'post-traumatic stress disorder' \
  'ulcerative colitis' 'endometriosis' 'sickle cell disease' \
  'metastatic colorectal cancer' 'early-stage breast cancer' 'severe eosinophilic asthma' \
  > ml-service/benchmark-data/live-registry-capture.json
```

Generate an offline review form tied to that exact capture. The form shuffles candidates within each registry page and withholds all ranking positions. Each reviewer opens a copy in a browser, grades every candidate against the query and any qualifiers, and downloads a JSON review.

```sh
node agents/dist/scripts/registry-benchmark.js review \
  ml-service/benchmark-data/live-registry-capture.json \
  > ml-service/benchmark-data/live-registry-review.html
```

Have two people grade independently before comparing their judgments. Keep the original reviews and record one agreed grade and a brief rationale for each disagreement. Save the agreed file as `live-registry-reviews.json`. Each review contains the capture hash and a judgment keyed by trial ID for each search. Reuse the same capture throughout a review round because live records and ordering can change.

With the learned ranker running, compare both methods against the original order through the workspace's ranking adapter. The runner uses `ML_SERVICE_URL` and `ML_SERVICE_TOKEN` from the shell when set. It checks the capture hash and exact candidate coverage. Read the overall and per-registry means alongside page counts. Empty pages and pages graded zero throughout are counted separately from scored pages and contribute no nDCG. This measures the ordering of each captured result page.

```sh
node agents/dist/scripts/registry-benchmark.js evaluate \
  ml-service/benchmark-data/live-registry-capture.json \
  ml-service/benchmark-data/live-registry-reviews.json
```

## Verification

```sh
cd ml-service
uv run --locked ruff check trialtrust_ml tests
uv run --locked ruff format --check trialtrust_ml tests
uv run --locked pytest -m 'not dense' -q
# build the adapter first, then exercise real MedCPT + HTTP + NestJS
npm run build --prefix ../agents
TRIALTRUST_TEST_MODELS=.cache/models HF_HUB_OFFLINE=1 \
  uv run --locked --extra dense pytest -m dense -q
```

Ordinary CI tests use no external model API or patient records. The optional manually dispatched dense CI job downloads pinned weights and runs the actual HTTP integration. Model loading failures prevent startup; missing requested modes return 503. Numerical/temporal criterion validation and clinically reviewed inference evaluation remain separate work.

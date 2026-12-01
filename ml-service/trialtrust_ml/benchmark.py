import argparse
import csv
import hashlib
import io
import json
import math
import platform
import time
import urllib.request
from importlib.metadata import version
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression

from .retrieval import (
    BM25,
    FEATURE_NAMES,
    MODEL_REVISIONS,
    MedCPT,
    corpus_digest,
    features,
    ordered_indices,
    reciprocal_rank_fusion,
)
from .schemas import Document

DATA_REVISION = "1b3242cd50c153a9c324661d4a0bd94fc68a4226"
DATA_BASE = f"https://raw.githubusercontent.com/ncbi-nlp/TrialGPT/{DATA_REVISION}/"
DATA_FILES = [
    "dataset/sigir/queries.jsonl",
    "dataset/sigir/corpus.jsonl",
    "dataset/sigir/qrels/test.tsv",
    "LICENSE",
]


def digest_bytes(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest()


def download(directory: Path):
    directory.mkdir(parents=True, exist_ok=True)
    manifest = {"revision": DATA_REVISION, "files": {}}
    for remote in DATA_FILES:
        filename = directory / Path(remote).name
        with urllib.request.urlopen(DATA_BASE + remote, timeout=60) as response:
            data = response.read(25000000)
            if response.read(1):
                raise ValueError("benchmark source exceeds the download limit")
        filename.write_bytes(data)
        manifest["files"][filename.name] = digest_bytes(data)
    (directory / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")


def load_dataset(directory: Path):
    manifest = json.loads((directory / "manifest.json").read_text())
    if manifest["revision"] != DATA_REVISION:
        raise ValueError("benchmark source revision differs")
    for remote in DATA_FILES:
        name = Path(remote).name
        if digest_bytes((directory / name).read_bytes()) != manifest["files"][name]:
            raise ValueError("benchmark file digest differs")
    queries = {}
    seen = set()
    duplicate_queries = 0
    for line in (directory / "queries.jsonl").read_text().splitlines():
        row = json.loads(line)
        normalized = " ".join(row["text"].casefold().split())
        if normalized in seen:
            duplicate_queries += 1
            continue
        seen.add(normalized)
        queries[row["_id"]] = row["text"]
    documents = {}
    for line in (directory / "corpus.jsonl").read_text().splitlines():
        row = json.loads(line)
        # benchmark documents retain full text; serving requests have separate input bounds
        doc = Document.model_construct(id=row["_id"], title=row["title"], text=row["text"])
        if doc.id in documents:
            raise ValueError("duplicate corpus identifier")
        documents[doc.id] = doc
    qrels = {}
    missing_judgments = 0
    for row in csv.DictReader(
        io.StringIO((directory / "test.tsv").read_text()), delimiter="\t"
    ):
        grade = int(row["score"])
        if grade not in (0, 1, 2):
            raise ValueError("unrecognized judgment grade")
        key = (row["query-id"], row["corpus-id"])
        if key[1] not in documents:
            missing_judgments += 1
            continue
        if key[1] in qrels.setdefault(key[0], {}):
            raise ValueError("duplicate judgment")
        qrels[key[0]][key[1]] = grade
    return queries, documents, qrels, manifest, duplicate_queries, missing_judgments


def split_queries(ids: list[str]) -> tuple[list[str], list[str]]:
    ordered = sorted(ids, key=lambda value: digest_bytes(("trialtrust-v1:" + value).encode()))
    boundary = max(1, int(len(ordered) * 0.7))
    return ordered[:boundary], ordered[boundary:]


def metrics(ranking: list[str], judgments: dict[str, int]) -> dict[str, float | None]:
    if len(set(ranking)) != len(ranking) or set(ranking) != set(judgments):
        raise ValueError("ranking must cover exactly the judged pool")

    def recall(threshold):
        relevant = {key for key, value in judgments.items() if value >= threshold}
        return len(relevant & set(ranking[:20])) / len(relevant) if relevant else None

    def dcg(grades):
        return sum((2**grade - 1) / math.log2(index + 2) for index, grade in enumerate(grades))

    ideal = dcg(sorted(judgments.values(), reverse=True)[:10])
    return {
        "recall_at_20_grade_ge_1": recall(1),
        "recall_at_20_grade_2": recall(2),
        "ndcg_at_10": dcg([judgments[key] for key in ranking[:10]]) / ideal if ideal else None,
    }


def bootstrap_interval(values: list[float]) -> list[float] | None:
    if not values:
        return None
    sample = np.asarray(values)
    draws = np.random.default_rng(42).choice(sample, (2000, len(sample)), replace=True)
    return np.quantile(draws.mean(axis=1), [0.025, 0.975]).tolist()


def aggregate(rows: list[dict]) -> dict:
    result = {}
    for key in rows[0] if rows else []:
        values = [row[key] for row in rows if row[key] is not None]
        result[key] = {
            "mean": sum(values) / len(values) if values else None,
            "queries": len(values),
            "bootstrap_95_ci": bootstrap_interval(values),
        }
    return result


def run(directory: Path, output: Path, model_directory: Path | None):
    queries, corpus, qrels, manifest, duplicate_queries, missing_judgments = load_dataset(
        directory
    )
    eligible_ids = sorted(key for key in queries if qrels.get(key))
    train_ids, test_ids = split_queries(eligible_ids)
    if len(test_ids) < 2:
        raise ValueError("benchmark needs at least two held-out patients")
    all_documents = [corpus[key] for key in sorted(corpus)]
    corpus_hash = corpus_digest(all_documents)
    dense = MedCPT(model_directory) if model_directory else None
    vectors = None
    embedding_seconds = 0.0
    embedding_cache_hit = False
    if dense:
        cache_key = digest_bytes(
            (corpus_hash + json.dumps(MODEL_REVISIONS, sort_keys=True)).encode()
        )
        cache_path = directory / (cache_key + ".npz")
        start = time.perf_counter()
        if cache_path.exists():
            embedding_cache_hit = True
            with np.load(cache_path, allow_pickle=False) as cache:
                vectors = cache["vectors"]
            if vectors.shape != (len(all_documents), 768) or not np.isfinite(vectors).all():
                raise ValueError("invalid cached public corpus embeddings")
        else:
            vectors = dense.embed_documents(all_documents)
            np.savez_compressed(cache_path, vectors=vectors)
        embedding_seconds = time.perf_counter() - start
    indices = {doc.id: index for index, doc in enumerate(all_documents)}
    per_query = {}
    features_by_query = {}
    durations = []
    modes = ["bm25", "semantic", "hybrid", "learned"] if dense else ["bm25"]
    for query_id in eligible_ids:
        start = time.perf_counter()
        judgments = qrels[query_id]
        docs = [corpus[key] for key in sorted(judgments)]
        lexical = BM25(docs).score(queries[query_id])
        scores = {"bm25": lexical}
        if dense:
            semantic = (
                vectors[[indices[doc.id] for doc in docs]]
                @ dense.embed_query(queries[query_id])
            ).tolist()
            scores["semantic"] = semantic
            scores["hybrid"] = reciprocal_rank_fusion(lexical, semantic, docs)
            features_by_query[query_id] = features(queries[query_id], docs, lexical, semantic)
        per_query[query_id] = {"documents": docs, "scores": scores}
        durations.append(time.perf_counter() - start)
    artifact = None
    if dense:
        x, y = [], []
        for query_id in train_ids:
            docs = per_query[query_id]["documents"]
            x.extend(features_by_query[query_id])
            y.extend(int(qrels[query_id][doc.id] >= 1) for doc in docs)
        if len(set(y)) != 2:
            raise ValueError("development judgments need both relevance classes")
        model = LogisticRegression(
            C=1.0, class_weight="balanced", random_state=42, max_iter=1000
        )
        model.fit(np.asarray(x), y)
        artifact = {
            "version": "1",
            "features": FEATURE_NAMES,
            "model_revisions": MODEL_REVISIONS,
            "coefficients": model.coef_[0].tolist(),
            "intercept": float(model.intercept_[0]),
            "training_query_ids": train_ids,
            "dataset_revision": DATA_REVISION,
            "source_manifest": manifest,
            "corpus_digest": corpus_hash,
            "positive_grade_threshold": 1,
        }
        for query_id in eligible_ids:
            per_query[query_id]["scores"]["learned"] = model.decision_function(
                features_by_query[query_id]
            ).tolist()
    results = {}
    case_metrics = {}
    for split, ids in (("development", train_ids), ("held_out_patients", test_ids)):
        results[split] = {}
        for mode in modes:
            rows = []
            for query_id in ids:
                data = per_query[query_id]
                ranking = [
                    data["documents"][index].id
                    for index in ordered_indices(data["scores"][mode], data["documents"])
                ]
                scores = metrics(ranking, qrels[query_id])
                rows.append(scores)
                if split == "held_out_patients":
                    case_metrics.setdefault(query_id, {})[mode] = scores
            results[split][mode] = aggregate(rows)
    training_trials = {trial_id for key in train_ids for trial_id in qrels[key]}
    test_trials = {trial_id for key in test_ids for trial_id in qrels[key]}
    result = {
        "version": "1",
        "dataset": "TrialGPT SIGIR snapshot",
        "dataset_revision": DATA_REVISION,
        "source_manifest": manifest,
        "corpus_digest": corpus_hash,
        "corpus_documents": len(corpus),
        "evaluated_queries": len(eligible_ids),
        "skipped_unjudged_queries": len(queries) - len(eligible_ids),
        "duplicate_query_texts_removed": duplicate_queries,
        "judgments_omitted_missing_corpus_records": missing_judgments,
        "development_query_ids": train_ids,
        "held_out_query_ids": test_ids,
        "shared_trial_ids_between_splits": len(training_trials & test_trials),
        "model_revisions": MODEL_REVISIONS if dense else {},
        "metrics": results,
        "held_out_case_metrics": case_metrics,
        "paired_ndcg_delta_vs_bm25": {
            mode: aggregate(
                [
                    {"delta": case[mode]["ndcg_at_10"] - case["bm25"]["ndcg_at_10"]}
                    for case in case_metrics.values()
                    if case[mode]["ndcg_at_10"] is not None
                    and case["bm25"]["ndcg_at_10"] is not None
                ]
            )["delta"]
            for mode in modes
            if mode != "bm25"
        },
        "dependency_lock_sha256": digest_bytes(Path("uv.lock").read_bytes()),
        "python_version": platform.python_version(),
        "package_versions": {
            package: version(package)
            for package in ["numpy", "scikit-learn"]
            + (["torch", "transformers"] if dense else [])
        },
        "embedding_cache_hit": embedding_cache_hit,
        "embedding_seconds": embedding_seconds,
        "query_seconds_p50": float(np.median(durations)),
        "query_seconds_p95": float(np.percentile(durations, 95)),
        "scope": "each patient's fully judged candidate pool; not global-registry recall",
        "limitations": [
            "unjudged pairs are excluded, never labelled negative",
            "case IDs and exact query texts are disjoint; near duplicates and pretrained contamination are unmeasured; trials overlap",
            "graded nDCG uses original 0/1/2 judgments; recall reports both >=1 and ==2",
            "frozen MedCPT encoders truncate query to 64 and document pair to 512 tokens",
            "learned coefficients fit only development patients; no test-set tuning or calibration",
            "relevance ranking is not criterion inference or clinical validation",
        ],
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    if artifact:
        output.with_name(output.stem + "-ranker.json").write_text(
            json.dumps(artifact, indent=2) + "\n"
        )
    print(
        json.dumps(
            {
                "output": str(output),
                "queries": len(eligible_ids),
                "metrics": results["held_out_patients"],
            },
            indent=2,
        )
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=Path("benchmark-data/sigir"))
    parser.add_argument("--download", action="store_true")
    parser.add_argument("--models", type=Path)
    parser.add_argument("--output", type=Path, default=Path("benchmarks/sigir-results.json"))
    args = parser.parse_args()
    if args.download:
        download(args.data)
    run(args.data, args.output, args.models)


if __name__ == "__main__":
    main()

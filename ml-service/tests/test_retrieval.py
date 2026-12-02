import json
import math

import numpy as np
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from trialtrust_ml.api import create_app
from trialtrust_ml.benchmark import aggregate, metrics, split_queries
from trialtrust_ml.retrieval import (
    BM25,
    FEATURE_NAMES,
    MODEL_REVISIONS,
    LinearRanker,
    Retriever,
    corpus_digest,
    features,
    reciprocal_rank_fusion,
)
from trialtrust_ml.schemas import Document, RankRequest


@pytest.fixture
def docs():
    return [
        Document(
            id="asthma",
            title="Asthma study",
            text="Adults with asthma receiving inhaled corticosteroids",
        ),
        Document(
            id="diabetes",
            title="Diabetes study",
            text="Adults with type 2 diabetes and HbA1c results",
        ),
        Document(id="empty", title=" ", text=""),
    ]


class Dense:
    def score(self, query, documents):
        return [1.0 if doc.id == "asthma" else 0.0 for doc in documents]


def test_bm25_matches_hand_calculation_and_missing_terms():
    docs = [
        Document(id="a", title="lung", text="lung"),
        Document(id="b", title="heart", text=""),
    ]
    # n=2, df=1, tf=2, document length=2, mean=1.5
    expected = math.log(2) * 2 * 2.5 / (2 + 1.5 * (0.25 + 0.75 * 2 / 1.5))
    assert BM25(docs).score("lung")[0] == pytest.approx(expected)
    assert BM25(docs).score("unseen") == [0, 0]
    assert BM25([]).score("lung") == []


def test_ranking_ties_permutations_digest_and_score_finiteness(docs):
    engine = Retriever(Dense())
    for mode in ("bm25", "semantic", "hybrid"):
        result = engine.rank("asthma", docs, mode, 2)
        assert result.ranking[0].id == "asthma"
        assert len(result.ranking) == 2
        assert all(math.isfinite(item.score) for item in result.ranking)
        assert corpus_digest(docs) == corpus_digest(list(reversed(docs)))
    assert [item.id for item in engine.rank("unseen", docs, "bm25").ranking] == sorted(
        doc.id for doc in docs
    )
    changed = [docs[0].model_copy(update={"text": "changed"}), *docs[1:]]
    assert corpus_digest(changed) != corpus_digest(docs)
    lexical, semantic = [1.0, 0.0], [0.0, 1.0]
    assert reciprocal_rank_fusion(lexical, semantic, docs[:2]) == [1 / 61 + 1 / 62] * 2
    assert np.isfinite(features("", docs, [0, 0, 0], [1, 1, 1])).all()


def test_modes_fail_explicitly_without_weights_or_ranker(docs):
    with pytest.raises(RuntimeError, match="not ready"):
        Retriever().rank("asthma", docs, "semantic")
    with pytest.raises(RuntimeError, match="ranker"):
        Retriever(Dense()).rank("asthma", docs, "learned")

    class Invalid:
        def score(self, query, documents):
            return [float("nan")] * len(documents)

    with pytest.raises(RuntimeError, match="invalid"):
        Retriever(Invalid()).rank("asthma", docs, "hybrid")


def test_linear_artifact_is_safe_and_reproducible(tmp_path, docs):
    path = tmp_path / "ranker.json"
    artifact = {
        "version": "1",
        "features": FEATURE_NAMES,
        "model_revisions": MODEL_REVISIONS,
        "coefficients": [0, 1, 0],
        "intercept": 0,
    }
    path.write_text(json.dumps(artifact))
    model = LinearRanker(path)
    assert model.score(np.array([[0, 2, 0]])) == [2]
    assert Retriever(Dense(), model).rank("asthma", docs, "learned").ranking[0].id == "asthma"
    artifact["coefficients"] = [float("inf"), 0, 0]
    path.write_text(json.dumps(artifact))
    with pytest.raises(ValueError):
        LinearRanker(path)
    artifact["features"] = ["wrong"]
    path.write_text(json.dumps(artifact))
    with pytest.raises(ValueError):
        LinearRanker(path)


def test_schema_rejects_duplicate_ids_whitespace_and_oversized_input(docs):
    for payload in [
        {"query": " ", "documents": [docs[0].model_dump()]},
        {"query": "a", "documents": [docs[0].model_dump()] * 2},
        {"query": "a", "documents": [], "mode": "invented"},
        {"query": "a", "documents": [docs[0].model_dump()], "top_k": True},
        {"query": "a", "documents": [docs[0].model_dump()], "extra": "no"},
        {
            "query": "a",
            "documents": [{"id": str(i), "title": "a", "text": "x" * 30000} for i in range(11)],
        },
    ]:
        with pytest.raises(ValidationError):
            RankRequest.model_validate(payload)


def test_http_auth_bounds_mode_readiness_and_response(docs):
    with TestClient(create_app(Retriever(), token="test-service-token")) as client:
        assert client.get("/health").json()["semantic_ready"] is False
        payload = {
            "query": "asthma",
            "documents": [doc.model_dump() for doc in docs],
            "mode": "bm25",
        }
        assert client.post("/v1/rank", json=payload).status_code == 401
        headers = {"Authorization": "Bearer test-service-token"}
        result = client.post("/v1/rank", json=payload, headers=headers)
        assert result.status_code == 200
        assert result.json()["ranking"][0]["id"] == "asthma"
        assert result.json()["scope"] == "supplied_candidates"
        assert result.json()["requires_human_review"] is True
        payload["mode"] = "hybrid"
        assert client.post("/v1/rank", json=payload, headers=headers).status_code == 503
        assert (
            client.post("/v1/rank", content="x" * 1000001, headers=headers).status_code == 413
        )
        payload["query"] = " "
        assert client.post("/v1/rank", json=payload, headers=headers).status_code == 422


def test_automatic_ranking_starts_without_model_files(monkeypatch, tmp_path, docs):
    monkeypatch.setenv("ML_ENABLE_DENSE", "auto")
    monkeypatch.setenv("ML_MODEL_DIRECTORY", str(tmp_path))
    monkeypatch.delenv("ML_RANKER_PATH", raising=False)
    monkeypatch.delenv("ML_SERVICE_TOKEN", raising=False)
    with TestClient(create_app()) as client:
        assert client.get("/health").json()["learned_ready"] is False
        result = client.post(
            "/v1/rank",
            json={
                "query": "asthma",
                "documents": [doc.model_dump() for doc in docs],
                "mode": "auto",
            },
        )
        assert result.status_code == 200
        assert result.json()["mode"] == "bm25"
        assert result.json()["ranking"][0]["id"] == "asthma"


def test_evaluation_known_metrics_missing_judgments_and_patient_splits():
    judgments = {"a": 2, "b": 1, "c": 0}
    assert metrics(["a", "b", "c"], judgments)["ndcg_at_10"] == 1
    assert metrics(["c", "b", "a"], judgments)["ndcg_at_10"] < 1
    assert metrics(["a", "b", "c"], judgments)["recall_at_20_grade_2"] == 1
    assert metrics(["a"], {"a": 0})["ndcg_at_10"] is None
    with pytest.raises(ValueError):
        metrics(["unjudged"], judgments)
    with pytest.raises(ValueError):
        metrics(["a", "a", "c"], judgments)
    ids = [f"patient-{i}" for i in range(20)]
    development, held_out = split_queries(ids)
    assert not set(development) & set(held_out)
    assert split_queries(list(reversed(ids))) == (development, held_out)
    assert aggregate([{"metric": None}, {"metric": 0.5}]) == {
        "metric": {"mean": 0.5, "queries": 1, "bootstrap_95_ci": [0.5, 0.5]}
    }


def test_benchmark_import_checks_hashes_labels_duplicates_and_missing_text(tmp_path):
    from trialtrust_ml.benchmark import DATA_REVISION, digest_bytes, load_dataset

    records = {
        "queries.jsonl": "\n".join(
            json.dumps(row)
            for row in [
                {"_id": "patient-1", "text": "Asthma"},
                {"_id": "patient-2", "text": "  asthma "},
            ]
        ),
        "corpus.jsonl": json.dumps({"_id": "trial-1", "title": "Asthma", "text": "Adults"}),
        "test.tsv": "query-id\tcorpus-id\tscore\npatient-1\ttrial-1\t2\npatient-1\tmissing\t0\n",
        "LICENSE": "fixture license",
    }
    manifest = {"revision": DATA_REVISION, "files": {}}
    for name, data in records.items():
        (tmp_path / name).write_text(data)
        manifest["files"][name] = digest_bytes(data.encode())
    (tmp_path / "manifest.json").write_text(json.dumps(manifest))
    queries, _, qrels, _, duplicates, missing = load_dataset(tmp_path)
    assert queries == {"patient-1": "Asthma"}
    assert qrels == {"patient-1": {"trial-1": 2}}
    assert duplicates == missing == 1
    (tmp_path / "corpus.jsonl").write_text("altered")
    with pytest.raises(ValueError, match="digest"):
        load_dataset(tmp_path)


def test_recall_cutoff_uses_only_known_relevant_judgments():
    judgments = {str(index): int(index == 20) for index in range(21)}
    ranking = list(judgments)
    assert metrics(ranking, judgments)["recall_at_20_grade_ge_1"] == 0
    assert metrics(list(reversed(ranking)), judgments)["recall_at_20_grade_ge_1"] == 1

import hashlib
import json
import math
import re
from collections import Counter
from pathlib import Path
from threading import Lock
from typing import Protocol

import numpy as np

from .schemas import Document, Mode, RankedDocument, RankResponse

MODEL_REVISIONS = {
    "ncbi/MedCPT-Query-Encoder": "d83a36cc6b8e3a5c5e9d9d6ba156808c1643dcbc",
    "ncbi/MedCPT-Article-Encoder": "d05a736da4bb84ee4057b7f7999485be6ed85465",
}
FEATURE_NAMES = ["bm25_normalized", "semantic_normalized", "query_overlap"]


def tokens(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+(?:\.[0-9]+)?", text.casefold())


def corpus_digest(documents: list[Document]) -> str:
    payload = [doc.model_dump() for doc in sorted(documents, key=lambda item: item.id)]
    return hashlib.sha256(
        json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()


class BM25:
    def __init__(self, documents: list[Document]):
        self.documents = documents
        self.counts = [Counter(tokens(doc.title + " " + doc.text)) for doc in documents]
        self.lengths = [sum(count.values()) for count in self.counts]
        self.average_length = sum(self.lengths) / max(1, len(documents))
        self.df = Counter(term for count in self.counts for term in count)

    def score(self, query: str) -> list[float]:
        scores = [0.0] * len(self.documents)
        if not self.average_length:
            return scores
        for term in set(tokens(query)):
            df = self.df[term]
            idf = math.log(1 + (len(scores) - df + 0.5) / (df + 0.5))
            for index, count in enumerate(self.counts):
                frequency = count[term]
                denominator = frequency + 1.5 * (
                    1 - 0.75 + 0.75 * self.lengths[index] / self.average_length
                )
                scores[index] += idf * frequency * 2.5 / denominator
        return scores


class DenseScorer(Protocol):
    def score(self, query: str, documents: list[Document]) -> list[float]: ...


class MedCPT:
    def __init__(self, directory: Path, threads: int = 2):
        import torch
        from transformers import AutoModel, AutoTokenizer

        torch.set_num_threads(threads)
        self.torch = torch
        self.lock = Lock()
        self.tokenizers = {}
        self.models = {}
        manifest = json.loads((directory / "manifest.json").read_text())
        if manifest != MODEL_REVISIONS:
            raise ValueError("model manifest does not match pinned revisions")
        for role in ("query", "article"):
            path = directory / role
            self.tokenizers[role] = AutoTokenizer.from_pretrained(
                path, local_files_only=True, trust_remote_code=False
            )
            self.models[role] = AutoModel.from_pretrained(
                path, local_files_only=True, trust_remote_code=False, use_safetensors=True
            ).eval()

    def embed_documents(self, documents: list[Document]) -> np.ndarray:
        vectors = []
        with self.lock, self.torch.inference_mode():
            for start in range(0, len(documents), 8):
                batch = documents[start : start + 8]
                encoded = self.tokenizers["article"](
                    [doc.title for doc in batch],
                    [doc.text for doc in batch],
                    truncation=True,
                    padding=True,
                    max_length=512,
                    return_tensors="pt",
                )
                vectors.append(
                    self.models["article"](**encoded).last_hidden_state[:, 0, :].cpu().numpy()
                )
        return np.concatenate(vectors) if vectors else np.empty((0, 768), dtype=np.float32)

    def embed_query(self, query: str) -> np.ndarray:
        with self.lock, self.torch.inference_mode():
            encoded = self.tokenizers["query"](
                query, truncation=True, padding=True, max_length=64, return_tensors="pt"
            )
            return self.models["query"](**encoded).last_hidden_state[:, 0, :].cpu().numpy()[0]

    def score(self, query: str, documents: list[Document]) -> list[float]:
        # no patient query or candidate text is retained between requests
        return (self.embed_documents(documents) @ self.embed_query(query)).tolist()


def ordered_indices(scores: list[float], documents: list[Document]) -> list[int]:
    return sorted(range(len(scores)), key=lambda index: (-scores[index], documents[index].id))


def reciprocal_rank_fusion(
    lexical: list[float], semantic: list[float], documents: list[Document]
) -> list[float]:
    scores = [0.0] * len(documents)
    for component in (lexical, semantic):
        for rank, index in enumerate(ordered_indices(component, documents), 1):
            scores[index] += 1 / (60 + rank)
    return scores


def features(query: str, documents: list[Document], lexical, semantic) -> np.ndarray:
    def normalize(values):
        values = np.asarray(values, dtype=np.float64)
        deviation = values.std()
        return (values - values.mean()) / deviation if deviation > 1e-12 else values * 0

    terms = set(tokens(query))
    overlap = [
        len(terms & set(tokens(doc.title + " " + doc.text))) / max(1, len(terms))
        for doc in documents
    ]
    return np.column_stack((normalize(lexical), normalize(semantic), overlap))


class LinearRanker:
    def __init__(self, path: Path):
        data = json.loads(path.read_text())
        if (
            data["version"] != "1"
            or data["features"] != FEATURE_NAMES
            or data["model_revisions"] != MODEL_REVISIONS
            or len(data["coefficients"]) != 3
        ):
            raise ValueError("incompatible ranker artifact")
        self.coefficients = np.asarray(data["coefficients"], dtype=np.float64)
        self.intercept = float(data["intercept"])
        if not np.isfinite(self.coefficients).all() or not math.isfinite(self.intercept):
            raise ValueError("invalid ranker coefficients")
        self.digest = hashlib.sha256(path.read_bytes()).hexdigest()

    def score(self, values: np.ndarray) -> list[float]:
        # decision scores express relevance ordering, not eligibility probabilities
        return (values @ self.coefficients + self.intercept).tolist()


class Retriever:
    def __init__(self, dense: DenseScorer | None = None, ranker: LinearRanker | None = None):
        self.dense = dense
        self.ranker = ranker

    def rank(
        self, query: str, documents: list[Document], mode: Mode, top_k: int = 20
    ) -> RankResponse:
        lexical = BM25(documents).score(query)
        semantic = None
        if mode != "bm25":
            if self.dense is None:
                raise RuntimeError("semantic retrieval is not ready")
            semantic = self.dense.score(query, documents)
            if len(semantic) != len(documents) or not all(map(math.isfinite, semantic)):
                raise RuntimeError("semantic scores are invalid")
        if mode == "bm25":
            scores = lexical
        elif mode == "semantic":
            scores = semantic
        elif mode == "hybrid":
            scores = reciprocal_rank_fusion(lexical, semantic, documents)
        else:
            if self.ranker is None:
                raise RuntimeError("learned ranker is not ready")
            scores = self.ranker.score(features(query, documents, lexical, semantic))
        revisions = MODEL_REVISIONS.copy() if mode != "bm25" else {}
        if mode == "learned":
            revisions["trialtrust/linear-ranker"] = self.ranker.digest
        return RankResponse(
            mode=mode,
            corpus_digest=corpus_digest(documents),
            model_revisions=revisions,
            ranking=[
                RankedDocument(
                    id=documents[index].id,
                    rank=rank,
                    score=scores[index],
                    bm25_score=lexical[index],
                    semantic_score=semantic[index] if semantic is not None else None,
                )
                for rank, index in enumerate(ordered_indices(scores, documents)[:top_k], 1)
            ],
        )

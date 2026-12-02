import hmac
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse

from .retrieval import LinearRanker, MedCPT, Retriever
from .schemas import RankRequest, RankResponse


def create_app(retriever: Retriever | None = None, token: str | None = None) -> FastAPI:
    access_token = token if token is not None else os.environ.get("ML_SERVICE_TOKEN", "")

    @asynccontextmanager
    async def lifespan(app):
        if retriever is not None:
            app.state.retriever = retriever
        else:
            dense = None
            dense_setting = os.environ.get("ML_ENABLE_DENSE", "0")
            model_directory = Path(os.environ.get("ML_MODEL_DIRECTORY", ".cache/models"))
            if dense_setting == "1" or (
                dense_setting == "auto" and (model_directory / "manifest.json").is_file()
            ):
                dense = MedCPT(model_directory)
            ranker_path = os.environ.get("ML_RANKER_PATH")
            ranker = LinearRanker(Path(ranker_path)) if ranker_path else None
            app.state.retriever = Retriever(dense, ranker)
        yield

    app = FastAPI(title="TrialTrust retrieval", version="1", lifespan=lifespan)

    @app.middleware("http")
    async def body_limit(request: Request, call_next):
        size = 0
        chunks = []
        async for chunk in request.stream():
            size += len(chunk)
            if size > 1000000:
                return JSONResponse({"detail": "request too large"}, status_code=413)
            chunks.append(chunk)
        request._body = b"".join(chunks)
        return await call_next(request)

    def authorize(authorization: str = Header(default="")):
        if access_token and not hmac.compare_digest(
            authorization.encode(), ("Bearer " + access_token).encode()
        ):
            raise HTTPException(401, "service authorization required")

    @app.get("/health")
    def health():
        engine = app.state.retriever
        return {
            "status": "ok",
            "version": "1",
            "semantic_ready": engine.dense is not None,
            "learned_ready": engine.dense is not None and engine.ranker is not None,
        }

    @app.post("/v1/rank", response_model=RankResponse, dependencies=[Depends(authorize)])
    def rank(body: RankRequest):
        engine = app.state.retriever
        mode = body.mode
        if mode == "auto":
            mode = (
                "learned" if engine.dense is not None and engine.ranker is not None else "bm25"
            )
        try:
            return engine.rank(body.query, body.documents, mode, body.top_k)
        except RuntimeError:
            raise HTTPException(503, "requested retrieval mode is unavailable") from None

    return app


app = create_app()

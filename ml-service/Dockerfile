FROM ghcr.io/astral-sh/uv:0.9.13 AS uv
FROM python:3.12-slim
COPY --from=uv /uv /usr/local/bin/uv
WORKDIR /service
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --extra dense --no-dev --no-install-project
COPY trialtrust_ml ./trialtrust_ml
RUN useradd --uid 10001 --create-home service
USER service
ENV PATH="/service/.venv/bin:$PATH" PYTHONUNBUFFERED=1 HF_HUB_OFFLINE=1 HF_HUB_DISABLE_TELEMETRY=1 DO_NOT_TRACK=1
EXPOSE 3200
CMD ["uvicorn", "trialtrust_ml.api:app", "--host", "0.0.0.0", "--port", "3200", "--no-access-log", "--limit-concurrency", "4"]

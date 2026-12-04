FROM node:24-bookworm-slim AS node

FROM node AS frontend
WORKDIR /build/app
COPY app/package.json app/package-lock.json ./
RUN npm ci
COPY app ./
RUN npm run build

FROM node AS backend
WORKDIR /build/agents
COPY agents/package.json agents/package-lock.json ./
RUN npm ci
COPY agents ./
RUN npm run build && npm prune --omit=dev

FROM ghcr.io/astral-sh/uv:0.9.13 AS uv
FROM python:3.12-slim-bookworm
COPY --from=uv /uv /usr/local/bin/uv
WORKDIR /app/ml-service
COPY ml-service/pyproject.toml ml-service/uv.lock ./
RUN UV_NO_CACHE=1 uv sync --locked --no-dev --no-install-project
COPY ml-service/trialtrust_ml ./trialtrust_ml
COPY --from=node /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY --from=frontend /build/app/dist ./public
COPY --from=backend /build/agents/dist ./agents/dist
COPY --from=backend /build/agents/node_modules ./agents/node_modules
COPY --from=backend /build/agents/package.json ./agents/
ADD https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /app/rds-ca.pem
RUN chmod 644 /app/rds-ca.pem
COPY scripts/start.prod.sh ./start.sh
ENV HOST=0.0.0.0 \
    FRONTEND_DIRECTORY=/app/public \
    DATABASE_SSL_CA_FILE=/app/rds-ca.pem \
    DATA_DIRECTORY=/tmp/trialtrust \
    ML_ENABLE_DENSE=0 \
    ML_RETRIEVAL_MODE=bm25 \
    ML_SERVICE_URL=http://127.0.0.1:3200 \
    OPENBLAS_NUM_THREADS=1 \
    HF_HUB_OFFLINE=1 \
    NODE_ENV=production
CMD ["bash", "/app/start.sh"]

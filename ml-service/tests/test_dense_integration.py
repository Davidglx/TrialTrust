import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import httpx
import pytest

pytestmark = pytest.mark.dense
MODEL_DIRECTORY = os.environ.get("TRIALTRUST_TEST_MODELS")


@pytest.mark.skipif(not MODEL_DIRECTORY, reason="set TRIALTRUST_TEST_MODELS to pinned weights")
def test_real_medcpt_http_and_nestjs_adapter(tmp_path):
    root = Path(__file__).resolve().parents[2]
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
    environment = {
        **os.environ,
        "ML_ENABLE_DENSE": "auto",
        "ML_MODEL_DIRECTORY": str(Path(MODEL_DIRECTORY).resolve()),
        "ML_RANKER_PATH": str(root / "ml-service/benchmarks/sigir-results-ranker.json"),
        "ML_SERVICE_TOKEN": "synthetic-integration-token",
        "HF_HUB_OFFLINE": "1",
        "HF_HUB_DISABLE_TELEMETRY": "1",
    }
    base = f"http://127.0.0.1:{port}"
    with (tmp_path / "server.log").open("w+") as log:
        server = subprocess.Popen(
            [
                sys.executable,
                "-m",
                "uvicorn",
                "trialtrust_ml.api:app",
                "--host",
                "127.0.0.1",
                "--port",
                str(port),
                "--no-access-log",
            ],
            env=environment,
            stdout=log,
            stderr=log,
        )
        try:
            deadline = time.monotonic() + 60
            while True:
                try:
                    health = httpx.get(base + "/health", timeout=1)
                    if health.status_code == 200:
                        assert health.json()["semantic_ready"]
                        assert health.json()["learned_ready"]
                        break
                except httpx.HTTPError:
                    pass
                if server.poll() is not None or time.monotonic() > deadline:
                    log.seek(0)
                    raise AssertionError("model server did not become ready: " + log.read())
                time.sleep(0.2)
            documents = [
                {
                    "id": "asthma",
                    "title": "Asthma treatment trial",
                    "text": "Adults with asthma receiving inhaled corticosteroids",
                },
                {
                    "id": "diabetes",
                    "title": "Diabetes treatment trial",
                    "text": "Adults with type 2 diabetes and elevated HbA1c",
                },
            ]
            headers = {"Authorization": "Bearer synthetic-integration-token"}
            for mode in ("bm25", "semantic", "hybrid", "learned", "auto"):
                response = httpx.post(
                    base + "/v1/rank",
                    headers=headers,
                    json={"query": "asthma", "documents": documents, "mode": mode},
                    timeout=60,
                )
                assert response.status_code == 200, response.text
                data = response.json()
                assert data["mode"] == ("learned" if mode == "auto" else mode)
                assert data["ranking"][0]["id"] == "asthma"
                repeat = httpx.post(
                    base + "/v1/rank",
                    headers=headers,
                    json={"query": "asthma", "documents": documents, "mode": mode},
                    timeout=60,
                )
                assert repeat.json() == data
            # this exercises the actual compiled nestjs adapter over HTTP without restarting a workspace
            script = """
import assert from 'node:assert/strict';
import { RetrievalService } from './agents/dist/modules/retrieval/retrieval.service.js';
import { readEnvironment } from './agents/dist/config/environment.js';
const service = new RetrievalService(readEnvironment({ ML_SERVICE_URL: process.env.TEST_ML_URL,
  ML_SERVICE_TOKEN: 'synthetic-integration-token', ML_RETRIEVAL_MODE: 'auto' }));
const trials = [
  { id: 'NCT12345678', title: 'Diabetes treatment trial', conditions: ['Type 2 diabetes'], eligibilityText: 'Elevated HbA1c' },
  { id: 'ISRCTN12345678', title: 'Asthma treatment trial', conditions: ['Asthma'], eligibilityText: 'Adults using inhaled corticosteroids' },
];
const result = await service.rank('asthma', { trials, nextPageToken: 'saved-page' });
assert.equal(result.trials[0], trials[1]);
assert.equal(result.nextPageToken, 'saved-page');
assert.equal(result.retrieval.mode, 'learned');
console.log(JSON.stringify({ integration: 'passed', mode: result.retrieval.mode }));
"""
            completed = subprocess.run(
                ["node", "--input-type=module", "-e", script],
                cwd=root,
                env={**os.environ, "TEST_ML_URL": base},
                capture_output=True,
                text=True,
                timeout=60,
                check=False,
            )
            assert completed.returncode == 0, completed.stderr
            assert json.loads(completed.stdout)["integration"] == "passed"
        finally:
            server.terminate()
            server.wait(timeout=15)

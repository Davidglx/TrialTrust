import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import {
  TrialTrustApiError,
  TrialTrustClient,
  type TrialSearch,
} from "@samuellyworld/trialtrust-sdk";

test("uses the actual API paths, preserves query values, and returns typed resources", async (t) => {
  const trial = { id: "ISRCTN12345678", title: "A study" };
  const run = { id: "run-id", stage: "completed" };
  const envelope = {
    report: { runId: run.id },
    receipt: { keyId: "test-key" },
  };
  const requests: {
    method?: string;
    url: URL;
    authorization?: string;
    accept?: string;
  }[] = [];
  const server = createServer((request, response) => {
    assert.ok(request.url);
    const url = new URL(request.url, "http://localhost");
    requests.push({
      method: request.method,
      url,
      authorization: request.headers.authorization,
      accept: request.headers.accept,
    });
    const path = url.pathname;
    const routes: Record<string, unknown> = {
      "/api/trials": { trials: [trial], nextPageToken: "next+page&=" },
      "/api/trials/ISRCTN12345678": trial,
      "/api/runs": { runs: [run] },
      "/api/runs/run-id": run,
      "/api/runs/run-id/report": envelope,
    };
    response.writeHead(routes[path] ? 200 : 404, {
      "Content-Type": "application/json",
    });
    response.end(JSON.stringify(routes[path] ?? { message: "Unknown path" }));
  });
  server.listen(0, "127.0.0.1");
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const client = new TrialTrustClient({
    baseUrl: `http://127.0.0.1:${address.port}/api/`,
    token: "fixture-token",
  });
  const query: TrialSearch = {
    condition: "Type 2 diabetes & sleep",
    registry: "isrctn",
    location: "United Kingdom",
  };
  const page = await client.searchTrials(query);
  assert.deepEqual(page.trials, [trial]);
  assert.ok(page.nextPageToken);
  await client.searchTrials({
    ...query,
    pageSize: 9,
    pageToken: page.nextPageToken,
  });
  assert.deepEqual(Object.fromEntries(requests[0].url.searchParams), {
    ...query,
    pageSize: "5",
  });
  assert.deepEqual(Object.fromEntries(requests[1].url.searchParams), {
    ...query,
    pageSize: "9",
    pageToken: "next+page&=",
  });
  assert.deepEqual(await client.getTrial(trial.id), trial);
  assert.deepEqual(await client.listRuns(), [run]);
  assert.deepEqual(await client.getRun(run.id), run);
  assert.deepEqual(await client.getReport(run.id), envelope);
  assert.ok(requests.every(({ method }) => method === "GET"));
  assert.ok(
    requests.every(
      ({ authorization }) => authorization === "Bearer fixture-token",
    ),
  );
  assert.ok(requests.every(({ accept }) => accept === "application/json"));
});

test("preserves API errors and cancellation without following redirects", async () => {
  const abort = new AbortController();
  const client = new TrialTrustClient({
    baseUrl: "http://localhost:4180/api",
    fetch: async (url, options) => {
      assert.ok(options);
      assert.equal(options.credentials, "same-origin");
      assert.equal(options.redirect, "error");
      assert.equal(new Headers(options.headers).has("Authorization"), false);
      options.signal?.throwIfAborted();
      if (String(url).endsWith("/missing")) {
        return Response.json({ message: "Run not found" }, { status: 404 });
      }
      return new Response("<html>Workspace</html>", {
        headers: { "Content-Type": "text/html" },
      });
    },
  });
  await assert.rejects(
    client.getRun("missing"),
    (error) =>
      error instanceof TrialTrustApiError &&
      error.status === 404 &&
      error.message === "Run not found",
  );
  await assert.rejects(
    client.listRuns(),
    (error) => error instanceof TrialTrustApiError && error.status === 502,
  );
  abort.abort();
  await assert.rejects(client.listRuns(abort.signal), { name: "AbortError" });
  assert.throws(() => client.getRun(".."), TypeError);
});

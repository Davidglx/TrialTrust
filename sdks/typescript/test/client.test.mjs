import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import { TrialTrustApiError, TrialTrustClient } from "@trialtrust/sdk";

test("uses the actual API paths, preserves query values, and returns typed resources", async (t) => {
  const trial = { id: "ISRCTN12345678", title: "A study" };
  const run = { id: "run-id", stage: "completed" };
  const envelope = {
    report: { runId: run.id },
    receipt: { keyId: "test-key" },
  };
  const requests = [];
  const server = createServer((request, response) => {
    requests.push({
      method: request.method,
      url: new URL(request.url, "http://localhost"),
      authorization: request.headers.authorization,
      accept: request.headers.accept,
    });
    const path = requests.at(-1).url.pathname;
    const routes = {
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
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  const client = new TrialTrustClient({
    baseUrl: `http://127.0.0.1:${server.address().port}/api/`,
    token: "fixture-token",
  });
  const query = {
    condition: "Type 2 diabetes & sleep",
    registry: "isrctn",
    location: "United Kingdom",
  };
  const page = await client.searchTrials(query);
  assert.deepEqual(page.trials, [trial]);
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
      assert.equal(options.credentials, "same-origin");
      assert.equal(options.redirect, "error");
      assert.equal(options.headers.has("Authorization"), false);
      options.signal.throwIfAborted();
      if (url.endsWith("/missing")) {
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
  await assert.rejects(client.listRuns(), (error) => error.status === 502);
  abort.abort();
  await assert.rejects(client.listRuns(abort.signal), { name: "AbortError" });
  assert.throws(() => client.getRun(".."), TypeError);
});

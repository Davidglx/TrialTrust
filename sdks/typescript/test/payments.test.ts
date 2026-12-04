import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  TrialTrustApiError,
  TrialTrustClient,
  type WalletSignature,
} from "@samuellyworld/trialtrust-sdk";

interface Step {
  path: string;
  method: string;
  body?: unknown;
  cookie?: string;
  proof?: string;
  cookies?: string[];
  status: number;
  response: unknown;
}

test("authenticates a wallet and keeps approval separate from quote, confirmation, and x402 settlement", async () => {
  const fixture = JSON.parse(
    readFileSync(
      new URL("../../../testdata/paid-screening-flow.json", import.meta.url),
      "utf8",
    ),
  ) as {
    id: string;
    nextId: string;
    patientId: string;
    account: string;
    transaction: string;
    signature: WalletSignature;
    steps: Step[];
  };
  const { id, nextId, patientId, account, transaction, signature, steps } =
    fixture;
  let count = 0;
  const client = new TrialTrustClient({
    baseUrl: "https://example.test/api",
    token: "admin-token",
    fetch: async (url, options) => {
      const expected = steps[count++];
      assert.ok(expected && options);
      assert.equal(new URL(String(url)).pathname, expected.path);
      assert.equal(options.method, expected.method);
      assert.deepEqual(
        options.body ? JSON.parse(String(options.body)) : undefined,
        expected.body,
      );
      const request = new Headers(options.headers);
      assert.equal(
        request.get("Origin"),
        expected.method === "POST" ? "https://example.test" : null,
      );
      assert.equal(request.get("Authorization"), null);
      assert.equal(request.get("Cookie"), expected.cookie ?? null);
      assert.equal(request.get("Payment-Signature"), expected.proof ?? null);
      const headers = new Headers({ "Content-Type": "application/json" });
      for (const cookie of expected.cookies ?? [])
        headers.append("Set-Cookie", cookie);
      return new Response(JSON.stringify(expected.response), {
        status: expected.status,
        headers,
      });
    },
  });

  const challenge = await client.createWalletChallenge(account);
  assert.equal(
    (await client.verifyWalletChallenge(challenge.id, signature)).network,
    "testnet",
  );
  assert.equal(
    (await client.createSyntheticPatient("Synthetic case")).id,
    patientId,
  );
  assert.equal((await client.getPaidScreeningAvailability()).available, true);
  const input = { patientId, trialIds: ["NCT12345678", "ISRCTN12345678"] };
  const quote = await client.quotePaidScreening(id, input);
  assert.equal(quote.quote?.accepts[0].amount, "10000");
  assert.equal((await client.getPaidScreening(id)).status, "quoted");
  assert.equal((await client.refreshPaidScreening(id)).id, nextId);
  assert.equal(
    (await client.preparePaidScreening(id)).sponsoredTransaction,
    "wallet-fixture",
  );
  assert.equal(
    (await client.confirmPaidScreening(id, transaction)).runId,
    undefined,
  );
  assert.equal((await client.confirmPaidScreening(id, transaction)).runId, id);
  assert.equal(
    (await client.settlePaidScreening(nextId, "e30=")).status,
    "pending",
  );
  assert.equal((await client.settlePaidScreening(nextId)).status, "rejected");
  await assert.rejects(
    client.quotePaidScreening(id, input),
    (error) =>
      error instanceof TrialTrustApiError &&
      error.status === 402 &&
      error.message === "Unrelated error",
  );
  assert.throws(() => client.confirmPaidScreening(id, "invalid"), TypeError);
  assert.throws(
    () => client.settlePaidScreening(id, "invalid\nheader"),
    TypeError,
  );
  assert.equal(count, steps.length);
});

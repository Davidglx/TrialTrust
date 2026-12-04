import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import test from "node:test";
import {
  verifyReportSignature,
  type AgentReport,
  type ReportEnvelope,
  type ScreeningPayment,
} from "@samuellyworld/trialtrust-sdk";

test("verifies the backend signing format and detects report, payment, and key tampering", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const pem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const payment: ScreeningPayment = {
    amount: "10000",
    asset: "CCD",
    network: "testnet",
    payTo: "recipient",
    payer: "payer",
    scheme: "exact",
    transaction: "synthetic-transaction",
  };
  // These keys, including nested keys, follow the backend's canonical order.
  const ordered: AgentReport = {
    createdAt: "2026-12-02T00:00:00.000Z",
    model: "fixture-model",
    patientId: "synthetic-patient",
    payment,
    profile: { ageYears: null, conditions: ["Asthma", "A & B 🧪"], facts: [] },
    provenance: "synthetic",
    requiresHumanReview: true,
    results: [],
    runId: "synthetic-run",
    trials: [],
    usage: { calls: 0, inputTokens: 0, outputTokens: 0 },
    version: "1",
  };
  const sha256 = (text: string) =>
    createHash("sha256").update(text).digest("hex");
  const reportDigest = sha256(JSON.stringify(ordered));
  const keyId = sha256(JSON.stringify(pem));
  const { version, ...rest } = ordered;
  const envelope: ReportEnvelope = {
    report: {
      version,
      ...rest,
      profile: {
        conditions: ordered.profile.conditions,
        ageYears: null,
        facts: [],
      },
    },
    receipt: {
      algorithm: "Ed25519",
      anchoring: "not_anchored",
      keyId,
      reportDigest,
      signature: sign(null, Buffer.from(reportDigest), privateKey).toString(
        "base64",
      ),
      publicKey: pem,
      payment,
    },
  };
  assert.equal(await verifyReportSignature(envelope), true);
  assert.equal(
    await verifyReportSignature(envelope, { expectedKeyId: keyId }),
    true,
  );
  assert.equal(
    await verifyReportSignature(envelope, { expectedKeyId: "0".repeat(64) }),
    false,
  );
  // The verifier also handles untyped input coming from JSON.
  const futureVersion = JSON.parse(
    JSON.stringify({
      ...envelope,
      report: { ...envelope.report, version: "2" },
    }),
  );
  assert.equal(await verifyReportSignature(futureVersion), false);
  const alteredReport = { ...envelope.report, extra: "altered" };
  assert.equal(
    await verifyReportSignature({ ...envelope, report: alteredReport }),
    false,
  );
  assert.equal(
    await verifyReportSignature({
      ...envelope,
      receipt: { ...envelope.receipt, payment: null },
    }),
    false,
  );
  assert.equal(
    await verifyReportSignature({
      ...envelope,
      receipt: { ...envelope.receipt, signature: "bad" },
    }),
    false,
  );
});

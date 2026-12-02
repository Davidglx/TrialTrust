import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import test from "node:test";
import { verifyReportSignature } from "@trialtrust/sdk";

test("verifies the backend signing format and detects report, payment, and key tampering", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const pem = publicKey.export({ type: "spki", format: "pem" });
  const ordered = {
    payment: { amount: "10000", asset: "CCD" },
    profile: { ageYears: null, conditions: ["Asthma", "A & B 🧪"] },
    version: "1",
  };
  const sha256 = (text) => createHash("sha256").update(text).digest("hex");
  const reportDigest = sha256(JSON.stringify(ordered));
  const keyId = sha256(JSON.stringify(pem));
  const envelope = {
    report: {
      version: "1",
      profile: { conditions: ordered.profile.conditions, ageYears: null },
      payment: { asset: "CCD", amount: "10000" },
    },
    receipt: {
      algorithm: "Ed25519",
      keyId,
      reportDigest,
      signature: sign(null, Buffer.from(reportDigest), privateKey).toString(
        "base64",
      ),
      publicKey: pem,
      payment: ordered.payment,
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
  assert.equal(
    await verifyReportSignature({
      ...envelope,
      report: { ...envelope.report, version: "2" },
    }),
    false,
  );
  assert.equal(
    await verifyReportSignature({
      ...envelope,
      report: { ...envelope.report, extra: "altered" },
    }),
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

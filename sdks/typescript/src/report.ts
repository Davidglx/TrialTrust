import type { ReportEnvelope } from "./types.js";

export interface VerifyReportOptions {
  /** A signing key ID obtained from a trusted source. */
  expectedKeyId?: string;
}

const encoder = new TextEncoder();

function canonicalJson(value: unknown): string {
  if (Array.isArray(value))
    return "[" + value.map(canonicalJson).join(",") + "]";
  if (value === null || typeof value !== "object") {
    const json = JSON.stringify(value);
    if (json === undefined) throw new TypeError("Expected a JSON value.");
    return json;
  }
  const record = value as Record<string, unknown>;
  return (
    "{" +
    Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort()
      .map((key) => JSON.stringify(key) + ":" + canonicalJson(record[key]))
      .join(",") +
    "}"
  );
}

async function digest(value: unknown): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(canonicalJson(value)),
  );
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function decodeBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

/** Checks the signed report digest, key ID, and receipt payment. */
export async function verifyReportSignature(
  envelope: ReportEnvelope,
  { expectedKeyId }: VerifyReportOptions = {},
): Promise<boolean> {
  try {
    const { report, receipt } = envelope;
    if (
      report?.version !== "1" ||
      receipt.algorithm !== "Ed25519" ||
      (expectedKeyId !== undefined && receipt.keyId !== expectedKeyId) ||
      canonicalJson(receipt.payment ?? null) !==
        canonicalJson(report.payment ?? null) ||
      receipt.reportDigest !== (await digest(report)) ||
      receipt.keyId !== (await digest(receipt.publicKey))
    ) {
      return false;
    }
    const pem =
      /^-----BEGIN PUBLIC KEY-----\s+([A-Za-z0-9+/=\s]+?)\s+-----END PUBLIC KEY-----\s*$/.exec(
        receipt.publicKey,
      );
    if (!pem) return false;
    const key = await crypto.subtle.importKey(
      "spki",
      decodeBase64(pem[1].replace(/\s/g, "")),
      "Ed25519",
      false,
      ["verify"],
    );
    return await crypto.subtle.verify(
      "Ed25519",
      key,
      decodeBase64(receipt.signature),
      encoder.encode(receipt.reportDigest),
    );
  } catch {
    return false;
  }
}

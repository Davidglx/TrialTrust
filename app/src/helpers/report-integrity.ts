import type { ReportEnvelope } from '../types/api-run';
export function canonicalReportJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalReportJson).join(',') + ']';
  const object = value as Record<string, unknown>;
  return (
    '{' +
    Object.keys(object)
      .filter((key) => object[key] !== undefined)
      .sort()
      .map((key) => JSON.stringify(key) + ':' + canonicalReportJson(object[key]))
      .join(',') +
    '}'
  );
}
export async function hashReport(value: unknown): Promise<string> {
  const result = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(canonicalReportJson(value)),
  );
  return [...new Uint8Array(result)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
function decodeBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}
export async function verifyReportSignature({ report, receipt }: ReportEnvelope): Promise<boolean> {
  try {
    if (
      receipt.algorithm !== 'Ed25519' ||
      receipt.reportDigest !== (await hashReport(report)) ||
      receipt.keyId !== (await hashReport(receipt.publicKey))
    )
      return false;
    const pem = receipt.publicKey.replace(/-----[A-Z ]+-----/g, '').replace(/\s/g, '');
    const key = await crypto.subtle.importKey(
      'spki',
      decodeBase64(pem),
      { name: 'Ed25519' },
      false,
      ['verify'],
    );
    return await crypto.subtle.verify(
      'Ed25519',
      key,
      decodeBase64(receipt.signature),
      new TextEncoder().encode(receipt.reportDigest),
    );
  } catch {
    return false;
  }
}

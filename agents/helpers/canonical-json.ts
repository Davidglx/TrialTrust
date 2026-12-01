import { createHash } from 'node:crypto';
export abstract class CanonicalJsonHelpers {
  public static canonicalJson(value: unknown): string {
    if (value === null || typeof value !== 'object') {
      const result = JSON.stringify(value);
      if (result === undefined)
        throw new Error('Cannot canonicalize undefined');
      return result;
    }
    if (Array.isArray(value))
      return (
        '[' + value.map(CanonicalJsonHelpers.canonicalJson).join(',') + ']'
      );
    const object = value as Record<string, unknown>;
    return (
      '{' +
      Object.keys(object)
        .filter((key) => object[key] !== undefined)
        .sort()
        .map(
          (key) =>
            JSON.stringify(key) +
            ':' +
            CanonicalJsonHelpers.canonicalJson(object[key]),
        )
        .join(',') +
      '}'
    );
  }
  public static digest(value: unknown): string {
    return createHash('sha256')
      .update(CanonicalJsonHelpers.canonicalJson(value))
      .digest('hex');
  }
}

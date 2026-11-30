import type { RunEvent } from '../types/api-run';
import { runStageLabels } from './agent-progress';
export function parseProgressEvent(frame: string): RunEvent | null {
  const lines = frame.split(/\r?\n/);
  const type = lines
    .find((line) => line.startsWith('event:'))
    ?.slice(6)
    .trim();
  if (type !== 'progress') return null;
  const data = lines
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
    .join('\n');
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const event = value as RunEvent;
  return Number.isSafeInteger(event.sequence) &&
    event.sequence > 0 &&
    Object.hasOwn(runStageLabels, event.stage) &&
    typeof event.message === 'string' &&
    typeof event.at === 'string'
    ? event
    : null;
}
export async function consumeProgressStream(
  response: Response,
  onEvent: (event: RunEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  if (!response.body) throw new Error('Progress stream is unavailable.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      pending = pending.replace(/\r\n/g, '\n');
      if (pending.length > 65_536) throw new Error('Progress event exceeds the supported size.');
      let end = pending.indexOf('\n\n');
      while (end >= 0) {
        const event = parseProgressEvent(pending.slice(0, end));
        if (event) onEvent(event);
        pending = pending.slice(end + 2);
        end = pending.indexOf('\n\n');
      }
      if (done) break;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

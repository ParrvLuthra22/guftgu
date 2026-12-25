// A plain-text record of what the speech layer did, so a bug like "some words appeared twice" can be
// read off the page instead of guessed. It exists only in development builds, lives in memory only,
// and leaves the phone only if you tap "Copy log" and paste it yourself.

export type LogKind = 'START' | 'AUDIO' | 'LIVE' | 'FINAL' | 'END' | 'RESTART' | 'GAP' | 'MERGE' | 'ERROR' | 'HAPTICS' | 'STOP';
export type LogEntry = { at: number; kind: LogKind; run: number; text?: string; note?: string };

export const MAX_LOG_ENTRIES = 4000;

const pad = (n: number, w: number) => String(Math.floor(n)).padStart(w, '0');
const stamp = (ms: number) => `${pad(ms / 60000, 2)}:${pad((ms % 60000) / 1000, 2)}.${pad(ms % 1000, 3)}`;

export function formatLog(entries: LogEntry[], startedAt: number, header: string): string {
  const lines = entries.map((e) => {
    const text = e.text === undefined ? '' : `  "${e.text}"`;
    const note = e.note ? `  [${e.note}]` : '';
    return `${stamp(e.at - startedAt)}  run ${e.run}  ${e.kind.padEnd(7)}${text}${note}`;
  });
  return [header, ...lines].join('\n');
}

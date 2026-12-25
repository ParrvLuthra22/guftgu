// A plain-text record of what the speech layer did, so a bug like "some words appeared twice" can be
// read off the page instead of guessed. It exists only in development builds, lives in memory only,
// and leaves the phone only if you tap "Copy log" and paste it yourself.

export type LogKind = 'START' | 'AUDIO' | 'LIVE' | 'FINAL' | 'END' | 'RESTART' | 'FORCE' | 'GAP' | 'MERGE' | 'ERROR' | 'HAPTICS' | 'KNOCK' | 'STOP' | 'HEARD' | 'FIRED' | 'HAPTIC';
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

// The reverse of formatLog: reads a copied log back into entries, so a real session can be replayed
// through the merging code as a test. `ms` is the time since start. Lines it cannot read are skipped.
export type ParsedEntry = { ms: number; run: number; kind: string; text?: string; note?: string };

export function parseLog(log: string): ParsedEntry[] {
  const line = /^(\d+):(\d\d)\.(\d{3})  run (\d+)  (\S+?) *(?:"(.*?)")?(?:  \[(.*)\])?$/;
  const out: ParsedEntry[] = [];
  for (const raw of log.split('\n')) {
    const m = line.exec(raw.trimEnd());
    if (!m) continue;
    out.push({
      ms: Number(m[1]) * 60000 + Number(m[2]) * 1000 + Number(m[3]),
      run: Number(m[4]),
      kind: m[5],
      text: m[6],
      note: m[7],
    });
  }
  return out;
}

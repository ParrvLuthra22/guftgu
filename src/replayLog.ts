import { parseLog } from './speechLog.ts';
import { empty, fullText, onEnd, onResult, type Transcript } from './transcript.ts';

// Plays a copied "Speech check" log back through the transcript merging, one line at a time.
// It is a development tool: tests use it to check the merging against what a real phone did.
export type ReplayRow = { ms: number; run: number; kind: string; heard?: string; merged: string; live: string; decided?: string };

export function replayLog(log: string): ReplayRow[] {
  let t: Transcript = empty;
  const rows: ReplayRow[] = [];
  for (const e of parseLog(log)) {
    if (e.kind !== 'LIVE' && e.kind !== 'FINAL' && e.kind !== 'END') continue;
    const step =
      e.kind === 'END'
        ? onEnd(t, e.run)
        : onResult(t, {
            run: e.run,
            text: e.text ?? '',
            isFinal: e.kind === 'FINAL',
            at: e.ms,
            startMs: Number(/starts (\d+) ms/.exec(e.note ?? '')?.[1] ?? NaN) || undefined,
          });
    t = step.state;
    rows.push({ ms: e.ms, run: e.run, kind: e.kind, heard: e.text, merged: fullText(t), live: t.live, decided: step.note });
  }
  return rows;
}

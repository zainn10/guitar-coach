// "How am I doing on this check?": best result so far, the last tries as a little bar chart, and a
// plain-English line on whether the latest try was better. Calm and encouraging: never red.
import { createContext, useContext } from 'react';
import { useStore } from '../ui';
import type { CheckState } from '../storage/store';
import type { CheckLevels } from '../engine/passMarks';

/** The move-on and mastered marks in the same units as the stored score, when they are directly comparable. */
export function scoreMarks(l?: CheckLevels): { moveOn?: number; mastered?: number } {
  if (!l) return {};
  const v = (c: CheckLevels['mastered']) => c.type === 'song' ? c.minGreen : c.type === 'strum' || c.type === 'pick' ? c.accuracy : c.type === 'quiz' ? c.pass : undefined;
  const mo = l.single ? undefined : v(l.moveOn);
  // songs and rhythm: the score kept is "clean chords / pattern played", while mastered also needs tight timing, so only the move-on line fits
  if (l.mastered.type === 'song' || l.mastered.type === 'strum' || l.mastered.type === 'pick') return { moveOn: mo };
  return { mastered: v(l.mastered), moveOn: mo };
}

/** Which check a component belongs to, so deep components (e.g. the play-along) can show its history. */
export const CheckRef = createContext<{ lessonId: string; index: number } | null>(null);

export function useCheckState(): CheckState | undefined {
  const ref = useContext(CheckRef);
  const d = useStore();
  return ref ? d.lessons[ref.lessonId]?.levels?.[ref.index] : undefined;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** One line comparing the latest try with the ones before. */
export function trendLine(st: CheckState | undefined): string | null {
  const r = st?.recent ?? [];
  if (!r.length) return null;
  const last = r[r.length - 1];
  const before = r.slice(0, -1);
  if (!before.length) return 'First try recorded. Each try shows up here, so you can see yourself improving.';
  const bestBefore = Math.max(...before.map(x => x.score));
  if (last.score > bestBefore + 1e-9) return `New best! Up from ${pct(bestBefore)}.`;
  const prev = before[before.length - 1];
  if (last.score > prev.score + 1e-9) return `Better than your last try (${pct(prev.score)} → ${pct(last.score)}).`;
  if (Math.abs(last.score - prev.score) < 1e-9) return 'Same as last time. Keep going: small gains add up.';
  return `Your best is still ${pct(bestBefore)}. One dip is normal: the trend is what counts.`;
}

/** Best so far + the last tries as bars (green = good enough to move on, ★ = mastered), with dashed lines for the marks. */
export function ScoreTrend({ state, big = false, marks = {} }: { state?: CheckState; big?: boolean; marks?: { moveOn?: number; mastered?: number } }) {
  const st = state;
  const r = st?.recent ?? [];
  if (!r.length && st?.best === undefined) return null;
  const tries = r.length;
  const line = trendLine(st);
  const bw = big ? 44 : 30, gap = big ? 10 : 8, H = big ? 110 : 70, top = 16, left = 2;
  const W = Math.max(r.length, 1) * (bw + gap) + 64;
  const y = (v: number) => top + H - v * H;
  const lineAt = (v: number | undefined, label: string, cls: string) => v === undefined ? null : (
    <g className={`trend-mark ${cls}`}>
      <line x1={0} x2={W - 60} y1={y(v)} y2={y(v)} />
      <text x={W - 56} y={y(v) + 4}>{label}</text>
    </g>
  );
  return (
    <div className={`score-trend ${big ? 'big' : ''}`} aria-live="polite">
      <div className="trend-head">
        {st?.best !== undefined && <span><span className="muted">Best so far:</span> <strong>{st.bestText ?? pct(st.best)}</strong>{st.bestText ? <span className="muted"> ({pct(st.best)})</span> : null}</span>}
        {tries > 0 && <span className="muted small">{tries === 12 ? 'your last 12 tries' : `${tries} ${tries === 1 ? 'try' : 'tries'}`}</span>}
      </div>
      {tries > 1 && (
        <div className="trend-scroll">
          <svg className="trend-bars" viewBox={`0 0 ${W} ${H + top + 16}`} width={W} height={H + top + 16} role="img"
            aria-label={`Your last ${tries} tries, oldest first: ${r.map(x => pct(x.score)).join(', ')}`}>
            {lineAt(marks.moveOn, 'move on', 'mo')}
            {lineAt(marks.mastered, 'mastered', 'ma')}
            {r.map((x, i) => {
              const h = Math.max(3, x.score * H), xx = left + i * (bw + gap);
              const last = i === r.length - 1;
              return (
                <g key={x.t}>
                  <rect x={xx} y={top + H - h} width={bw} height={h} rx={4} className={`trend-bar l-${x.level} ${last ? 'last' : ''}`} />
                  <text x={xx + bw / 2} y={top + H - h - 4} textAnchor="middle" className="trend-pct">{Math.round(x.score * 100)}</text>
                  <text x={xx + bw / 2} y={top + H + 13} textAnchor="middle" className="trend-x">{last ? 'now' : x.level === 'mastered' ? '★' : ''}</text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
      {line && <p className="small trend-line">{line}</p>}
    </div>
  );
}

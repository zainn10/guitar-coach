// Bar-by-bar map of a take: green = solid, light green with a dashed edge = clean but early/late, amber = messy, red = missed or wrong.
// Each bar shows a small timeline: the line is the beat, the dot is when you strummed.
import { chordText } from './ChordDiagram';
import { useState } from 'react';
import { barLook, type BarResult } from '../audio/performance';
import { barVerdict, hasGaps } from '../checks/TakeRunner';

/** The word on each bar, so the colours never have to be told apart by eye alone. */
export function lookWord(b: BarResult): string {
  const look = barLook(b);
  if (look === 'timing') return (b.offsetMs ?? 0) > 0 ? 'late' : 'early';
  if (look === 'green') return 'solid';
  if (b.onsetFrame === null) return 'missed';
  if (b.chordResult?.verdict === 'wrong-chord') return 'wrong';
  if (b.chordResult?.verdict === 'too-quiet') return 'quiet';
  // the chord was fine, but strums of the pattern weren't heard
  if (hasGaps(b)) return 'gaps';
  return 'messy';
}

export function SongMap({ bars, beatMs, selected, onSelect }: { bars: BarResult[]; beatMs: number; /** index in `bars`: a loop holds the same bar twice */ selected?: number; onSelect?: (index: number) => void }) {
  return (
    <ol className="song-map" aria-label="Song map">
      {bars.map((b, i) => {
        const pos = b.offsetMs === null ? null : Math.max(-0.5, Math.min(1.5, b.offsetMs / beatMs));
        return (
          <li key={i}>
            <button className={`bar-cell s-${barLook(b)} ${selected === i ? 'sel' : ''}`} onClick={() => onSelect?.(i)}
              aria-label={`Bar ${b.bar}, ${b.chord}: ${lookWord(b)}${b.offsetMs !== null ? `, ${Math.round(b.offsetMs)} milliseconds ${b.offsetMs >= 0 ? 'late' : 'early'}` : ', no strum heard'}`}>
              <span className="bar-no">{b.bar}</span>
              <span className="bar-chord">{chordText(b.chord)}</span>
              <svg viewBox="0 0 100 16" className="bar-timing" aria-hidden>
                <line x1={0} x2={100} y1={8} y2={8} stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
                <line x1={25} x2={25} y1={1} y2={15} stroke="currentColor" strokeOpacity={0.7} strokeWidth={2} />
                {pos !== null ? <circle cx={25 + pos * 50} cy={8} r={5} fill="currentColor" /> : <text x={60} y={12} fontSize={10} fill="currentColor">none</text>}
              </svg>
              <span className="bar-word" aria-hidden>{lookWord(b)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function SongMapKey() {
  return (
    <ul className="map-key">
      <li><span className="k s-green" /> Solid</li>
      <li><span className="k s-timing" /> Clean, but early or late</li>
      <li><span className="k s-amber" /> Messy, or some strums missing</li>
      <li><span className="k s-red" /> Wrong chord, or most strums missing</li>
      <li className="muted small">In each bar the upright line is the beat and the dot is your strum.</li>
    </ul>
  );
}

/** The map with one line about the bar you tap: for the Big screen result. */
export function BarResults({ bars, beatMs }: { bars: BarResult[]; beatMs: number }) {
  const worst = ['red', 'amber', 'timing'].map(l => bars.findIndex(b => barLook(b) === l)).find(i => i >= 0) ?? 0;
  const [sel, setSel] = useState(worst);
  const b = bars[Math.min(sel, bars.length - 1)];
  const v = barVerdict(b);
  return (
    <div className="big-bars">
      <SongMap bars={bars} beatMs={beatMs} selected={sel} onSelect={setSel} />
      <p className="big-bar-line"><strong>Bar {b.bar} ({chordText(b.chord)}): {v.word}.</strong> {v.detail}</p>
      <SongMapKey />
    </div>
  );
}

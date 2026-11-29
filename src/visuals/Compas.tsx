// ::compas: a flamenco rhythm cycle drawn as a clock. Accented beats are big and coloured;
// Play counts round (louder, higher clicks on accents) and lights each beat as it sounds.
import { useEffect, useRef, useState } from 'react';
import { ctx } from '../audio/sounds';
import { scheduleClick } from '../audio/metronome';

export function Compas({ beats = 12, accents = [] as number[], start = 1, bpm = 120, title }: { beats?: number; accents?: number[]; start?: number; bpm?: number; title?: string }) {
  const n = Math.max(2, Math.min(16, Math.round(beats)));
  const first = ((Math.round(start) - 1) % n + n) % n + 1;
  const [tempo, setTempo] = useState(bpm);
  const [cur, setCur] = useState(0); // beat number lit now (0 = none)
  const timer = useRef<number | null>(null);
  const stop = () => { if (timer.current !== null) clearInterval(timer.current); timer.current = null; setCur(0); };
  useEffect(() => stop, []);
  const play = async (t = tempo) => {
    stop();
    const c = await ctx();
    const interval = 60 / t;
    let beat = first, next = c.currentTime + 0.1;
    const lookahead = () => {
      // schedule clicks slightly ahead on the audio clock; light the beat when it sounds
      while (next < c.currentTime + 0.15) {
        const b = beat, at = next;
        scheduleClick(c, at, accents.includes(b), accents.includes(b) ? 0.6 : 0.25);
        window.setTimeout(() => { if (timer.current !== null) setCur(b); }, Math.max(0, (at - c.currentTime) * 1000));
        beat = beat % n + 1; next += interval;
      }
    };
    timer.current = window.setInterval(lookahead, 25);
    lookahead();
  };
  const playing = cur > 0 || timer.current !== null;

  const R = 92, C = 120;
  // 12-beat cycles sit like a clock face (12 at the top); other lengths start at the top with beat 1
  const angle = (b: number) => ((n === 12 ? b % 12 : b - 1) / n) * 2 * Math.PI - Math.PI / 2;
  return (
    <figure className="compas">
      {title && <figcaption><strong>{title}</strong></figcaption>}
      <svg viewBox="0 0 240 240" width={240} height={240} role="img"
        aria-label={`${n}-beat cycle, accents on ${accents.join(', ') || 'none'}, counting starts on ${first}`}>
        <circle cx={C} cy={C} r={R} className="cp-ring" />
        {Array.from({ length: n }, (_, i) => i + 1).map(b => {
          const a = angle(b), x = C + R * Math.cos(a), y = C + R * Math.sin(a);
          const acc = accents.includes(b), lit = cur === b;
          return (
            <g key={b} className={`cp-beat ${acc ? 'acc' : ''} ${lit ? 'lit' : ''}`}>
              <circle cx={x} cy={y} r={acc ? 17 : 12} />
              <text x={x} y={y + (acc ? 6 : 5)} textAnchor="middle" fontSize={acc ? 17 : 13}>{b}</text>
            </g>
          );
        })}
        <text x={C} y={C - 4} textAnchor="middle" className="cp-mid">{n} beats</text>
        <text x={C} y={C + 16} textAnchor="middle" className="cp-mid small">start on {first}</text>
      </svg>
      <div className="row wrap center">
        {playing
          ? <button className="btn small" onClick={stop}>■ Stop</button>
          : <button className="btn small" onClick={() => play()}>▶ Count it</button>}
        <label className="small">Tempo <input type="range" min={50} max={240} value={tempo}
          onChange={e => { const t = +e.target.value; setTempo(t); if (timer.current !== null) play(t); }} /> {tempo} <abbr className="term" title="beats per minute: how fast the music goes">bpm</abbr></label>
      </div>
      <p className="small muted">Big coloured numbers are the accents: clap or strum those louder.</p>
    </figure>
  );
}

// Strumming pattern: arrows timed to the beat, an animated strumming hand that
// keeps moving down-up like a pendulum (touching the strings only on the arrows),
// and the actual sound so you can hear the rhythm.
import { Swap } from '../ui';
import { useEffect, useRef, useState } from 'react';
import { startLoop, Loop } from '../audio/scheduler';
import { playChord, playClick, playChuck } from '../audio/sounds';
import { chordById } from '../content';
import { Flesh, NailShape } from './art/Flesh';
import { limbPath, nailPath } from './art/anatomy';
import { RASG_FINGERS, RASG_BACK, RASG_ARM, RASG_THUMB, rasgFinger } from './art/fist';

// all fingers curled except the index, which sticks out a little so its nail brushes the strings
const STRUM_FINGERS = RASG_FINGERS.map(f => f.f === 'i' ? rasgFinger(f.x, f.len * 0.72, f.w, f.tilt, true) : rasgFinger(f.x, f.len, f.w, f.tilt, false));

export function countLabels(slots: number, beatsPerBar = 4, start = 1) {
  const per = slots / beatsPerBar;
  return Array.from({ length: slots }, (_, i) => {
    const b = ((Math.floor(i / per) + start - 1) % beatsPerBar) + 1;
    const sub = i % per;
    if (sub === 0) return String(b);
    if (per === 2) return '&';
    if (per === 3) return ['', '&', 'a'][sub];
    return ['', 'e', '&', 'a'][sub] ?? '';
  });
}

export function StrumPattern({ pattern, bpm: initialBpm = 70, chords = ['G'], beatsPerBar = 4, start: startBeat = 1, title }: { pattern: string; bpm?: number; chords?: string[]; beatsPerBar?: number; start?: number; title?: string }) {
  const slots = pattern.replace(/\s/g, '').split('');
  const labels = countLabels(slots.length, beatsPerBar, startBeat);
  const [bpm, setBpm] = useState(initialBpm);
  const [cur, setCur] = useState(-1);
  const [running, setRunning] = useState(false);
  const [clicks, setClicks] = useState(true);
  const loop = useRef<Loop | null>(null);
  const per = slots.length / beatsPerBar;

  useEffect(() => () => loop.current?.stop(), []);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const draw = () => { const l = loop.current; if (l) setCur(l.current()); raf = requestAnimationFrame(draw); };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const start = async () => {
    loop.current?.stop();
    loop.current = await startLoop({
      bpm, slotsPerBeat: per,
      schedule: (i, t) => {
        const s = slots[i % slots.length];
        const bar = Math.floor(i / slots.length);
        const chord = chordById(chords[bar % chords.length]);
        if (clicks && i % per === 0) { const beat = (i % slots.length) / per; playClick(t, beat === 0 || (beatsPerBar === 6 && beat === 3)); }
        if (s === 'D' || s === 'U') playChord(chord, { when: t, dir: s === 'D' ? 'down' : 'up', gain: s === 'D' ? 0.28 : 0.16, spreadMs: s === 'D' ? 14 : 8 });
        if (s === 'X') playChuck(t);
      },
    });
    setRunning(true);
  };
  const stop = () => { loop.current?.stop(); loop.current = null; setRunning(false); setCur(-1); };

  const pos = cur < 0 ? -1 : cur % slots.length;
  // hand position: down-strokes on the beat (and on "&" in 16ths it alternates); pendulum
  // the hand follows the written stroke; on silent slots it keeps swinging (opposite of the slot before)
  const handDown = pos < 0 ? false
    : slots[pos] === 'D' ? true : slots[pos] === 'U' ? false
    : per === 3 ? !(slots[(pos + slots.length - 1) % slots.length] === 'D') : pos % 2 === 0;
  const hitting = pos >= 0 && (slots[pos] === 'D' || slots[pos] === 'U');

  return (
    <figure className="strum-pattern">
      {title && <figcaption>{title}</figcaption>}
      <div className="sp-wrap">
        <svg className="sp-hand" viewBox="0 14 120 128" aria-hidden style={{ overflow: 'hidden' }}>
          {/* the guitar top under the strings, with the edge of the soundhole */}
          <rect x={0} y={44} width={120} height={92} rx={8} fill="var(--wood)" opacity={0.28} />
          {[0, 1, 2, 3, 4, 5].map(i => <line key={i} x1={0} x2={120} y1={56 + i * 14} y2={56 + i * 14} stroke={hitting ? 'var(--f1)' : 'var(--string)'} strokeWidth={2.8 - i * 0.35} className={hitting ? 'vibrate' : ''} />)}
          {/* a loose fist with the index fingernail leading, sweeping down (and back up) across the strings */}
          <g style={{ transform: `translateY(${pos < 0 ? 4 : handDown ? 81 : 4}px)`, transition: `transform ${(60 / bpm / per) * 1000 * 0.9}ms ease-in-out` }}>
            {/* a loose fist seen from the front, index fingernail leading */}
            <g transform="translate(-12 -9) scale(0.4)">
              <Flesh parts={[RASG_ARM, RASG_BACK, limbPath(RASG_THUMB, { startCap: 'round' }), ...STRUM_FINGERS.map(sk => limbPath(sk, { startCap: 'round' }))]} outline={3.2}>
                <NailShape d={nailPath(STRUM_FINGERS[3], 0)} />
                <NailShape d={nailPath(RASG_THUMB, 0)} />
              </Flesh>
            </g>
          </g>
        </svg>
        <div className="sp-grid" style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}>
          {slots.map((s, i) => (
            <div key={i} className={`sp-cell ${pos === i ? 'now' : ''} ${i % per === 0 ? 'on-beat' : ''}`}>
              <span className={`sp-arrow ${s === 'D' ? 'down' : s === 'U' ? 'up' : s === 'X' ? 'chuck' : 'ghost'}`} aria-label={s === 'D' ? 'down' : s === 'U' ? 'up' : s === 'X' ? 'mute' : 'miss'}>
                {s === 'D' ? '↓' : s === 'U' ? '↑' : s === 'X' ? '✕' : (i % 2 === 0 ? '↓' : '↑')}
              </span>
              <span className="sp-count">{labels[i]}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="row wrap center-row">
        <button className="btn primary small" onClick={running ? stop : start}><Swap on={running} a="■ Stop" b="▶ Play pattern" /></button>
        <label className="small">Tempo <input type="range" min={40} max={140} value={bpm} onChange={e => { setBpm(+e.target.value); if (running) stop(); }} /> {bpm} <abbr className="term" title="beats per minute: how fast the music goes">bpm</abbr></label>
        <label className="small"><input type="checkbox" checked={clicks} onChange={e => setClicks(e.target.checked)} /> Click</label>
      </div>
      <p className="small muted center">Faint arrows: your hand still moves but misses the strings. Keep the arm swinging down-up like a pendulum.</p>
    </figure>
  );
}

import { useEffect, useRef, useState } from 'react';
import { engine } from '../audio/engine';
import { tunerReading, TunerReading, TunerSmoother, TunerTracker } from '../audio/tuner';
import { OPEN_STRING_MIDI, midiToFreq, STRING_SHORT, STRING_LABEL, noteName, ordinal } from '../audio/notes';
import { addPluck } from '../audio/synth';
import { Card, MicGate, useStore, StopListening, useAutoOff, useEngineState, PageHead } from '../ui';
import { THRESHOLDS } from '../content';

export function Tuner() {
  const { running } = useEngineState();
  return (
    <div className="stack">
      <PageHead quiet title="Tuner" lead="Pluck one string at a time and let it ring. New nylon strings stretch for a week or two, so expect to retune often." />
      {running ? <TunerBody /> : (
        <>
          <section className="tuner-hero" aria-label="Standard tuning">
            <ol className="tuner-strings" aria-label="Standard tuning, thickest to thinnest: E A D G B E">
              {[6, 5, 4, 3, 2, 1].map(s => <li key={s}><span>{STRING_SHORT[s]}</span><small>{ordinal(s)}</small></li>)}
            </ol>
            <MicGate why="The tuner listens to each string through the microphone."><TunerBody /></MicGate>
          </section>
          <Card title="Hear the right note"><RefNotes /></Card>
        </>
      )}
    </div>
  );
}

/** The tuner, ready to drop into another page (e.g. a practice session's warm-up). */
export function TunerPanel() {
  return <MicGate why="The tuner listens to each string through the microphone."><TunerBody /></MicGate>;
}

function TunerBody() {
  useStore();
  const [only, setOnly] = useState<number | undefined>(undefined);
  const [reading, setReading] = useState<TunerReading | null>(null);
  const [cents, setCents] = useState(0);
  const lastHeard = useRef(0);
  const tracker = useRef(new TunerTracker());
  const [fading, setFading] = useState(false); // note has faded: keep showing the last reading
  const smoother = useRef(new TunerSmoother());
  const poke = useAutoOff(120000);

  useEffect(() => {
    smoother.current.reset(); tracker.current.reset();
    const id = setInterval(() => {
      const buf = engine.latest(8192);
      const p = tracker.current.push(buf, engine.sampleRate, performance.now());
      if (p) {
        const r = tunerReading(p.freq, p.clarity, only);
        // a new string: start the needle afresh
        setReading(prev => { if (prev && prev.string !== r.string) smoother.current.reset(); return r; });
        setCents(smoother.current.push(r.cents));
        setFading(false);
        lastHeard.current = performance.now();
        poke();
      } else {
        const quiet = performance.now() - lastHeard.current;
        // hold the last reading for a few seconds after the note fades, then clear
        if (quiet > 350) setFading(true);
        if (quiet > 5000) { setReading(null); setFading(false); smoother.current.reset(); }
      }
    }, 50);
    return () => clearInterval(id);
  }, [only, poke]);

  const inTune = reading && Math.abs(cents) <= THRESHOLDS.tuner.inTuneCents;
  const close = reading && Math.abs(cents) <= THRESHOLDS.tuner.closeCents;
  const advice = !reading ? 'Pluck a string…'
    : fading ? (inTune ? 'In tune ✓ (pluck again to check)' : `Last reading: ${cents < 0 ? 'too low, tighten (tune up)' : 'too high, loosen (tune down)'}. Pluck again.`)
    : inTune ? 'In tune'
      : cents < 0 ? 'Too low: tighten the string (tune up)' : 'Too high: loosen the string (tune down)';



  return (
    <div className="grid-2 tuner-grid">
      <Card className="tuner-card">
        <div className={`tuner-note ${inTune ? 'good' : close ? 'close' : ''}`}>
          <span className="big">{reading ? STRING_SHORT[reading.string] : '–'}</span>
          <span className="sub">{reading ? `${reading.stringLabel} string · ${noteName(OPEN_STRING_MIDI[reading.string])}` : 'Listening'}</span>
        </div>
        <div className={fading ? 'tuner-held' : ''}><Needle cents={reading ? cents : null} /></div>
        <p className={`advice ${inTune ? 'good' : ''}`} aria-live="polite">{advice}</p>
        {reading && <p className="small muted center">{reading.freq.toFixed(1)} Hz · {cents > 0 ? '+' : ''}{cents.toFixed(0)} cents</p>}
        <div className="center-row"><StopListening label="Finished tuning: mic off" /></div>
        <p className="small muted center">The microphone switches itself off after 2 minutes without a note.</p>
      </Card>
      <Card title="Strings">
        <p className="small">"Auto" picks the nearest string. If a string is very far out, choose it here so the tuner doesn't jump to the wrong one.</p>
        <div className="string-buttons">
          <button className={`chip ${only === undefined ? 'on' : ''}`} onClick={() => setOnly(undefined)}>Auto</button>
          {[6, 5, 4, 3, 2, 1].map(s => (
            <button key={s} className={`chip ${only === s ? 'on' : ''}`} onClick={() => setOnly(s)} aria-label={`Tune the ${STRING_LABEL[s]} string`}>
              {STRING_SHORT[s]}<small>{ordinal(s)}</small>
            </button>
          ))}
        </div>
        <h3>Hear the right note</h3>
        <RefNotes />
      </Card>
    </div>
  );
}

function Needle({ cents }: { cents: number | null }) {
  const c = cents === null ? 0 : Math.max(-50, Math.min(50, cents));
  const angle = (c / 50) * 60;
  const color = cents === null ? 'var(--muted)' : Math.abs(c) <= 5 ? 'var(--ok)' : Math.abs(c) <= 15 ? 'var(--warn)' : 'var(--bad)';
  return (
    <svg viewBox="0 0 300 170" className="needle" role="img" aria-label={cents === null ? 'No note' : `${Math.round(c)} cents`}>
      {[-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map(t => {
        const a = ((t / 50) * 60 - 90) * Math.PI / 180;
        const r1 = t % 50 === 0 || t === 0 ? 118 : 126;
        return <line key={t} x1={150 + Math.cos(a) * r1} y1={150 + Math.sin(a) * r1} x2={150 + Math.cos(a) * 136} y2={150 + Math.sin(a) * 136} stroke={t === 0 ? 'var(--ok)' : 'var(--fret)'} strokeWidth={t === 0 ? 4 : 2} />;
      })}
      <path d={describeArc(150, 150, 140, -6, 6)} stroke="var(--ok)" strokeWidth={10} fill="none" opacity={0.35} />
      <text x={30} y={165} fontSize={13} fill="var(--muted)">low</text>
      <text x={270} y={165} fontSize={13} fill="var(--muted)" textAnchor="end">high</text>
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '150px 150px', transition: 'transform 120ms linear' }}>
        <line x1={150} y1={150} x2={150} y2={26} stroke={color} strokeWidth={5} strokeLinecap="round" />
      </g>
      <circle cx={150} cy={150} r={9} fill={color} />
    </svg>
  );
}

function describeArc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.cos((a - 90) * Math.PI / 180), cy + r * Math.sin((a - 90) * Math.PI / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
}

/** Reference notes for each open string (no microphone needed). */
function RefNotes() {
  const playRef = async (s: number) => {
    const ctx = await engine.ensureContext();
    const sr = ctx.sampleRate;
    const buf = new Float32Array(sr * 3);
    addPluck(buf, sr, 0, midiToFreq(OPEN_STRING_MIDI[s]), { gain: 0.5 });
    engine.play(buf);
  };
  return (
    <>
      <div className="string-buttons">
        {[6, 5, 4, 3, 2, 1].map(s => <button key={s} className="chip" onClick={() => playRef(s)} aria-label={`Play the ${STRING_LABEL[s]} string's note`}>▶ {STRING_SHORT[s]}<small>{ordinal(s)}</small></button>)}
      </div>
      <p className="small muted">Standard tuning, thickest to thinnest: E A D G B E. A memory aid: <em>Every Angry Dog Growls Barks Eats</em>. Tune by ear to these, or switch the microphone on for the needle.</p>
    </>
  );
}

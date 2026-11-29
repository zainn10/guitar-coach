// Hand diagrams: left-hand finger numbers (1-4) and right-hand letters (p-i-m-a),
// in the same colours used everywhere else in the app.
import { useEffect, useState } from 'react';
import { playChord } from '../audio/sounds';
import { chordById } from '../content';
import { Badge } from './Art';
import { Flesh, Lines, NailShape } from './art/Flesh';
import { openLeftHand } from './art/handModel';
import { limbPath, nailPath, creasePath } from './art/anatomy';
import { RASG_FINGERS, KNUCKLE_Y, rasgFinger, RASG_BACK, RASG_ARM, RASG_THUMB } from './art/fist';

// Back of the hand, as if you held it up in front of you (left hand: thumb on the right).
const MODEL = openLeftHand();

function HandDrawing({ mirror, labels, colors, highlight }: { mirror: boolean; labels: Record<number | 't', string>; colors: Record<number | 't', string>; highlight?: number | 't'; title?: string }) {
  const mx = (x: number) => (mirror ? 250 - x : x);
  return (
    <svg viewBox="0 -14 250 318" aria-hidden>
      <g transform={mirror ? 'translate(250 0) scale(-1 1)' : undefined}>
        <Flesh parts={MODEL.parts}>
          <Lines d={MODEL.tendons.join(' ')} opacity={0.12} w={1.5} />
          <Lines d={MODEL.knuckles.join(' ')} opacity={0.6} w={1.4} />
          <Lines d={MODEL.creases.join(' ')} opacity={0.5} w={1.1} />
          {MODEL.nails.map((d, i) => <NailShape key={i} d={d} />)}
        </Flesh>
      </g>
      {MODEL.digits.map(dg => {
        const t = dg.nodes[dg.nodes.length - 1];
        if (!labels[dg.key]) return null;
        const isT = dg.key === 't';
        const x = isT ? t.x + 14 : t.x, y = isT ? t.y - 14 : t.y - 26;
        return <Badge key={String(dg.key)} x={mx(x)} y={y} color={colors[dg.key]} label={labels[dg.key]} r={highlight === dg.key ? 15 : 13} />;
      })}
    </svg>
  );
}

export function LeftHand({ highlight }: { highlight?: number }) {
  return (
    <figure className="hand-fig" role="img" aria-label="Left hand, back of the hand facing you: index finger is 1, middle 2, ring 3, little 4. The thumb has no number and stays behind the neck.">
      <HandDrawing mirror={false} highlight={highlight} title="Your left hand, back of the hand"
        labels={{ 1: '1', 2: '2', 3: '3', 4: '4', t: 'T' }}
        colors={{ 1: 'var(--f1)', 2: 'var(--f2)', 3: 'var(--f3)', 4: 'var(--f4)', t: 'var(--muted)' }} />
      <figcaption><strong>Left hand</strong>, back of the hand facing you (presses the strings): 1 index · 2 middle · 3 ring · 4 little. The thumb (T) stays behind the neck.</figcaption>
    </figure>
  );
}

export function RightHand({ highlight }: { highlight?: string }) {
  const map: Record<string, number | 't'> = { p: 't', i: 1, m: 2, a: 3, e: 4 };
  return (
    <figure className="hand-fig" role="img" aria-label="Right hand, back of the hand facing you: thumb is p, index i, middle m, ring a, little finger e.">
      <HandDrawing mirror highlight={highlight ? map[highlight] : undefined} title="Your right hand, back of the hand"
        labels={{ 1: 'i', 2: 'm', 3: 'a', 4: 'e', t: 'p' }}
        colors={{ 1: 'var(--ri)', 2: 'var(--rm)', 3: 'var(--ra)', 4: 'var(--re)', t: 'var(--rp)' }} />
      <figcaption><strong>Right hand</strong>, back of the hand facing you (plays the strings): p thumb · i index · m middle · a ring · e little (flamenco). The letters come from Spanish: pulgar, índice, medio, anular.</figcaption>
    </figure>
  );
}

const RASG: Record<string, { seq: string[]; label: string }> = {
  four: { seq: ['e', 'a', 'm', 'i'], label: '4-stroke rasgueado (e-a-m-i)' },
  three: { seq: ['a', 'm', 'i'], label: '3-stroke rasgueado (a-m-i)' },
  i: { seq: ['i↓', 'i↑'], label: 'Index down-up (i)' },
};

/** Rasgueado: fingers flick out one after another from a loose fist, each one striking the strings. */
export function Rasgueado({ kind = 'four', chord = 'E' }: { kind?: 'four' | 'three' | 'i'; chord?: string }) {
  const r = RASG[kind];
  const [step, setStep] = useState(-1);
  const [speed, setSpeed] = useState(1);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    let i = 0;
    const gap = 420 / speed;
    const id = setInterval(() => {
      const k = i % (r.seq.length + 2);
      if (k < r.seq.length) {
        setStep(k);
        playChord(chordById(chord), { dir: r.seq[k].includes('↑') ? 'up' : 'down', gain: 0.22, spreadMs: 6 });
      } else setStep(-1);
      i++;
    }, gap);
    return () => clearInterval(id);
  }, [running, speed, r, chord]);
  const curF = step >= 0 ? r.seq[step][0] : null;
  return (
    <figure className="rasg">
      <figcaption><strong>{r.label}</strong></figcaption>
      <svg viewBox="0 0 300 200" role="img" aria-label={`${r.label}, seen from the front of the guitar: the fingers start curled in a loose fist and flick out one after another, each striking the strings downwards.`}>
        <text x={296} y={14} fontSize={11} fill="var(--muted)" textAnchor="end">seen from the front</text>
        {/* guitar top under the strings */}
        <rect x={0} y={108} width={300} height={74} fill="var(--wood)" opacity={0.25} rx={6} />
        {[0, 1, 2, 3, 4, 5].map(i => <line key={i} x1={0} x2={300} y1={120 + i * 10} y2={120 + i * 10} stroke={curF ? 'var(--f1)' : 'var(--string)'} strokeWidth={2.6 - i * 0.3} />)}
        <text x={296} y={196} fontSize={10} fill="var(--muted)" textAnchor="end">strings (thickest at the top)</text>
        {(() => {
          const states = RASG_FINGERS.map(rf => curF === rf.f || (kind !== 'i' && step >= 0 && r.seq.slice(0, step).some(s2 => s2[0] === rf.f)));
          const skel = RASG_FINGERS.map((rf, i) => rasgFinger(rf.x, rf.len, rf.w, rf.tilt, states[i]));
          const ms = 110 / speed;
          return (
            <Flesh parts={[RASG_ARM, RASG_BACK, limbPath(RASG_THUMB, { startCap: 'round' }), ...skel.map(sk => limbPath(sk, { startCap: 'round' }))]} animateMs={ms}>
              <Lines d={RASG_FINGERS.map(rf => `M${rf.x - rf.w * 0.32} ${KNUCKLE_Y + 2} Q${rf.x} ${KNUCKLE_Y - 6} ${rf.x + rf.w * 0.32} ${KNUCKLE_Y + 2}`).join(' ')} opacity={0.6} w={1.4} />
              <NailShape d={nailPath(RASG_THUMB, 0)} />
              {skel.map((sk, i) => <g key={i} style={{ opacity: states[i] ? 1 : 0, transition: `opacity ${ms}ms` }}>
                <NailShape d={nailPath(rasgFinger(RASG_FINGERS[i].x, RASG_FINGERS[i].len, RASG_FINGERS[i].w, RASG_FINGERS[i].tilt, true), 0)} />
                <Lines d={creasePath(rasgFinger(RASG_FINGERS[i].x, RASG_FINGERS[i].len, RASG_FINGERS[i].w, RASG_FINGERS[i].tilt, true), 1, 3)} opacity={0.5} w={1.1} />
              </g>)}
              {skel.map((sk, i) => <g key={`c${i}`} style={{ opacity: states[i] ? 0 : 1, transition: `opacity ${ms}ms` }}>
                <Lines d={creasePath(sk, 1, 2)} opacity={0.5} w={1.1} />
              </g>)}
            </Flesh>
          );
        })()}
        {RASG_FINGERS.map(rf => {
          const on = curF === rf.f;
          return (
            <g key={`b${rf.f}`} style={{ transform: `scale(${on ? 1.2 : 1})`, transformOrigin: `${rf.x}px 66px`, transformBox: 'view-box', transition: `transform ${110 / speed}ms ease-out` }}>
              <Badge x={rf.x} y={66} color={`var(--r${rf.f})`} label={rf.f} r={10} />
            </g>
          );
        })}
        <Badge x={222} y={66} color="var(--rp)" label="p" r={9} />
        {curF && <text x={262} y={100} fontSize={30} fill="var(--f1)" fontWeight={800}>{r.seq[step].includes('↑') ? '↑' : '↓'}</text>}
      </svg>
      <div className="row wrap center-row">
        <button className="btn primary small" onClick={() => { setRunning(v => !v); setStep(-1); }}>{running ? '■ Stop' : '▶ Play'}</button>
        <label className="small">Speed <input type="range" min={0.5} max={3} step={0.25} value={speed} onChange={e => setSpeed(+e.target.value)} /> {speed}×</label>
      </div>
      <p className="small muted center">Seen from the front: the fingers start curled in a loose fist (thumb resting on the top string) and flick out one at a time, nail first, each one striking all the strings.</p>
    </figure>
  );
}

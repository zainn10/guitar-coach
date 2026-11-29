// Pictures of common beginner problems, each next to the fix.
// Both pictures of a pair show exactly the same view; only the mistake changes.
import { ReactNode } from 'react';
import './art.css';
import { chain, limbPath, nailPath, creasePath, Node } from './art/anatomy';
import { Flesh, Lines, NailShape } from './art/Flesh';
import {
  SceneDefs, Tag, TOP, TopBoard, TopFinger, fingerFromBelow, NeckSection, SectionHand, sideFinger, SEC, STRING_BASS, BendScene,
} from './art/scenes';
import { GuitarArt } from './Illustrations';

export const MISTAKES: Record<string, { title: string; wrong: string; right: string; view: string }> = {
  'far-from-fret': { title: 'Where to press', view: 'Looking down at the neck, as you see it while playing', wrong: 'Pressing in the middle of the gap between two frets: the string buzzes.', right: 'Fingertip just behind the fret wire: a clean note with much less pressure.' },
  'finger-flat': { title: 'Finger lying flat', view: 'Looking along the neck from the headstock end', wrong: 'The soft pad of the finger lies on the next string and mutes it.', right: 'Arch the finger so only the tip touches its own string. The next string rings underneath.' },
  thumb: { title: 'Thumb position', view: 'Looking along the neck from the headstock end', wrong: 'Thumb hooked over the top and palm squeezing the neck: the fingers flatten and the hand tires.', right: 'Thumb pad on the back of the neck, roughly behind your middle finger, with a gap under the palm.' },
  wrist: { title: 'Wrist angle', view: 'Seen from the front, left arm at the neck', wrong: 'A sharply bent wrist strains the tendons and makes reaching harder.', right: 'A gentle, relaxed curve from forearm to hand. Bring the elbow in a little.' },
  'barre-roll': { title: 'Barre finger', view: 'Looking down at the neck, as you see it while playing', wrong: 'Flat finger, away from the fret: strings in the creases of your joints go dead.', right: 'Index rolled slightly onto its bony edge, right behind the fret: every string rings.' },
  'strum-arm': { title: 'Strumming arm', view: 'Seen from the front', wrong: 'A stiff arm swinging from the shoulder: tiring and uneven.', right: 'Forearm resting on the guitar, swinging from the elbow with a loose wrist.' },
  nails: { title: 'Right-hand nails (nylon guitar)', view: 'Side view of a plucking fingertip', wrong: 'Long or jagged nails catch and click on the strings.', right: 'Short and smooth, just past the fingertip. (Flamenco players keep them a little longer.)' },
  'bend-one-finger': { title: 'Bending a string', view: 'Looking down at the neck, as you see it while playing', wrong: 'Bending with one finger on its own: it tires fast, wobbles and rarely reaches the note.', right: 'The bending finger backed up by the fingers behind it on the same string, thumb hooked over the neck for leverage.' },
};

type P = { ok: boolean; id: string };

// ---------- Where to press (looking down at the neck) ----------
function FarFromFret({ ok, id }: P) {
  const frets = [34, 172];
  const s = 3, y = TOP.strings[s]; // G string
  const tipX = ok ? 158 : 103;
  return (
    <>
      <TopBoard id={id} frets={frets} hide={[s]}>
        {ok
          ? <line x1={0} x2={220} y1={y} y2={y} stroke={STRING_BASS} strokeWidth={2} />
          : <path d={`M0 ${y} L${tipX} ${y} L${frets[1] - 14} ${y} l3 -4 l3 7 l3 -7 l3 7 l3 -4 L220 ${y}`} stroke="var(--bad)" strokeWidth={2.2} fill="none" />}
        {ok && <rect x={frets[1] - 20} y={TOP.y0} width={16} height={TOP.y1 - TOP.y0} fill="var(--ok)" opacity={0.28} />}
      </TopBoard>
      <TopFinger nodes={fingerFromBelow(tipX, y + 1, 27, 5)} />
      <Tag x={4} y={18} text="← headstock" tone="muted" anchor="start" size={10} />
      <Tag x={frets[1] + 4} y={146} text="fret wire" tone="muted" anchor="start" size={10} />
      {ok ? <Tag x={212} y={18} text="just behind the fret" tone="ok" anchor="end" /> : <><Tag x={212} y={18} text="buzz!" tone="bad" anchor="end" /><Tag x={4} y={146} text="middle of the gap" tone="bad" anchor="start" /></>}
    </>
  );
}

// ---------- Cross-section scenes (looking along the neck) ----------
const PALM_OK = 'M150 98 C168 80 198 78 216 92 L232 160 L110 160 C110 146 122 134 140 128 C147 120 147 108 150 98 Z';
const PALM_SQUEEZE = 'M138 96 C160 82 198 78 216 92 L232 160 L96 160 C96 142 110 132 122 126 C132 118 136 108 138 96 Z';
const FINGER_ARCHED = sideFinger([[184, 92], [152, 44], [111, 40], [92, 68]], 20);
const FINGER_FLAT = sideFinger([[184, 92], [146, 50], [108, 64], [86, 69]], 21);
const THUMB_BACK = chain(152, 142, [[-100, 30], [-94, 26], [-88, 22]], [27, 24, 21, 19]);
const THUMB_OVER = [{ x: 130, y: 146, w: 28 }, { x: 86, y: 140, w: 25 }, { x: 50, y: 118, w: 22 }, { x: 52, y: 78, w: 19 }];

function FingerFlat({ ok, id }: P) {
  return (
    <g transform="translate(0 -4)">
      <NeckSection id={id} mark={ok ? { 3: 'ok' } : { 3: 'bad' }} />
      <SectionHand finger={ok ? FINGER_ARCHED : FINGER_FLAT} thumb={THUMB_BACK} palm={PALM_OK} />
      {['6', '5', '4', '3', '2', '1'].map((n, i) => <text key={n} x={SEC.xs[i]} y={SEC.top + 20} fontSize={7.5} fill="#f3e6d6" textAnchor="middle" fontWeight={700}>{n}</text>)}
      {ok
        ? <><path d="M100 70 q4 -3 8 0 M98 66 q6 -5 12 0" stroke="var(--ok)" strokeWidth={1.6} fill="none" /><Tag x={44} y={30} text="3rd string rings" tone="ok" anchor="start" /><Tag x={44} y={43} text="only the tip touches" tone="muted" anchor="start" size={10} /></>
        : <><Tag x={44} y={30} text="3rd string muted" tone="bad" anchor="start" /><Tag x={44} y={43} text="flat pad lies on it" tone="muted" anchor="start" size={10} /></>}
    </g>
  );
}

function Thumb({ ok, id }: P) {
  return (
    <g transform="translate(0 -4)">
      <NeckSection id={id} />
      {ok
        ? <SectionHand finger={FINGER_ARCHED} thumb={THUMB_BACK} palm={PALM_OK} />
        : <SectionHand finger={FINGER_FLAT} thumb={THUMB_OVER} palm={PALM_SQUEEZE} />}
      {ok
        ? <><path d="M127 117 L135 125" stroke="var(--ok)" strokeWidth={2} markerStart={`url(#${id}-ok)`} markerEnd={`url(#${id}-ok)`} /><Tag x={44} y={30} text="gap under the palm" tone="ok" anchor="start" /><Tag x={44} y={43} text="thumb on the back" tone="ok" anchor="start" size={10.5} /></>
        : <><circle cx={129} cy={116} r={12} fill="none" stroke="var(--bad)" strokeWidth={2} strokeDasharray="4 3" /><Tag x={44} y={30} text="thumb over the top" tone="bad" anchor="start" /><Tag x={44} y={43} text="palm squeezes the neck" tone="bad" anchor="start" size={10.5} /></>}
    </g>
  );
}

// ---------- Wrist (seen from the front) ----------
function Wrist({ ok, id }: P) {
  // the neck runs left-right (headstock off to the right), thin string at the bottom;
  // the hand comes from below, fingers curling up onto the fingerboard, the forearm going down to the elbow.
  const boardY = 34, boardH = 40;
  const fingers = [
    { x: 98, len: 46 }, { x: 118, len: 52 }, { x: 138, len: 50 }, { x: 158, len: 42 },
  ];
  const knY = 98;
  const fingerNodes = fingers.map((f, i) => chain(f.x, knY, [[4 - i * 2, f.len * 0.5], [-8 - i * 3, f.len * 0.3], [-30, f.len * 0.2]], [18, 17, 15.5, 14]));
  const hand = 'M90 100 C88 90 98 86 112 86 L158 88 C170 89 174 98 170 110 C166 122 154 132 146 142 L112 142 C102 130 92 114 90 100 Z';
  const arm = ok
    ? limbPath([{ x: 130, y: 130, w: 36 }, { x: 104, y: 170, w: 38 }, { x: 80, y: 206, w: 44 }])
    : limbPath([{ x: 120, y: 132, w: 34 }, { x: 84, y: 140, w: 36 }, { x: 0, y: 150, w: 44 }]);
  const sleeve = ok ? limbPath([{ x: 98, y: 178, w: 46 }, { x: 70, y: 220, w: 50 }], { startCap: 'flat', endCap: 'flat' }) : limbPath([{ x: 56, y: 145, w: 46 }, { x: -10, y: 152, w: 50 }], { startCap: 'flat', endCap: 'flat' });
  const strY = (i: number) => boardY + 5 + i * 6;
  return (
    <>
      <g transform="translate(0 -24)">
      <rect x={30} y={boardY - 4} width={190} height={boardH + 8} fill="#5b3a22" rx={3} />
      <rect x={30} y={boardY} width={190} height={boardH} fill={`url(#${id}-board)`} />
      {[60, 112, 160, 204].map(x => <rect key={x} x={x - 2} y={boardY} width={4} height={boardH} fill={`url(#${id}-fret)`} />)}
      {[0, 1, 2, 3, 4, 5].map(i => <line key={i} x1={30} x2={220} y1={strY(i)} y2={strY(i)} stroke={i < 3 ? '#cfc8bb' : '#f3efe6'} strokeWidth={2.2 - i * 0.25} />)}
      <Flesh parts={[arm, hand, ...fingerNodes.map(n => limbPath(n, { startCap: 'round' }))]}>
        {fingerNodes.map((n, i) => <Lines key={i} d={creasePath(n, 1, 2)} opacity={0.5} />)}
        {fingerNodes.map((n, i) => <NailShape key={`n${i}`} d={nailPath(n, 0)} />)}
        <Lines d={fingers.map(f => `M${f.x - 6} ${knY + 4} q6 -4 12 0`).join(' ')} opacity={0.55} />
      </Flesh>
      <Flesh parts={[sleeve]} fill="#5b7fa3" edge="#34506b" outline={1.6} />
      </g>
      {ok
        ? <><path d="M150 94 Q110 141 76 182" stroke="var(--ok)" strokeWidth={2.2} fill="none" strokeDasharray="5 4" /><Tag x={214} y={140} text="gentle, almost straight" tone="ok" anchor="end" /></>
        : <><circle cx={112} cy={110} r={17} fill="none" stroke="var(--bad)" strokeWidth={2.2} strokeDasharray="4 3" /><Tag x={214} y={140} text="sharp bend at the wrist" tone="bad" anchor="end" /></>}
      <Tag x={214} y={64} text="neck →" tone="muted" anchor="end" size={10} />
    </>
  );
}

// ---------- Barre (looking down at the neck) ----------
function Barre({ ok, id }: P) {
  const fret = 160;
  const fx = ok ? 147 : 104;
  const w = ok ? 22 : 28;
  // the index lies across all six strings: knuckle below the thin string, tip just past the thick one
  const tipY = ok ? 22 : 16;
  const nodes: Node[] = [
    { x: fx + 3, y: 190, w: w * 1.04 },
    { x: fx + 1, y: tipY + 72, w },
    { x: fx, y: tipY + 34, w: w * 0.95 },
    { x: fx - 1, y: tipY, w: w * 0.88 },
  ];
  const dead = ok ? [] : [1, 3];
  return (
    <>
      <TopBoard id={id} frets={[40, fret]} stringColor={Object.fromEntries(dead.map(i => [i, 'var(--bad)']))} />
      <Flesh parts={[limbPath(nodes)]}>
        {ok ? <>
          <Lines d={creasePath(nodes, 1, 3)} opacity={0.65} w={1.3} />
          <Lines d={creasePath(nodes, 2, 2)} opacity={0.65} w={1.3} />
        </> : <path d={`${creasePath(nodes, 1, 3)} ${creasePath(nodes, 2, 2)}`} stroke="var(--bad)" strokeWidth={1.5} fill="none" opacity={0.9} />}
        <NailShape d={nailPath(nodes, 0)} />
        {ok && <path d={`M${fx + w * 0.42} ${tipY + 6} L${fx + w * 0.46} 150`} stroke="#fff" strokeWidth={2} opacity={0.55} strokeLinecap="round" />}
      </Flesh>
      {ok
        ? <><Tag x={4} y={18} text="all six ring" tone="ok" anchor="start" /><Tag x={214} y={146} text="rolled onto its edge" tone="ok" anchor="end" size={10.5} /></>
        : <>{dead.map(i => <Tag key={i} x={30} y={TOP.strings[i] + 4} text="dead" tone="bad" anchor="middle" size={10.5} />)}<Tag x={214} y={18} text="joint creases on strings" tone="bad" anchor="end" size={10.5} /><Tag x={4} y={146} text="far from the fret" tone="bad" anchor="start" size={10.5} /></>}
      
    </>
  );
}

// ---------- Strumming arm (seen from the front) ----------
function StrumArm({ ok, id }: P) {
  // guitar seen from the front: body on the left, neck going off to the right and slightly up
  const g = 'translate(70 106) rotate(-12) scale(-0.34 0.34) translate(-547 -150)';
  // good: elbow bent, forearm lying over the top edge of the guitar. bad: a straight, stiff arm held off the guitar.
  const pts = ok
    ? [{ x: 4, y: -24, w: 34 }, { x: 18, y: 50, w: 29 }, { x: 52, y: 74, w: 25 }, { x: 84, y: 94, w: 20 }]
    : [{ x: 40, y: -24, w: 34 }, { x: 52, y: 14, w: 30 }, { x: 68, y: 54, w: 25 }, { x: 84, y: 94, w: 20 }];
  const wrist = { x: 84, y: 94 };
  const arm = limbPath(pts, { endCap: 'round' });
  const sleeve = limbPath([{ ...pts[0], w: pts[0].w + 8 }, { x: pts[0].x + (pts[1].x - pts[0].x) * 0.55, y: pts[0].y + (pts[1].y - pts[0].y) * 0.55, w: pts[0].w + 6 }], { endCap: 'flat' });
  const fist = `M${wrist.x - 12} ${wrist.y - 8} C${wrist.x - 4} ${wrist.y - 16} ${wrist.x + 14} ${wrist.y - 12} ${wrist.x + 16} ${wrist.y} C${wrist.x + 18} ${wrist.y + 12} ${wrist.x + 8} ${wrist.y + 20} ${wrist.x - 2} ${wrist.y + 18} C${wrist.x - 12} ${wrist.y + 16} ${wrist.x - 18} ${wrist.y + 4} ${wrist.x - 12} ${wrist.y - 8} Z`;
  const thumb = chain(wrist.x + 8, wrist.y - 6, [[120, 10], [140, 9]], [10, 9, 8]);
  return (
    <>
      <g transform={g}><GuitarArt id={`${id}-g`} shadow={false} /></g>
      <Flesh parts={[arm, fist, limbPath(thumb, { startCap: 'round' })]} outline={2}>
        <Lines d={`M${wrist.x - 8} ${wrist.y + 10} q4 3 8 0 M${wrist.x} ${wrist.y + 12} q4 3 8 0`} opacity={0.6} />
        {ok && <Lines d="M12 46 q6 6 14 4" opacity={0.6} />}
      </Flesh>
      <Flesh parts={[sleeve]} fill="#5b7fa3" edge="#34506b" outline={1.6} />
      {ok ? (
        <>
          <circle cx={20} cy={52} r={11} fill="none" stroke="var(--ok)" strokeWidth={2.2} strokeDasharray="3 3" />
          <path d={`M${wrist.x + 26} ${wrist.y - 14} q8 14 0 28`} stroke="var(--ok)" strokeWidth={2.4} fill="none" markerStart={`url(#${id}-ok)`} markerEnd={`url(#${id}-ok)`} />
          <Tag x={36} y={30} text="elbow = hinge" tone="ok" anchor="start" size={10.5} />
          <Tag x={4} y={146} text="small swing from the elbow" tone="ok" anchor="start" />
          <Tag x={214} y={20} text="forearm rests on the guitar" tone="muted" anchor="end" size={10} />
        </>
      ) : (
        <>
          <circle cx={44} cy={6} r={12} fill="none" stroke="var(--bad)" strokeWidth={2.2} strokeDasharray="3 3" />
          <path d={`M${wrist.x + 44} ${wrist.y - 62} Q${wrist.x + 70} ${wrist.y} ${wrist.x + 44} ${wrist.y + 44}`} stroke="var(--bad)" strokeWidth={2.4} fill="none" markerStart={`url(#${id}-bad)`} markerEnd={`url(#${id}-bad)`} />
          <Tag x={60} y={14} text="hinge at the shoulder" tone="bad" anchor="start" size={10.5} />
          <Tag x={4} y={146} text="big, stiff swing" tone="bad" anchor="start" />
          <Tag x={214} y={146} text="arm held off the guitar" tone="muted" anchor="end" size={10} />
        </>
      )}
    </>
  );
}

// ---------- Nails (side view of a fingertip) ----------
function Nails({ ok, id }: P) {
  // a right-hand finger seen from the side, coming in from the upper left, about to pluck a string
  const nodes = sideFinger([[-10, 18], [68, 46], [118, 74], [146, 104]], 34);
  const tip = nodes[3];
  const dir = { x: (tip.x - nodes[2].x), y: (tip.y - nodes[2].y) };
  const l = Math.hypot(dir.x, dir.y); dir.x /= l; dir.y /= l;
  const nrm = { x: dir.y, y: -dir.x }; // towards the back of the finger (up/right)
  const P = (along: number, across: number) => `${(tip.x + dir.x * along + nrm.x * across).toFixed(1)} ${(tip.y + dir.y * along + nrm.y * across).toFixed(1)}`;
  const w = tip.w / 2;
  const longNail = `M${P(-30, w + 0.5)} Q${P(-6, w + 3)} ${P(26, w * 0.7)} L${P(30, w * 0.45)} L${P(24, w * 0.3)} L${P(29, w * 0.1)} L${P(22, -w * 0.05)} Q${P(4, w * 0.25)} ${P(-26, w * 0.55)} Z`;
  return (
    <>
      <circle cx={162} cy={128} r={7} fill={`url(#${id}-str)`} stroke="#6f6a62" strokeWidth={0.8} />
      <line x1={162} x2={162} y1={136} y2={150} stroke="var(--muted)" strokeWidth={1} opacity={0.5} />
      <Tag x={176} y={146} text="string" tone="muted" anchor="start" size={10} />
      <Flesh parts={[limbPath(nodes)]}>
        <Lines d={creasePath(nodes, 1, 2)} opacity={0.5} />
        <Lines d={creasePath(nodes, 2, 2)} opacity={0.5} />
        {ok ? <NailShape d={nailPath(nodes, 1, 2)} /> : <NailShape d={longNail} bad />}
      </Flesh>
      {ok
        ? <><Tag x={214} y={30} text="short & smooth" tone="ok" anchor="end" /><Tag x={214} y={44} text="1–2 mm past the tip" tone="muted" anchor="end" size={10} /></>
        : <><Tag x={214} y={30} text="long & jagged" tone="bad" anchor="end" /><Tag x={214} y={44} text="catches and clicks" tone="muted" anchor="end" size={10} /></>}
    </>
  );
}

// ---------- Bending (looking down at the neck) ----------
function BendOneFinger({ ok, id }: P) {
  return (
    <>
      <BendScene id={id} lift={ok ? 16 : 7} together={ok} thumb={ok} />
      {ok
        ? <><Tag x={4} y={18} text="fingers 1 + 2 + 3 push together" tone="ok" anchor="start" size={10.5} /><Tag x={177} y={46} text="thumb" tone="light" anchor="end" size={9.5} /></>
        : <><Tag x={214} y={18} text="one finger alone" tone="bad" anchor="end" /><Tag x={4} y={18} text="falls short of the note" tone="muted" anchor="start" size={10} /></>}
    </>
  );
}

const DRAW: Record<string, (p: P) => ReactNode> = {
  'far-from-fret': FarFromFret, 'finger-flat': FingerFlat, thumb: Thumb, wrist: Wrist, 'barre-roll': Barre, 'strum-arm': StrumArm, nails: Nails, 'bend-one-finger': BendOneFinger,
};

// the cross-section scenes are drawn smaller, so zoom in on them (same 220:152 shape)
const VIEW: Record<string, string> = { 'finger-flat': '40 16 190 131', thumb: '40 16 190 131' };

function Panel({ ok, id, text }: { ok: boolean; id: string; text: string }) {
  const D = DRAW[id];
  const sid = `mk-${id}-${ok ? 'ok' : 'bad'}`;
  return (
    <div className={`mk-panel ${ok ? 'ok' : 'bad'}`}>
      <div className="mk-badge" aria-hidden>{ok ? '✓' : '✕'}</div>
      <svg viewBox={VIEW[id] ?? '0 0 220 152'} aria-hidden className="mk-art">
        <SceneDefs id={sid} />
        <D ok={ok} id={sid} />
      </svg>
      <p><strong>{ok ? 'Do this' : 'Not this'}:</strong> {text}</p>
    </div>
  );
}

export function MistakeVisual({ id }: { id: string }) {
  const m = MISTAKES[id];
  if (!m) return null;
  return (
    <figure className="mistake">
      <figcaption>{m.title} <span className="muted small">· {m.view}</span></figcaption>
      <div className="mk-pair">
        <Panel ok={false} id={id} text={m.wrong} />
        <Panel ok id={id} text={m.right} />
      </div>
    </figure>
  );
}

// Reusable drawn scenes, all in the same method-book style, so every "Not this / Do this" pair
// shows exactly the same view with only the mistake changed.
import { ReactNode } from 'react';
import { chain, limbPath, nailPath, creasePath, Node } from './anatomy';
import { Flesh, Lines, NailShape } from './Flesh';

export const WOOD_DARK = '#2e1e13';
export const STRING_BASS = '#cfc8bb';
export const STRING_TREBLE = '#f3efe6';

/** Shared gradients for wood and metal. Put once in each <svg>. */
export const SceneDefs = ({ id }: { id: string }) => (
  <defs>
    <linearGradient id={`${id}-board`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b281a" /><stop offset="1" stopColor="#24170e" /></linearGradient>
    <linearGradient id={`${id}-fret`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8f8f8f" /><stop offset="0.5" stopColor="#f4f4f4" /><stop offset="1" stopColor="#9a9a9a" /></linearGradient>
    <linearGradient id={`${id}-neck`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a8724a" /><stop offset="1" stopColor="#6e4325" /></linearGradient>
    <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#efd3a0" /><stop offset="1" stopColor="#d4a462" /></linearGradient>
    <radialGradient id={`${id}-str`} cx="0.35" cy="0.35" r="0.7"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#a09a90" /></radialGradient>
    <marker id={`${id}-ok`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--ok)" /></marker>
    <marker id={`${id}-bad`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--bad)" /></marker>
    <marker id={`${id}-info`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--f2)" /></marker>
  </defs>
);

/** Labels with a halo so they stay readable over wood, skin and strings, in light and dark mode. */
export function Tag({ x, y, text, tone = 'info', anchor = 'middle', size = 11.5 }: { x: number; y: number; text: string; tone?: 'ok' | 'bad' | 'info' | 'muted' | 'light'; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  const fill = tone === 'ok' ? 'var(--ok)' : tone === 'bad' ? 'var(--bad)' : tone === 'muted' ? 'var(--muted)' : tone === 'light' ? '#f3efe6' : 'var(--fg)';
  const halo = tone === 'light' ? 'rgba(0,0,0,.55)' : 'var(--mk-halo, var(--bg))';
  return <text x={x} y={y} fontSize={size} fontWeight={tone === 'muted' || tone === 'light' ? 600 : 800} fill={fill} textAnchor={anchor}
    stroke={halo} strokeWidth={3.5} strokeLinejoin="round" paintOrder="stroke">{text}</text>;
}

// ---------- Looking down at the neck (the player's own view) ----------
// Strings run left-right, thickest (6th) at the top, the headstock off to the left.
// Fingers come up from the bottom edge (they reach round the thin-string side of the neck).

export const TOP = { y0: 26, y1: 128, strings: [36, 54, 72, 90, 108, 124] };

/** A fretting finger seen from above: comes from below, the tip pressing at (tx, ty). */
export function fingerFromBelow(tx: number, ty: number, w = 28, lean = 6, reach = 1): Node[] {
  return [
    { x: tx + lean * 1.5, y: ty + 150 * reach, w: w * 1.02 },
    { x: tx + lean, y: ty + 64 * reach, w: w },
    { x: tx + lean * 0.4, y: ty + 28 * reach, w: w * 0.94 },
    { x: tx, y: ty, w: w * 0.86 },
  ];
}

export function TopFinger({ nodes, label, color, labelAt = 0.55 }: { nodes: Node[]; label?: string; color?: string; labelAt?: number }) {
  // label sits on the middle segment
  const a = nodes[1], b = nodes[2];
  const lx = a.x + (b.x - a.x) * labelAt, ly = b.y + 8;
  return (
    <g>
      <Flesh parts={[limbPath(nodes)]}>
        <Lines d={creasePath(nodes, 1, 3)} opacity={0.5} />
        <Lines d={creasePath(nodes, 2, 2)} opacity={0.5} />
        <NailShape d={nailPath(nodes, 0)} />
      </Flesh>
      {label && <g><circle cx={lx} cy={ly} r={9.5} fill={color} stroke="var(--bg)" strokeWidth={1.8} /><text x={lx} y={ly + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill="#fff">{label}</text></g>}
    </g>
  );
}

/** Fingerboard seen from above. frets: x positions of fret wires. stringColor: per-string colour override. */
export function TopBoard({ id, frets, stringColor = {}, hide = [], width = 220, children }: { id: string; frets: number[]; stringColor?: Record<number, string>; hide?: number[]; width?: number; children?: ReactNode }) {
  return (
    <g>
      <rect x={0} y={TOP.y0} width={width} height={TOP.y1 - TOP.y0} fill={`url(#${id}-board)`} />
      {frets.map(x => <rect key={x} x={x - 2.5} y={TOP.y0} width={5} height={TOP.y1 - TOP.y0} fill={`url(#${id}-fret)`} />)}
      {TOP.strings.map((y, i) => hide.includes(i) ? null : <line key={i} x1={0} x2={width} y1={y} y2={y} stroke={stringColor[i] ?? (i < 3 ? STRING_BASS : STRING_TREBLE)} strokeWidth={stringColor[i] ? 2.6 : 2.8 - i * 0.32} />)}
      {children}
    </g>
  );
}

// ---------- Looking along the neck from the headstock (cross-section) ----------
// Fingerboard on top with the six strings as dots (6th on the left), the rounded back of the neck below.
// The hand comes round from the right (the thin-string side): palm under the neck, thumb on the back.

export const SEC = { top: 84, xs: [64, 76, 88, 100, 112, 124], left: 54, right: 134 };
export const secStringY = (i: number) => SEC.top - 4 - Math.sin(((i + 0.5) / 6) * Math.PI) * 1.5;

export function NeckSection({ id, mark = {} }: { id: string; mark?: Record<number, 'bad' | 'ok'> }) {
  const { top, left, right } = SEC;
  const neck = `M${left} ${top} C${left - 2} ${top + 24} ${left + 14} ${top + 42} ${(left + right) / 2} ${top + 44} C${right - 14} ${top + 42} ${right + 2} ${top + 24} ${right} ${top} Z`;
  return (
    <g>
      <path d={neck} fill={`url(#${id}-neck)`} stroke="#4a2c17" strokeWidth={1.4} />
      <path d={`M${left - 2} ${top + 1} Q${(left + right) / 2} ${top - 5} ${right + 2} ${top + 1} L${right + 1} ${top + 8} Q${(left + right) / 2} ${top + 3} ${left - 1} ${top + 8} Z`} fill={WOOD_DARK} />
      {SEC.xs.map((x, i) => {
        const r = 4.3 - i * 0.42;
        const c = mark[i] === 'bad' ? 'var(--bad)' : mark[i] === 'ok' ? 'var(--ok)' : `url(#${id}-str)`;
        return <circle key={i} cx={x} cy={secStringY(i) - r + 2} r={r} fill={c} stroke="#6f6a62" strokeWidth={0.6} />;
      })}
    </g>
  );
}

/** Index finger seen from the side, from the knuckle (mcp) through the middle and end joints to the tip. */
export function sideFinger(pts: [number, number][], w = 19): Node[] {
  const ws = [w * 1.05, w, w * 0.92, w * 0.84];
  return pts.map(([x, y], i) => ({ x, y, w: ws[i] }));
}

/** The hand under the neck (cross-section view): palm, thumb and one fretting finger. */
export function SectionHand({ finger, thumb, palm, nailSide = 1 }: { finger: Node[]; thumb: Node[]; palm: string; nailSide?: 1 | -1 }) {
  return (
    <Flesh parts={[palm, limbPath(thumb, { startCap: 'round' }), limbPath(finger, { startCap: 'round' })]}>
      <Lines d={creasePath(finger, 1, 2)} opacity={0.5} />
      <Lines d={creasePath(finger, 2, 2)} opacity={0.5} />
      <NailShape d={nailPath(finger, nailSide)} />
      <Lines d={creasePath(thumb, 2, 2)} opacity={0.45} />
      <NailShape d={nailPath(thumb, -1)} />
    </Flesh>
  );
}

export const BEND_FRETS = [30, 86, 140, 192];
/** Fingers 1-2-3 behind each other on the 3rd string (or the ring finger alone), pushing it towards the thicker strings. */
export function BendScene({ id, lift, together, thumb, width = 220 }: { id: string; lift: number; together: boolean; thumb: boolean; width?: number }) {
  const s = 3, y = TOP.strings[s];
  const tips = [{ n: '1', x: 20, c: 'var(--f1)' }, { n: '2', x: 76, c: 'var(--f2)' }, { n: '3', x: 130, c: 'var(--f3)' }];
  const yAt = (i: number) => y - lift * (0.55 + i * 0.22);
  const bent = `M0 ${y - lift * 0.3} L${tips[2].x} ${y - lift} L${width} ${y - lift * 0.45}`;
  return (
    <>
      <TopBoard id={id} frets={BEND_FRETS} hide={[s]} width={width}>
        <line x1={0} x2={width} y1={y} y2={y} stroke="#f3efe6" strokeWidth={1.2} strokeDasharray="3 4" opacity={0.55} />
        <path d={bent} stroke="var(--f1)" strokeWidth={2.4} fill="none" />
      </TopBoard>
      {thumb && (() => {
        const t: Node[] = [{ x: width - 26, y: -14, w: 30 }, { x: width - 32, y: 8, w: 27 }, { x: width - 38, y: 28, w: 24 }];
        return <Flesh parts={[limbPath(t)]}><NailShape d={nailPath(t, 0)} /><Lines d={creasePath(t, 1, 2)} opacity={0.5} /></Flesh>;
      })()}
      {tips.map((t, i) => {
        if (!together && i < 2) {
          // lifted off the string, hovering below the neck
          const n = fingerFromBelow(t.x + 4, TOP.y1 + 12, 26, 4, 0.8);
          return <TopFinger key={t.n} nodes={n} />;
        }
        return <TopFinger key={t.n} nodes={fingerFromBelow(t.x, (together ? yAt(i) : y - lift * 0.6) + 2, 27, 5)} label={t.n} color={t.c} />;
      })}
      <path d={`M${tips[2].x + 34} ${y + 8} L${tips[2].x + 34} ${y - Math.max(lift, 10) - 12}`} stroke="var(--f2)" strokeWidth={3} markerEnd={`url(#${id}-info)`} />
    </>
  );
}


export { chain };

// Draws skin parts as ONE silhouette: every outline first, then every fill on top,
// so overlapping fingers, palm and arm merge cleanly. Details (nails, creases) go on top.
import { ReactNode } from 'react';

export function Flesh({ parts, outline = 2.4, children, fill = 'var(--skin)', edge = 'var(--skin-edge)', animateMs }: { parts: string[]; outline?: number; children?: ReactNode; fill?: string; edge?: string;
  /** morph between shapes (same number of points) over this many ms, where the browser supports it */
  animateMs?: number }) {
  const st = (d: string) => (animateMs ? ({ d: `path("${d}")`, transition: `d ${animateMs}ms ease-out` } as React.CSSProperties) : undefined);
  return (
    <g>
      {parts.map((d, i) => <path key={`o${i}`} d={d} style={st(d)} fill={edge} stroke={edge} strokeWidth={outline * 2} strokeLinejoin="round" />)}
      {parts.map((d, i) => <path key={`f${i}`} d={d} style={st(d)} fill={fill} />)}
      {children}
    </g>
  );
}

/** Thin skin-detail lines (creases, knuckles, tendons). */
export const Lines = ({ d, opacity = 0.55, w = 1.2 }: { d: string; opacity?: number; w?: number }) =>
  <path d={d} fill="none" stroke="var(--skin-edge)" strokeWidth={w} strokeLinecap="round" opacity={opacity} />;

/** A fingernail. */
export const NailShape = ({ d, bad }: { d: string; bad?: boolean }) =>
  <path d={d} fill="var(--nail)" stroke={bad ? 'var(--bad)' : 'var(--skin-edge)'} strokeWidth={bad ? 1.6 : 0.9} strokeLinejoin="round" />;

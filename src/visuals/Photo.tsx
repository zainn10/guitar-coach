// A real photograph with labels and arrows drawn on top, plus the credit its licence asks for.
// Photos live in src/assets/photos and are built into the app file (nothing loads from the internet).
import { ReactNode } from 'react';
import './art.css';

export interface PhotoCredit { title: string; author: string; licence: string; licenceUrl: string; source: string; changes?: string }

/** Every photo used in the app, for the "Picture credits" list. */
export const PHOTO_CREDITS: PhotoCredit[] = [
  {
    title: 'Classical Guitar two views (front view; cropped and turned on its side)',
    author: 'Martin Möller', licence: 'CC BY-SA 2.0 DE', licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0/de/deed.en',
    source: 'https://commons.wikimedia.org/wiki/File:Classical_Guitar_two_views.jpg', changes: 'cropped, rotated, labels added',
  },
  {
    title: 'Postura chitarra classica - classical guitar posture',
    author: 'ljguitar', licence: 'CC BY 2.0', licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Postura_chitarra_classica_-_classical_guitar_posture.jpg', changes: 'labels added',
  },
];

export const creditFor = (sourceSuffix: string) => PHOTO_CREDITS.find(c => c.source.endsWith(sourceSuffix))!;

export interface Callout {
  /** where the arrow points, in the photo's own pixel coordinates */
  at: [number, number];
  /** where the label sits */
  label: [number, number];
  text: string;
  anchor?: 'start' | 'middle' | 'end';
  tone?: 'ok' | 'bad' | 'info';
}

export function PhotoFigure({ src, width, height, alt, callouts = [], credit, caption, children, crop, fontSize, className, view }: {
  src: string; width: number; height: number; alt: string; callouts?: Callout[]; credit: PhotoCredit; caption?: ReactNode; children?: ReactNode;
  /** show only part of the photo, or extend the canvas around it: [x, y, w, h] in photo pixels */
  crop?: [number, number, number, number];
  fontSize?: number; className?: string;
  /** short note on the viewpoint, shown at the top left (e.g. "seen from the front") */
  view?: string;
}) {
  const [cx, cy, cw, ch] = crop ?? [0, 0, width, height];
  const fs = fontSize ?? cw / 34;
  return (
    <figure className={`photo-figure ${className ?? ''}`}>
      <svg viewBox={`${cx} ${cy} ${cw} ${ch}`} role="img" aria-label={alt}>
        <rect x={cx} y={cy} width={cw} height={ch} fill="#fff" />
        <image href={src} x={0} y={0} width={width} height={height} />
        {view && <text x={cx + fs * 0.5} y={cy + fs * 1.2} fontSize={fs * 0.8} fill="#5b6472" fontStyle="italic">{view}</text>}
        {callouts.map((c, i) => {
          const color = c.tone === 'bad' ? '#c62828' : c.tone === 'ok' ? '#15803d' : '#1d2433';
          const dx = c.at[0] - c.label[0], dy = c.at[1] - (c.label[1] - fs * 0.35);
          const len = Math.hypot(dx, dy) || 1;
          // start the line just outside the text, not on top of it
          const sx = c.label[0] + (dx / len) * fs * 0.2, sy = c.label[1] - fs * 0.35 + (dy / len) * fs * 0.75;
          return (
            <g key={i}>
              <line x1={sx} y1={sy} x2={c.at[0]} y2={c.at[1]} stroke="#fff" strokeWidth={fs * 0.26} strokeLinecap="round" />
              <line x1={sx} y1={sy} x2={c.at[0]} y2={c.at[1]} stroke={color} strokeWidth={fs * 0.11} strokeLinecap="round" />
              <circle cx={c.at[0]} cy={c.at[1]} r={fs * 0.3} fill={color} stroke="#fff" strokeWidth={fs * 0.1} />
              <text x={c.label[0]} y={c.label[1]} fontSize={fs} fontWeight={700} textAnchor={c.anchor ?? 'middle'} fill={color}
                stroke="#fff" strokeWidth={fs * 0.3} strokeLinejoin="round" paintOrder="stroke">
                {c.text.split('\n').map((t, k) => <tspan key={k} x={c.label[0]} dy={k ? fs * 1.15 : 0}>{t}</tspan>)}
              </text>
            </g>
          );
        })}
        {children}
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
      <p className="photo-credit">Photo: {credit.author}, <a href={credit.licenceUrl} target="_blank" rel="noreferrer noopener">{credit.licence}</a>, via <a href={credit.source} target="_blank" rel="noreferrer noopener">Wikimedia Commons</a>{credit.changes ? ` (${credit.changes})` : ''}</p>
    </figure>
  );
}

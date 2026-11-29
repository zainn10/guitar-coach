// A real photograph with labels and arrows drawn on top, plus the credit its licence asks for.
// Photos live in src/assets/photos and are built into the app file (nothing loads from the internet).
import { ReactNode } from 'react';

export interface PhotoCredit { author: string; licence: string; licenceUrl: string; source: string }

export interface Callout {
  /** where the arrow points, in the photo's own pixel coordinates */
  at: [number, number];
  /** where the label sits */
  label: [number, number];
  text: string;
  anchor?: 'start' | 'middle' | 'end';
  tone?: 'ok' | 'bad' | 'info';
}

export function PhotoFigure({ src, width, height, alt, callouts = [], credit, caption, children, crop }: {
  src: string; width: number; height: number; alt: string; callouts?: Callout[]; credit: PhotoCredit; caption?: ReactNode; children?: ReactNode;
  /** show only part of the photo: [x, y, w, h] in photo pixels */
  crop?: [number, number, number, number];
}) {
  const [cx, cy, cw, ch] = crop ?? [0, 0, width, height];
  return (
    <figure className="photo-figure">
      <svg viewBox={`${cx} ${cy} ${cw} ${ch}`} role="img" aria-label={alt}>
        <image href={src} x={0} y={0} width={width} height={height} />
        {callouts.map((c, i) => {
          const color = c.tone === 'bad' ? 'var(--bad)' : c.tone === 'ok' ? 'var(--ok)' : '#1d2433';
          const fs = cw / 34;
          return (
            <g key={i}>
              <line x1={c.label[0]} y1={c.label[1] - fs * 0.35} x2={c.at[0]} y2={c.at[1]} stroke="#fff" strokeWidth={fs * 0.28} strokeLinecap="round" />
              <line x1={c.label[0]} y1={c.label[1] - fs * 0.35} x2={c.at[0]} y2={c.at[1]} stroke={color} strokeWidth={fs * 0.12} strokeLinecap="round" />
              <circle cx={c.at[0]} cy={c.at[1]} r={fs * 0.32} fill={color} stroke="#fff" strokeWidth={fs * 0.1} />
              <text x={c.label[0]} y={c.label[1]} fontSize={fs} fontWeight={700} textAnchor={c.anchor ?? 'middle'} fill={color}
                stroke="#fff" strokeWidth={fs * 0.28} strokeLinejoin="round" paintOrder="stroke">{c.text}</text>
            </g>
          );
        })}
        {children}
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
      <p className="photo-credit">Photo: {credit.author}, <a href={credit.licenceUrl} target="_blank" rel="noreferrer noopener">{credit.licence}</a>, via <a href={credit.source} target="_blank" rel="noreferrer noopener">Wikimedia Commons</a></p>
    </figure>
  );
}

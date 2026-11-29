// ::staff: standard music notation for guitar (treble clef, written an octave above sounding).
// Draws clef, key and time signature, noteheads, stems (voice 1 up, voice 2 down), flags, rests,
// ledger lines, accidentals (only where the key signature doesn't already give them), dots and
// bar lines, wrapping onto several lines. "Play" sounds each note and lights it up as it plays.
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseStaff, soundingMidi, timeBeats, LETTERS, type StaffNote } from './staffParse';
import { playNote } from '../audio/sounds';

const SP = 10;                 // gap between staff lines
const W = 700;                 // width of one line of music
const HEAD_RX = 6, HEAD_RY = 4.3;
const STEM = 34;

const KEYS: Record<string, { acc: '#' | 'b'; n: number }> = {
  C: { acc: '#', n: 0 }, Am: { acc: '#', n: 0 },
  G: { acc: '#', n: 1 }, Em: { acc: '#', n: 1 },
  D: { acc: '#', n: 2 }, Bm: { acc: '#', n: 2 },
  A: { acc: '#', n: 3 }, 'F#m': { acc: '#', n: 3 },
  E: { acc: '#', n: 4 }, 'C#m': { acc: '#', n: 4 },
  F: { acc: 'b', n: 1 }, Dm: { acc: 'b', n: 1 },
  Bb: { acc: 'b', n: 2 }, Gm: { acc: 'b', n: 2 },
};
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
// staff positions (steps above the bottom line E4) used to draw key signatures in treble clef
const SHARP_POS = [8, 5, 9, 6, 3, 7, 4];
const FLAT_POS = [4, 7, 3, 6, 2, 5, 1];

/** Steps above the bottom line (E4 = 0, F4 = 1, ... F5 = 8 top line). */
const stepPos = (n: StaffNote) => n.octave * 7 + LETTERS.indexOf(n.letter) - (4 * 7 + 2);

function keyAccMap(key: string): Record<string, '#' | 'b'> {
  const k = KEYS[key] ?? KEYS.C;
  const order = k.acc === '#' ? SHARP_ORDER : FLAT_ORDER;
  return Object.fromEntries(order.slice(0, k.n).map(l => [l, k.acc]));
}

interface Placed { voice: number; note: StaffNote; x: number; ev: number; showAcc: '' | '#' | 'b' | 'n'; midi: number }
interface BarLayout { width: number; items: Placed[]; onsetX: number[] }

export function StaffView({ text, time = '4/4', keySig = 'C', bpm = 60, title }: { text: string; time?: string; keySig?: string; bpm?: number; title?: string }) {
  const parsed = useMemo(() => parseStaff(text, time), [text, time]);
  const keyAcc = useMemo(() => keyAccMap(keySig), [keySig]);
  const key = KEYS[keySig] ?? KEYS.C;
  const perBar = timeBeats(time);
  const twoVoices = parsed.voices.length > 1;

  // ---- events (onsets in time, across both voices) and bar layouts ----
  const { bars, events } = useMemo(() => {
    const events: { t: number; midis: number[]; dur: number }[] = [];
    const bars: BarLayout[] = [];
    const nBars = Math.max(0, ...parsed.voices.map(v => v.bars.length));
    for (let b = 0; b < nBars; b++) {
      const perVoice = parsed.voices.map(v => {
        let t = 0;
        return (v.bars[b]?.notes ?? []).map(n => { const o = { n, t }; t += n.beats; return o; });
      });
      const onsets = [...new Set(perVoice.flat().map(o => Math.round(o.t * 1000) / 1000))].sort((a, c) => a - c);
      // horizontal spacing: grows with the time to the next onset, never cramped
      const onsetX: number[] = [];
      let x = 14;
      onsets.forEach((t, i) => {
        onsetX.push(x);
        const gap = (onsets[i + 1] ?? perBar) - t;
        x += 20 + 26 * Math.sqrt(gap);
      });
      const width = Math.max(x + 4, 60);
      const items: Placed[] = [];
      perVoice.forEach((list, voice) => {
        const state: Record<string, '' | '#' | 'b'> = {}; // accidentals in force in this bar, per pitch
        for (const { n, t } of list) {
          const oi = onsets.indexOf(Math.round(t * 1000) / 1000);
          const evIndex = events.length + oi;
          let showAcc: Placed['showAcc'] = '';
          let midi = 0;
          if (!n.rest) {
            const id = `${n.letter}${n.octave}`;
            const eff: '' | '#' | 'b' = n.acc === 'n' ? '' : n.acc === '#' || n.acc === 'b' ? n.acc : keyAcc[n.letter] ?? '';
            const before = id in state ? state[id] : (keyAcc[n.letter] ?? '');
            if (eff !== before) showAcc = eff === '' ? 'n' : eff;
            state[id] = eff;
            midi = soundingMidi({ ...n, acc: eff === '' ? 'n' : eff }, keyAcc);
          }
          items.push({ voice, note: n, x: onsetX[oi], ev: evIndex, showAcc, midi });
        }
      });
      const barStart = events.length ? events[events.length - 1].t + events[events.length - 1].dur : 0;
      onsets.forEach((t, i) => events.push({ t: b * perBar + t, dur: (onsets[i + 1] ?? perBar) - t, midis: [] }));
      void barStart;
      for (const it of items) if (!it.note.rest) events[it.ev].midis.push(it.midi);
      // widen when accidentals need room
      const accRoom = items.some(it => it.showAcc) ? 8 : 0;
      bars.push({ width: width + accRoom, items: items.map(it => ({ ...it, x: it.x + accRoom })), onsetX: onsetX.map(v => v + accRoom) });
    }
    return { bars, events };
  }, [parsed, keyAcc, perBar]);

  // ---- wrap bars into lines ----
  const prefix = (first: boolean) => 42 + key.n * 10 + (first ? 28 : 6);
  const rows: { bars: number[]; scale: number }[] = [];
  {
    let cur: number[] = [], used = prefix(true);
    bars.forEach((bar, i) => {
      if (cur.length && used + bar.width > W - 6) { rows.push({ bars: cur, scale: 1 }); cur = []; used = prefix(false); }
      cur.push(i); used += bar.width;
    });
    if (cur.length) rows.push({ bars: cur, scale: 1 });
    rows.forEach((r, ri) => {
      const natural = r.bars.reduce((a, i) => a + bars[i].width, 0);
      const room = W - 6 - prefix(ri === 0);
      const last = ri === rows.length - 1;
      r.scale = last && natural < room * 0.7 ? 1 : room / natural;
    });
  }

  // ---- playback ----
  const [cur, setCur] = useState(-1);
  const timers = useRef<number[]>([]);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; setCur(-1); };
  useEffect(() => stop, []);
  const play = () => {
    stop();
    const beatMs = 60000 / bpm;
    events.forEach((ev, i) => timers.current.push(window.setTimeout(() => {
      setCur(i);
      ev.midis.forEach(m => playNote(m, undefined, 0.3, Math.min(1.2, 0.4 + ev.dur * 0.3)));
    }, ev.t * beatMs)));
    const end = events.length ? (events[events.length - 1].t + events[events.length - 1].dur) * beatMs : 0;
    timers.current.push(window.setTimeout(() => setCur(-1), end));
  };
  const playing = cur >= 0;

  if (parsed.errors.length) return <figure className="staff"><figcaption>{title}</figcaption><p className="small warn-text">Notation problem: {parsed.errors.join('; ')}</p></figure>;

  // ---- drawing ----
  const rowSvgs = rows.map((row, ri) => {
    // vertical extent of this line (ledger lines and stems)
    let top = 8, bottom = 0; // in steps
    for (const bi of row.bars) for (const it of bars[bi].items) {
      if (it.note.rest) continue;
      const p = stepPos(it.note);
      const up = stemUp(it, p, twoVoices);
      top = Math.max(top, p + (up && it.note.dur !== 'w' ? 7 : 1));
      bottom = Math.min(bottom, p - (!up && it.note.dur !== 'w' ? 7 : 1));
    }
    const padTop = Math.max(14, (top - 8) * SP / 2 + 14), padBot = Math.max(14, -bottom * SP / 2 + 14);
    const staffTop = padTop, staffBottom = staffTop + 4 * SP;
    const H = staffBottom + padBot;
    const yOf = (p: number) => staffBottom - p * SP / 2;
    const els: JSX.Element[] = [];
    for (let l = 0; l < 5; l++) els.push(<line key={`l${l}`} x1={2} x2={W - 4} y1={staffTop + l * SP} y2={staffTop + l * SP} className="st-line" />);
    els.push(<line key="lb" x1={2} x2={2} y1={staffTop} y2={staffBottom} className="st-bar" />);
    // clef (drawn as the standard music symbol), key signature, time signature
    els.push(<text key="clef" x={4} y={staffBottom + 9} className="st-clef">{'\u{1D11E}'}</text>);
    const order = key.acc === '#' ? SHARP_POS : FLAT_POS;
    for (let k = 0; k < key.n; k++) els.push(<text key={`ks${k}`} x={42 + k * 10} y={yOf(order[k]) + (key.acc === '#' ? 4.5 : 3)} className="st-acc">{key.acc === '#' ? '♯' : '♭'}</text>);
    let x = 42 + key.n * 10;
    if (ri === 0) {
      const [tn, td] = time.split('/');
      els.push(<text key="tn" x={x + 12} y={staffTop + SP * 2 - 1.5} className="st-time">{tn}</text>);
      els.push(<text key="td" x={x + 12} y={staffBottom - 1.5} className="st-time">{td}</text>);
      x += 28;
    } else x += 6;
    row.bars.forEach((bi, k) => {
      const bar = bars[bi];
      const s = row.scale;
      for (const it of bar.items) {
        const nx = x + it.x * s;
        els.push(<NoteGlyph key={`n${bi}-${it.voice}-${it.x}`} it={it} x={nx} yOf={yOf} twoVoices={twoVoices} lit={it.ev === cur} />);
      }
      x += bar.width * s;
      const final = bi === bars.length - 1;
      els.push(<line key={`b${bi}`} x1={x} x2={x} y1={staffTop} y2={staffBottom} className="st-bar" />);
      if (final) els.push(<rect key="fin" x={x + 2} y={staffTop} width={3.5} height={4 * SP} className="st-fill" />);
      void k;
    });
    const rowW = Math.min(W, x + 8);
    return (
      <svg key={ri} viewBox={`0 0 ${rowW} ${H}`} width={rowW} className="st-row" role="img"
        aria-label={`Music notation, line ${ri + 1} of ${rows.length}`}>{els}</svg>
    );
  });

  return (
    <figure className="staff">
      {title && <figcaption><strong>{title}</strong></figcaption>}
      <div className="st-rows">{rowSvgs}</div>
      <div className="row wrap">
        {playing
          ? <button className="btn small" onClick={stop}>■ Stop</button>
          : <button className="btn small" onClick={play}>▶ Play it ({bpm} bpm)</button>}
        <span className="small muted">Guitar music is written an octave higher than it sounds. {twoVoices ? 'Stems up = melody, stems down = bass (your thumb).' : ''}</span>
      </div>
    </figure>
  );
}

function stemUp(it: Placed, pos: number, twoVoices: boolean) {
  if (twoVoices) return it.voice === 0;
  return pos < 4; // below the middle line: stem up
}

function NoteGlyph({ it, x, yOf, twoVoices, lit }: { it: Placed; x: number; yOf: (p: number) => number; twoVoices: boolean; lit: boolean }) {
  const n = it.note;
  const cls = lit ? 'st-note lit' : 'st-note';
  if (n.rest) {
    // rests: voice 2 rests sit lower, voice 1 rests higher, when two voices share the staff
    const shift = twoVoices ? (it.voice === 0 ? 2 : -2) : 0;
    const mid = yOf(4 + shift);
    let g: JSX.Element;
    if (n.dur === 'w') g = <rect x={x - 6} y={yOf(6 + shift)} width={12} height={SP / 2} className="st-fill" />;
    else if (n.dur === 'h') g = <rect x={x - 6} y={mid - SP / 2} width={12} height={SP / 2} className="st-fill" />;
    else if (n.dur === 'q') g = <path d={`M${x - 2} ${mid - 15} l5 6 l-5 5 l5 6 c-4 -1.5 -7 1 -3 5 c-7 -2 -6 -8 -1 -6 l-4 -5 l5 -5 z`} className="st-fill" />;
    else g = <g className="st-fill">
      <circle cx={x - 3} cy={mid - 4} r={2.3} />
      <path d={`M${x - 3} ${mid - 2} q4 1 7 -3 l-6 15`} className="st-stroke" fill="none" />
      {n.dur === 's' && <><circle cx={x - 5} cy={mid + 2} r={2.3} /><path d={`M${x - 5} ${mid + 4} q4 1 7 -3`} className="st-stroke" fill="none" /></>}
    </g>;
    return <g className={cls}>{g}{n.dotted && <circle cx={x + 9} cy={mid - 3} r={1.7} className="st-fill" />}</g>;
  }
  const p = stepPos(n);
  const y = yOf(p);
  const up = stemUp(it, p, twoVoices);
  const hollow = n.dur === 'w' || n.dur === 'h';
  const parts: JSX.Element[] = [];
  // ledger lines
  for (let l = -2; l >= p; l -= 2) parts.push(<line key={`lg${l}`} x1={x - 10} x2={x + 10} y1={yOf(l)} y2={yOf(l)} className="st-line" />);
  for (let l = 10; l <= p; l += 2) parts.push(<line key={`lg${l}`} x1={x - 10} x2={x + 10} y1={yOf(l)} y2={yOf(l)} className="st-line" />);
  if (it.showAcc) parts.push(<text key="acc" x={x - 17} y={y + (it.showAcc === 'b' ? 3 : 4.5)} className="st-acc">{it.showAcc === '#' ? '♯' : it.showAcc === 'b' ? '♭' : '♮'}</text>);
  parts.push(<ellipse key="h" cx={x} cy={y} rx={HEAD_RX} ry={HEAD_RY} transform={`rotate(-20 ${x} ${y})`}
    className={hollow ? 'st-head hollow' : 'st-head'} strokeWidth={hollow ? 1.8 : 0} />);
  if (n.dur !== 'w') {
    const sx = up ? x + HEAD_RX - 0.6 : x - HEAD_RX + 0.6;
    const sy2 = up ? y - STEM : y + STEM;
    parts.push(<line key="s" x1={sx} x2={sx} y1={y} y2={sy2} className="st-stem" />);
    const flags = n.dur === 'e' ? 1 : n.dur === 's' ? 2 : 0;
    for (let f = 0; f < flags; f++) {
      const fy = sy2 + (up ? f * 7 : -f * 7);
      parts.push(<path key={`f${f}`} d={up ? `M${sx} ${fy} c1 6 9 8 8 17 c-1 -6 -4 -9 -8 -10 z` : `M${sx} ${fy} c1 -6 9 -8 8 -17 c-1 6 -4 9 -8 10 z`} className="st-fill" />);
    }
  }
  if (n.dotted) parts.push(<circle key="d" cx={x + 10} cy={p % 2 === 0 ? y - SP / 2 : y} r={1.8} className="st-fill" />);
  return <g className={cls}>{parts}</g>;
}

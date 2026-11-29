// Larger illustrations: parts of a classical guitar, sitting position, and bends.
import { useState } from 'react';
import { playNote } from '../audio/sounds';
import { PhotoFigure, creditFor } from './Photo';
import { SceneDefs, BendScene, Tag, TOP } from './art/scenes';
import { CasualFigure } from './art/Casual';
import guitarFront from '../assets/photos/guitar-front.jpg';
import postureClassical from '../assets/photos/posture-classical.jpg';

/** Geometry of the drawn guitar (headstock on the left, body on the right). */
const NUT = 153, SCALE = 455; // px from nut to saddle
const fretX = (n: number) => NUT + SCALE * (1 - Math.pow(2, -n / 12));

/** The classical guitar itself, drawn to real proportions in a 760 x 305 box (centre of the body at 547,150). */
export function GuitarArt({ id = 'gp', shadow = true }: { id?: string; shadow?: boolean }) {
  const halfW = (x: number) => 18 + ((x - NUT) / (fretX(19) - NUT)) * 5; // fingerboard half-width
  const strY = (i: number, x: number) => {
    // string i (0 = 6th/low E at the top of the picture) between nut and saddle
    const t = Math.min(1, Math.max(0, (x - NUT) / SCALE));
    const span = 29 + t * 12;
    return 150 - span / 2 + (i * span) / 5;
  };
  const saddleX = NUT + SCALE;
  const body = 'M376 150 C376 92 410 52 458 52 C492 52 512 66 530 70 C550 74 568 22 625 22 C692 22 718 82 718 150 C718 218 692 278 625 278 C568 278 550 226 530 230 C512 234 492 248 458 248 C410 248 376 208 376 150 Z';
  return (
    <>
        <defs>
          <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ecd09b" /><stop offset="0.5" stopColor="#e2bd7f" /><stop offset="1" stopColor="#d3a764" />
          </linearGradient>
          <linearGradient id={`${id}-board`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a271a" /><stop offset="1" stopColor="#21160e" />
          </linearGradient>
          <linearGradient id={`${id}-head`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a5530" /><stop offset="1" stopColor="#5e3519" />
          </linearGradient>
          <radialGradient id={`${id}-hole`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#1a0f08" /><stop offset="1" stopColor="#2e1b0e" /></radialGradient>
          <filter id={`${id}-shadow`} x="-5%" y="-10%" width="110%" height="125%"><feDropShadow dx="0" dy="4" stdDeviation="5" floodOpacity="0.25" /></filter>
        </defs>

        <g filter={shadow ? `url(#${id}-shadow)` : undefined}>
          {/* body with binding */}
          <path d={body} fill="#6b3d1f" />
          <path d={body} fill={`url(#${id}-top)`} stroke="#5a3218" strokeWidth={5} />
          <path d={body} fill="none" stroke="#f3e3c3" strokeWidth={1.2} transform="translate(549 150) scale(0.975) translate(-549 -150)" opacity={0.8} />

          {/* rosette and soundhole */}
          <circle cx={486} cy={150} r={39} fill="none" stroke="#5a3218" strokeWidth={1.5} />
          <circle cx={486} cy={150} r={36} fill="none" stroke="#2f6b4f" strokeWidth={4} strokeDasharray="3 2" />
          <circle cx={486} cy={150} r={33} fill="none" stroke="#b5452b" strokeWidth={2} strokeDasharray="2 2" />
          <circle cx={486} cy={150} r={31} fill="none" stroke="#5a3218" strokeWidth={1.2} />
          <circle cx={486} cy={150} r={29} fill={`url(#${id}-hole)`} />

          {/* neck (behind the fingerboard) and heel */}
          <path d={`M${NUT} ${150 - 20} L381 ${150 - 25} L381 ${150 + 25} L${NUT} ${150 + 20} Z`} fill="#7a4a2a" />
          {/* fingerboard runs over the top to the 19th fret */}
          <path d={`M${NUT} ${150 - halfW(NUT)} L${fretX(19)} ${150 - halfW(fretX(19))} L${fretX(19)} ${150 + halfW(fretX(19))} L${NUT} ${150 + halfW(NUT)} Z`} fill={`url(#${id}-board)`} />
          {Array.from({ length: 19 }, (_, i) => {
            const x = fretX(i + 1);
            return <line key={i} x1={x} x2={x} y1={150 - halfW(x) + 0.5} y2={150 + halfW(x) - 0.5} stroke="#d9d6cf" strokeWidth={1.6} />;
          })}

          {/* bridge with tie block and bone saddle */}
          <path d={`M${saddleX - 10} 86 Q${saddleX - 16} 150 ${saddleX - 10} 214 L${saddleX + 26} 214 Q${saddleX + 30} 150 ${saddleX + 26} 86 Z`} fill="#3d2414" />
          <rect x={saddleX - 2} y={124} width={4} height={52} rx={1.5} fill="#f1ead9" />
          <rect x={saddleX + 12} y={120} width={12} height={60} rx={2} fill="#5a3520" />

          {/* headstock: slotted, with decorative top */}
          <path d="M153 124 L60 118 Q36 116 26 128 Q20 150 26 172 Q36 184 60 182 L153 176 Z" fill={`url(#${id}-head)`} />
          <path d="M26 128 Q16 150 26 172" fill="none" stroke="#3d2414" strokeWidth={2} />
          {[139, 161].map(y => <rect key={y} x={48} y={y - 4} width={92} height={8} rx={4} fill="#20130a" />)}
          {[60, 88, 116].flatMap(x => [139, 161].map(y => <rect key={`${x}-${y}`} x={x - 2.5} y={y - 4} width={5} height={8} rx={1} fill="#efe6d0" />))}
          {/* tuner plates and buttons */}
          {[112, 188].map(y => <rect key={y} x={50} y={y - 2} width={80} height={4} rx={2} fill="#c9a446" />)}
          {[60, 88, 116].flatMap(x => [
            <g key={`t${x}`}><line x1={x} x2={x} y1={114} y2={104} stroke="#c9a446" strokeWidth={2} /><ellipse cx={x} cy={98} rx={6} ry={8} fill="#f4ecd8" stroke="#bda97a" /></g>,
            <g key={`b${x}`}><line x1={x} x2={x} y1={186} y2={196} stroke="#c9a446" strokeWidth={2} /><ellipse cx={x} cy={202} rx={6} ry={8} fill="#f4ecd8" stroke="#bda97a" /></g>,
          ])}
          {/* bone nut */}
          <rect x={NUT - 4} y={150 - 21} width={5} height={42} rx={1} fill="#efe8d8" />

          {/* strings: from the rollers, over the nut and saddle, tied at the bridge */}
          {[0, 1, 2, 3, 4, 5].map(i => {
            const roller = [60, 88, 116][i % 3];
            const slotY = i < 3 ? 139 : 161;
            const bass = i < 3;
            const col = bass ? '#cfcbc3' : '#f7f2e6';
            const w = bass ? 1.6 - i * 0.15 : 1.15 - (i - 3) * 0.12;
            return (
              <g key={i}>
                <path d={`M${roller} ${slotY} L${NUT - 2} ${strY(i, NUT)}`} stroke={col} strokeWidth={w} opacity={0.9} />
                <line x1={NUT} x2={saddleX} y1={strY(i, NUT)} y2={strY(i, saddleX)} stroke={col} strokeWidth={w} />
                <line x1={saddleX} x2={saddleX + 18} y1={strY(i, saddleX)} y2={strY(i, saddleX)} stroke={col} strokeWidth={w} />
              </g>
            );
          })}
        </g>

    </>
  );
}

/** Parts of the guitar: a real photo of a classical guitar, seen from the front, with labels. */
export function GuitarParts() {
  return (
    <div className="illus">
      <PhotoFigure src={guitarFront} width={900} height={355} crop={[-10, -64, 920, 490]} fontSize={21}
        credit={creditFor('Classical_Guitar_two_views.jpg')}
        view="seen from the front, lying on its side"
        alt="Photo of a classical guitar seen from the front, headstock on the left: slotted headstock with tuning pegs, the nut, the neck with metal frets, the body with a round soundhole and decorative rosette, and the bridge where the strings are tied."
        callouts={[
          { at: [42, 172], label: [70, -14], text: 'Headstock' },
          { at: [158, 178], label: [190, -14], text: 'Nut' },
          { at: [291, 160], label: [300, -14], text: 'Frets' },
          { at: [589, 128], label: [520, -14], text: 'Soundhole & rosette' },
          { at: [835, 110], label: [830, -14], text: 'Body' },
          { at: [96, 222], label: [90, 412], text: 'Tuning pegs' },
          { at: [395, 190], label: [380, 412], text: 'Neck' },
          { at: [690, 189], label: [610, 412], text: 'Strings' },
          { at: [762, 180], label: [820, 412], text: 'Bridge & saddle' },
        ]}
        caption="A classical (nylon-string) guitar. It has a wider, flatter neck than a steel-string guitar, a slotted headstock with rollers, and strings tied at the bridge. The neck joins the body at the 12th fret." />
    </div>
  );
}

export function Posture() {
  const [mode, setMode] = useState<'classical' | 'casual'>('classical');
  const c = mode === 'classical';
  return (
    <figure className="illus">
      <div className="seg" role="radiogroup" aria-label="Sitting position">
        <button role="radio" aria-checked={c} className={c ? 'on' : ''} onClick={() => setMode('classical')}>Classical position</button>
        <button role="radio" aria-checked={!c} className={!c ? 'on' : ''} onClick={() => setMode('casual')}>Casual position</button>
      </div>
      {c ? (
        <PhotoFigure src={postureClassical} width={371} height={533} crop={[-185, -6, 741, 545]} fontSize={18}
          credit={creditFor('classical_guitar_posture.jpg')} view="seen from the front"
          alt="Photo of a classical guitarist seen from the front: sitting near the front of a chair, back straight, guitar resting on his left leg, left foot raised on a small footstool, the neck pointing up to his left at about 45 degrees, right forearm resting on the edge of the guitar body, right hand over the strings near the soundhole."
          callouts={[
            { at: [318, 108], label: [380, 70], text: 'Neck up at\nabout 45°', anchor: 'start' },
            { at: [306, 138], label: [380, 150], text: 'Left fingertips\non the strings', anchor: 'start' },
            { at: [212, 272], label: [380, 262], text: 'Guitar rests on\nyour LEFT leg', anchor: 'start' },
            { at: [228, 478], label: [380, 470], text: 'Left foot on\na footstool', anchor: 'start' },
            { at: [118, 110], label: [-10, 70], text: 'Back straight', anchor: 'end' },
            { at: [92, 200], label: [-10, 170], text: 'Right forearm\non the edge', anchor: 'end' },
            { at: [148, 214], label: [-10, 260], text: 'Right hand near\nthe soundhole', anchor: 'end' },
            { at: [118, 330], label: [-10, 370], text: 'Sit near the front\nof the chair', anchor: 'end' },
          ]}
          caption="The classical position gives your left hand the best reach and a straight wrist. Use a footstool (or a pile of books) under your left foot, or a support cushion on your leg. Sit near the front of the chair with your back straight." />
      ) : (
        <>
          <CasualFigure />
          <figcaption>Fine for strumming songs. Keep your back straight and the guitar close to your body. Switch to classical position for fingerpicking and barre chords.</figcaption>
        </>
      )}
    </figure>
  );
}

export function BendVisual() {
  const [amount, setAmount] = useState<1 | 2>(2);
  const hear = () => {
    playNote(67, undefined, 0.3, 0.6);
    setTimeout(() => playNote(67 + amount, undefined, 0.3, 0.6), 650);
  };
  return (
    <figure className="illus">
      <svg viewBox="0 0 240 152" style={{ maxWidth: 520 }} role="img" aria-label={`A bend, looking down at the neck as you play: the ring finger frets the 3rd string at the 7th fret with the middle and index fingers behind it on the same string, the thumb hooked over the top of the neck, and all three fingers push the string up towards the thicker strings, raising the pitch by ${amount === 2 ? 'a whole step (two frets)' : 'a half step (one fret)'}.`}>
        <SceneDefs id="bendv" />
        <BendScene id="bendv" lift={amount * 8} together thumb width={240} />
        <Tag x={197} y={46} text="thumb" tone="light" anchor="end" size={9.5} /><Tag x={170} y={84} text="push up" tone="light" anchor="start" size={10} />
        {[{ t: 'fret 5', x: 12 }, { t: 'fret 6', x: 58 }, { t: 'fret 7', x: 113 }].map(f => <Tag key={f.t} x={f.x} y={14} text={f.t} tone="muted" size={9} />)}
        <Tag x={2} y={TOP.strings[3] + 13} text="3rd string" tone="light" anchor="start" size={8.5} />
      </svg>
      <div className="row wrap center-row">
        <div className="seg"><button className={amount === 1 ? 'on' : ''} onClick={() => setAmount(1)}>Half step</button><button className={amount === 2 ? 'on' : ''} onClick={() => setAmount(2)}>Whole step</button></div>
        <button className="btn small" onClick={hear}>▶ Hear the target</button>
      </div>
      <figcaption><strong>Looking down at the neck as you play</strong> (thickest string at the top). Bend with the ring finger, supported by the middle and index fingers behind it on the same string. Hook the thumb over the top of the neck and push from the wrist (like turning a door key), not just the fingertip. Aim for the pitch of the note {amount === 2 ? 'two frets' : 'one fret'} higher.</figcaption>
    </figure>
  );
}

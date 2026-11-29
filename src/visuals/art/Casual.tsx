// Casual sitting position, seen from the front. Drawn (no suitable free photo), with the same proportions
// as the classical-position photo: guitar on the RIGHT leg (the viewer's left), neck roughly level.
import { limbPath, chain, nailPath } from './anatomy';
import { Flesh, Lines, NailShape } from './Flesh';
import { Tag } from './scenes';
import { GuitarArt } from '../Illustrations';

const SHIRT = '#4f7598', SHIRT_EDGE = '#2f4d69', TROUSERS = '#3a4458', TROUSERS_EDGE = '#242b39', SHOE = '#24201e', HAIR = '#3b2a1f';

function Leader({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <g><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--fg)" strokeWidth={1.2} /><circle cx={x2} cy={y2} r={2.6} fill="var(--fg)" /></g>;
}

export function CasualFigure() {
  const rArmUpper = limbPath([{ x: 122, y: 124, w: 27 }, { x: 104, y: 180, w: 23 }], { startCap: 'round', endCap: 'round' });
  const rSleeve = limbPath([{ x: 123, y: 121, w: 34 }, { x: 114, y: 152, w: 31 }], { startCap: 'round', endCap: 'flat' });
  const rForearm = limbPath([{ x: 104, y: 180, w: 22 }, { x: 130, y: 198, w: 20 }, { x: 150, y: 210, w: 17 }], { startCap: 'round', endCap: 'round' });
  const lArmUpper = limbPath([{ x: 198, y: 124, w: 27 }, { x: 228, y: 178, w: 23 }], { startCap: 'round', endCap: 'round' });
  const lSleeve = limbPath([{ x: 197, y: 121, w: 34 }, { x: 212, y: 150, w: 31 }], { startCap: 'round', endCap: 'flat' });
  const lForearm = limbPath([{ x: 228, y: 178, w: 22 }, { x: 240, y: 196, w: 19 }, { x: 252, y: 204, w: 17 }], { startCap: 'round', endCap: 'round' });
  // fretting hand: fingers curl over the top of the neck at about the 3rd fret
  const lFingers = [0, 1, 2, 3].map(i => chain(246 + i * 7, 208, [[-6, 10], [-16, 7], [-40, 5]], [6.5, 6.2, 5.8, 5.4]));
  const rHand = 'M140 204 C146 196 160 196 164 204 C168 212 166 222 156 226 C148 228 138 224 137 216 C136 210 137 207 140 204 Z';
  const rThumb = chain(160, 204, [[60, 9], [80, 8]], [8, 7, 6.5]);
  return (
    <svg viewBox="0 0 400 330" role="img" aria-label="Casual position, seen from the front: sitting up straight, both feet flat on the floor, the guitar resting on the right leg, the neck roughly level and pointing to the player's left, right forearm over the top edge of the guitar, left hand at the neck.">
      {/* floor and chair */}
      <line x1={40} x2={360} y1={316} y2={316} stroke="var(--line)" strokeWidth={2} />
      <rect x={112} y={92} width={96} height={116} rx={10} fill="#8f7259" stroke="#5f4936" strokeWidth={2} />
      <rect x={98} y={204} width={124} height={11} rx={4} fill="#7f6249" stroke="#5f4936" strokeWidth={2} />
      <path d="M106 215 L102 314 M214 215 L218 314" stroke="#5f4936" strokeWidth={6} strokeLinecap="round" />
      {/* legs: thighs come towards you (short), shins straight down, feet flat */}
      <Flesh parts={[
        'M124 204 C112 214 110 236 118 244 C128 250 146 248 150 240 L160 206 Z',
        'M160 206 L170 240 C174 248 192 250 202 244 C210 236 208 214 196 204 Z',
        limbPath([{ x: 134, y: 240, w: 28 }, { x: 132, y: 302, w: 21 }], { startCap: 'round', endCap: 'flat' }),
        limbPath([{ x: 186, y: 240, w: 28 }, { x: 188, y: 302, w: 21 }], { startCap: 'round', endCap: 'flat' }),
      ]} fill={TROUSERS} edge={TROUSERS_EDGE} outline={1.6} />
      <ellipse cx={128} cy={308} rx={18} ry={8} fill={SHOE} /><ellipse cx={192} cy={308} rx={18} ry={8} fill={SHOE} />
      {/* torso, neck and head */}
      <path d="M120 120 C124 108 140 103 160 103 C180 103 196 108 200 120 L205 152 L197 210 L123 210 L115 152 Z" fill={SHIRT} stroke={SHIRT_EDGE} strokeWidth={1.8} />
      <Flesh parts={['M152 84 L168 84 L169 104 Q160 110 151 104 Z', 'M139 64 C139 40 150 34 160 34 C172 34 183 42 183 64 C183 84 172 94 161 94 C150 94 139 84 139 64 Z']} outline={1.4}>
        <ellipse cx={138} cy={66} rx={4} ry={7} fill="var(--skin)" stroke="var(--skin-edge)" strokeWidth={1.2} />
        <ellipse cx={184} cy={66} rx={4} ry={7} fill="var(--skin)" stroke="var(--skin-edge)" strokeWidth={1.2} />
      </Flesh>
      <path d="M138 62 C134 38 148 28 162 28 C178 28 188 38 184 62 C180 48 172 44 160 44 C150 44 142 50 138 62 Z" fill={HAIR} />
      {/* eyes looking down at the fretting hand */}
      <path d="M150 66 q3 2 6 0 M166 66 q3 2 6 0" stroke={HAIR} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <path d="M160 70 L158 77 L161 78" stroke="var(--skin-edge)" strokeWidth={1.2} fill="none" />
      <path d="M154 84 Q160 87 166 84" stroke="#a36d50" strokeWidth={1.4} fill="none" strokeLinecap="round" />
      {/* left arm goes behind the neck */}
      <Flesh parts={[lForearm, lArmUpper]} outline={1.6} />
      <Flesh parts={[lSleeve]} fill={SHIRT} edge={SHIRT_EDGE} outline={1.6} />
      {/* the guitar on the right thigh, neck to the player's left, nearly level */}
      <g transform="translate(140 214) rotate(-7) scale(-0.36 0.36) translate(-547 -150)"><GuitarArt id="casual" shadow={false} /></g>
      {/* left-hand fingers over the top of the neck */}
      <Flesh parts={lFingers.map(n => limbPath(n, { startCap: 'round' }))} outline={1.2}>
        {lFingers.map((n, i) => <NailShape key={i} d={nailPath(n, 0)} />)}
      </Flesh>
      {/* right arm over the top edge of the guitar, hand over the strings near the soundhole */}
      <Flesh parts={[rArmUpper, rForearm, rHand, limbPath(rThumb, { startCap: 'round' })]} outline={1.6}>
        <Lines d="M143 218 q4 3 8 0 M150 221 q4 3 8 0" opacity={0.6} />
      </Flesh>
      <Flesh parts={[rSleeve]} fill={SHIRT} edge={SHIRT_EDGE} outline={1.6} />
      {/* labels */}
      <Tag x={398} y={130} text="Neck roughly level" anchor="end" size={13} />
      <Leader x1={330} y1={136} x2={300} y2={182} />
      <Tag x={8} y={266} text="Guitar on your" anchor="start" size={13} />
      <Tag x={8} y={282} text="RIGHT leg" anchor="start" size={13} />
      <Leader x1={92} y1={258} x2={118} y2={244} />
      <Tag x={398} y={292} text="Both feet flat" anchor="end" size={13} />
      <Leader x1={300} y1={298} x2={210} y2={306} />
      <Tag x={8} y={100} text="Back straight" anchor="start" size={13} />
      <Leader x1={104} y1={104} x2={160} y2={130} />
      <Tag x={8} y={20} text="seen from the front" tone="muted" anchor="start" size={11} />
    </svg>
  );
}

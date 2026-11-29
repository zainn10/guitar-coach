// An open LEFT hand seen from the back (fingers up, thumb on the right), built from a skeleton with
// adult proportions (about 1.3 px per mm): finger segments in the ratio 48 : 29 : 23, knuckles on a
// gentle arc, the middle finger longest, the little finger starting lower, the thumb set low at the side.
import { chain, limbPath, nailPath, creasePath, Node } from './anatomy';

export interface Digit { key: 1 | 2 | 3 | 4 | 't'; nodes: Node[] }

const finger = (x: number, y: number, a: number, len: number, w: number, curl = 0): Node[] =>
  chain(x, y, [[a, len * 0.48], [a + curl, len * 0.29], [a + curl * 1.6, len * 0.23]], [w, w * 0.92, w * 0.86, w * 0.8]);

export function openLeftHand() {
  const digits: Digit[] = [
    { key: 4, nodes: finger(85, 164, -13, 82, 20.5) },
    { key: 3, nodes: finger(108, 148, -4.5, 104, 23) },
    { key: 2, nodes: finger(131, 143, 1.5, 113, 24) },
    { key: 1, nodes: finger(155, 149, 8, 101, 23.5) },
    { key: 't', nodes: chain(150, 254, [[42, 44], [36, 36], [28, 30]], [40, 29, 25.5, 22]) },
  ];
  // palm: hypothenar edge on the left, knuckle line at the top, thenar bulge into the thumb on the right
  const palm = 'M104 292 C98 268 82 250 78 222 C74 196 74 176 79 160 C84 148 96 140 112 138 L132 134 C150 134 164 138 168 150 C172 164 172 178 176 190 C182 206 184 222 178 240 C172 258 168 274 166 292 Z';
  const forearm = 'M100 284 L168 284 L174 320 L94 320 Z';
  const parts = [forearm, palm, ...digits.map(d => limbPath(d.nodes, { startCap: 'round' }))];
  const nails = digits.map(d => nailPath(d.nodes, d.key === 't' ? 0 : 0));
  // wrinkles on the back of the middle and end joints, and the knuckle bumps
  const creases = digits.flatMap(d => d.key === 't' ? [creasePath(d.nodes, 2, 3)] : [creasePath(d.nodes, 1, 3), creasePath(d.nodes, 2, 2)]);
  const knuckles = digits.filter(d => d.key !== 't').map(d => { const n = d.nodes[0]; return `M${n.x - n.w * 0.3} ${n.y + 4} Q${n.x} ${n.y - 3} ${n.x + n.w * 0.3} ${n.y + 4}`; });
  const tendons = digits.filter(d => d.key !== 't').map(d => { const n = d.nodes[0]; return `M${n.x} ${n.y + 10} Q${(n.x + 134) / 2} ${(n.y + 270) / 2} ${134 + (n.x - 134) * 0.25} 272`; });
  return { digits, parts, nails, creases, knuckles, tendons };
}

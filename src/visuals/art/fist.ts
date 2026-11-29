import { chain } from './anatomy';

// Rasgueado hand, seen from the front of the guitar: the back of the right hand faces you,
// the forearm comes in from the upper left, the thumb rests on the top string on the right.
// Left to right: e (little), a, m, i, then the thumb.
export const RASG_FINGERS = [
  { f: 'e', x: 117, len: 60, w: 18.5, tilt: 9 },
  { f: 'a', x: 139, len: 74, w: 20.5, tilt: 3 },
  { f: 'm', x: 162, len: 79, w: 21.5, tilt: -2 },
  { f: 'i', x: 186, len: 73, w: 21.5, tilt: -7 },
];
export const KNUCKLE_Y = 92;
export const rasgFinger = (x: number, len: number, w: number, tilt: number, out: boolean) => {
  const a = 180 + tilt;
  return out
    ? chain(x, KNUCKLE_Y, [[a, len * 0.48], [a, len * 0.29], [a, len * 0.23]], [w, w * 0.94, w * 0.86, w * 0.8])
    : chain(x, KNUCKLE_Y, [[a, len * 0.3], [a + 4, len * 0.07], [a + 8, len * 0.03]], [w, w * 1.02, w * 1.0, w * 0.98]);
};
export const RASG_BACK = 'M104 98 C100 74 106 50 124 36 C136 28 168 22 184 26 C198 32 206 54 206 74 C206 88 202 98 196 102 Z';
export const RASG_ARM = 'M124 38 L182 26 L150 -40 L70 -20 Z';
export const RASG_THUMB = chain(194, 80, [[112, 24], [128, 20], [142, 16]], [27, 22, 20, 18]);


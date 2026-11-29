import { analyseChord } from '../../src/audio/chordCheck';
import { addStrum, addRoomNoise, highpass } from '../../src/audio/synth';
import { ChordShape } from '../../src/audio/notes';
import open from '../../content/chords/open-chords.json';
import more from '../../content/chords/more-chords.json';
import thresholds from '../../content/config/thresholds.json';
const LIB = [...open.chords, ...more.chords] as ChordShape[];
const C = (id: string) => LIB.find(c => c.id === id)!;
const SR = 48000;

describe('strings that sit on another string\'s overtones', () => {
  it('flamenco F right after E is not blamed for the open B string (its note is the low E\'s 3rd overtone)', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = new Float32Array(SR * 3);
      addStrum(s, SR, Math.round(1.0 * SR), C('E'), { gain: 0.3, seed: seed + 50, realistic: true } as never);
      addStrum(s, SR, Math.round(1.5 * SR), C('Fflam'), { gain: 0.15, seed, realistic: true } as never);
      addRoomNoise(s, SR, 0.0015, seed);
      const r = analyseChord(highpass(s, SR), SR, Math.round(1.5 * SR), C('Fflam'), LIB, thresholds.chordCheck);
      expect(r.issues.filter(i => i.certain)).toEqual([]);
    }
  });
});

import { addPluck } from '../../src/audio/synth';
import { chordStrings, midiToFreq } from '../../src/audio/notes';
describe('a string that naturally fades faster (nylon G)', () => {
  const strum = (gSustain: number, seed: number) => {
    const s = new Float32Array(SR * 2);
    chordStrings(C('E')).filter(x => x.midi !== null).forEach((x, i) =>
      addPluck(s, SR, Math.round(0.5 * SR) + i * 500, midiToFreq(x.midi!), { gain: 0.06, seed: seed * 10 + i, sustain: x.string === 3 ? gSustain : 1 }));
    addRoomNoise(s, SR, 0.0015, seed);
    return analyseChord(highpass(s, SR), SR, Math.round(0.5 * SR), C('E'), LIB, thresholds.chordCheck);
  };
  it('is not called half-pressed just for fading a bit quicker', () => {
    for (let seed = 1; seed <= 6; seed++) expect(strum(0.18, seed).issues.filter(i => i.string === 3 && i.certain)).toEqual([]); // the old fixed limit called this a definite fault
  });
  it('is still caught when it really is touched and dies at once', () => {
    let caught = 0;
    for (let seed = 1; seed <= 6; seed++) if (strum(0.06, seed).issues.some(i => i.string === 3)) caught++;
    expect(caught).toBeGreaterThanOrEqual(5);
  });
});

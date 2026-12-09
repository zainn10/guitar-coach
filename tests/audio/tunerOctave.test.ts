// The tuner must not mix up octaves: low E through a laptop/phone mic (fundamental almost gone) and
// a quiet high E were being read as E3, which belongs to no string.
import { addPluck, highpass, addRoomNoise } from '../../src/audio/synth';
import { octaveCorrect, TunerTracker, tunerReading } from '../../src/audio/tuner';
import { OPEN_STRING_MIDI, midiToFreq } from '../../src/audio/notes';

const SR = 48000, N = 8192;
const E3 = midiToFreq(52);
function pluck(f0: number, hpTimes = 0, hpHz = 150, seed = 3, brightness = 1) {
  const s = new Float32Array(SR * 3);
  addPluck(s, SR, Math.round(SR * 0.2), f0, { gain: 0.06, seed, brightness });
  addRoomNoise(s, SR, 0.002, seed);
  let x = s; for (let k = 0; k < hpTimes; k++) x = highpass(x, SR, hpHz);
  return x;
}
const at = (x: Float32Array, sec: number) => x.slice(Math.round(sec * SR), Math.round(sec * SR) + N);

describe('tuner octave check', () => {
  it('leaves every correctly heard open string alone (normal mic and laptop mic)', () => {
    for (const s of [6, 5, 4, 3, 2, 1]) {
      const f = midiToFreq(OPEN_STRING_MIDI[s]);
      for (const hp of [0, 1, 2]) for (const t of [0.3, 0.8, 1.4]) {
        const got = octaveCorrect(at(pluck(f, hp, 150, s + 7), t), SR, f);
        expect(Math.abs(1200 * Math.log2(got / f)), `string ${s} hp×${hp} t=${t}`).toBeLessThan(5);
      }
    }
  });
  it('low E with the fundamental almost gone, read as E3, is put back on the 6th string', () => {
    const lowE = midiToFreq(40);
    for (const seed of [3, 9, 21]) for (const t of [0.3, 0.8, 1.2]) {
      const x = at(pluck(lowE, 3, 140, seed, 1.4), t);
      expect(Math.abs(1200 * Math.log2(octaveCorrect(x, SR, E3) / lowE)), `seed ${seed} t=${t}`).toBeLessThan(5);
    }
  });
  it('high E misread an octave down (E3) is put back on the 1st string', () => {
    const hiE = midiToFreq(64);
    for (const seed of [3, 9, 21]) for (const t of [0.3, 0.8, 1.2]) for (const hp of [0, 1]) {
      const x = at(pluck(hiE, hp, 150, seed), t);
      expect(Math.abs(1200 * Math.log2(octaveCorrect(x, SR, E3) / hiE)), `seed ${seed} t=${t}`).toBeLessThan(5);
    }
  });
  it('the tuner keeps reading the 6th string for a low E heard through a thin laptop mic', () => {
    const x = pluck(midiToFreq(40), 3, 140, 5, 1.4);
    const tr = new TunerTracker(); const strings: number[] = [];
    for (let i = Math.round(SR * 0.25); i + N < SR * 1.6; i += Math.round(SR * 0.05)) {
      const p = tr.push(x.slice(i, i + N), SR, (i / SR) * 1000);
      if (p) strings.push(tunerReading(p.freq, p.clarity).string);
    }
    expect(strings.length).toBeGreaterThan(5);
    expect(strings.every(s => s === 6), strings.join(',')).toBe(true);
  });
});

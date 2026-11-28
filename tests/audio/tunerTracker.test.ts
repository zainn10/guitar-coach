import { TunerTracker, tunerReading } from '../../src/audio/tuner';
import { addRoomNoise, addPluck, highpass } from '../../src/audio/synth';
import { OPEN_STRING_MIDI, midiToFreq } from '../../src/audio/notes';
const SR = 48000;

function run(sig: Float32Array, warm?: Float32Array) {
  const tr = new TunerTracker();
  if (warm) for (let t = 0; t + 8192 < warm.length; t += 2400) tr.push(warm.subarray(t, t + 8192), SR, t / SR * 1000);
  const out: ({ string: number; cents: number } | null)[] = [];
  for (let a = 0; a + 8192 < sig.length; a += 2400) {
    const p = tr.push(sig.subarray(a, a + 8192), SR, 2000 + a / SR * 1000);
    out.push(p ? tunerReading(p.freq, p.clarity) : null);
  }
  return out;
}
const room = (lvl: number, seed: number) => { const s = new Float32Array(SR * 2); addRoomNoise(s, SR, lvl, seed); return highpass(s, SR); };

describe('tuner tracker', () => {
  it('follows a soft, quickly fading G string and always names it correctly', () => {
    const s = new Float32Array(SR * 3);
    addPluck(s, SR, 0, midiToFreq(OPEN_STRING_MIDI[3]) * Math.pow(2, -15 / 1200), { gain: 0.02, sustain: 0.5, seed: 3 });
    addRoomNoise(s, SR, 0.002, 5);
    const r = run(highpass(s, SR), room(0.002, 6)).filter(Boolean);
    expect(r.length).toBeGreaterThan(8);
    expect(r.every(x => x!.string === 3 && Math.abs(x!.cents + 15) < 8)).toBe(true);
  });
  it('never gives a reading for background noise or knocks', () => {
    for (const lvl of [0.001, 0.004, 0.01]) expect(run(room(lvl, 7), room(lvl, 8)).filter(Boolean).length).toBe(0);
    const k = room(0.002, 9);
    let x = 3, y = 0;
    for (let i = 0; i < SR * 0.3; i++) { x = (x * 16807) % 2147483647; y = 0.9 * y + 0.1 * ((x / 2147483647) * 2 - 1); k[SR / 2 + i] += y * 0.4 * Math.exp(-i / (0.01 * SR)); }
    expect(run(k, room(0.002, 10)).filter(Boolean).length).toBe(0);
  });
});

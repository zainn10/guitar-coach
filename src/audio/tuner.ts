// Tuner: finds the pitch of a single plucked string and the nearest guitar string.
import { PitchDetector } from 'pitchy';
import { OPEN_STRING_MIDI, midiToFreq, centsBetween, STRING_LABEL } from './notes';
import { spectrum, peakAt, floorAt } from './fft';

export interface TunerReading {
  freq: number;
  clarity: number;
  string: number;        // nearest string (6..1)
  stringLabel: string;
  targetFreq: number;
  cents: number;         // + = sharp (too high), - = flat (too low)
}

const detectors = new Map<number, PitchDetector<Float32Array>>();

/** Pitch of a mono buffer (use ~4096 samples at 44.1/48 kHz). Returns null when unclear. */
export function detectPitch(buf: Float32Array, sampleRate: number, minClarity = 0.9, minRms = 0.002): { freq: number; clarity: number } | null {
  let d = detectors.get(buf.length);
  if (!d) { d = PitchDetector.forFloat32Array(buf.length); detectors.set(buf.length, d); }
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / buf.length) < minRms) return null;
  const [freq, clarity] = d.findPitch(buf, sampleRate);
  if (clarity < minClarity || freq < 60 || freq > 1200) return null;
  return { freq, clarity };
}

/** Which string is this pitch closest to? Allows for strings that are badly out of tune. */
export function nearestString(freq: number, only?: number): TunerReading['string'] {
  if (only) return only;
  let best = 6, bestD = Infinity;
  for (const s of [6, 5, 4, 3, 2, 1]) {
    const d = Math.abs(centsBetween(freq, midiToFreq(OPEN_STRING_MIDI[s])));
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export function tunerReading(freq: number, clarity: number, only?: number): TunerReading {
  const string = nearestString(freq, only);
  const targetFreq = midiToFreq(OPEN_STRING_MIDI[string]);
  let cents = centsBetween(freq, targetFreq);
  // If a specific string is chosen and we're hearing its octave (common with overtones), fold it.
  if (only) while (Math.abs(cents) > 600) cents += cents > 0 ? -1200 : 1200;
  return { freq, clarity, string, stringLabel: STRING_LABEL[string], targetFreq, cents };
}

/** Smooths readings so the needle doesn't jump about. */
export class TunerSmoother {
  private hist: number[] = [];
  push(cents: number) {
    this.hist.push(cents);
    if (this.hist.length > 5) this.hist.shift();
    const s = [...this.hist].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  }
  reset() { this.hist = []; }
}

const rmsOf = (buf: Float32Array) => { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / buf.length); };

/**
 * Follows one plucked note as it rings and fades, for the tuner.
 * - The loudness needed adapts to the room: it only has to stand clearly above the background hiss,
 *   so quiet laptop mics and soft strings (like a nylon G) still register.
 * - A new note must be a very clear pitch; once locked on, the same note is followed with a slightly
 *   lower clarity bar as it fades, instead of dropping out after a moment.
 */
/**
 * Octave check. Pitch detectors sometimes land an octave off, and on a guitar that mostly hits the two
 * E strings (they are the same note two octaves apart, and E3 in between belongs to no string):
 *  - low E through a laptop/phone mic has almost no fundamental (82 Hz), so the detector hears E3;
 *  - a quiet high E can be read an octave down, as E3.
 * Look at the overtones to decide: a real note at f/2 has odd harmonics (1.5f, 2.5f); a misread
 * octave-down has almost nothing at f and nothing at 3f, but a strong 2f.
 */
export function octaveCorrect(buf: Float32Array, sampleRate: number, f: number): number {
  const sp = spectrum(buf, 0, buf.length, sampleRate, Math.max(16384, 1 << Math.ceil(Math.log2(buf.length))));
  const e = (x: number) => (x < 40 || x > sampleRate / 2 - 200) ? 0 : Math.max(0, peakAt(sp, x, 35) - floorAt(sp, x, 2) * 1.5);
  const atF = e(f), at2F = e(2 * f);
  const ref = Math.max(atF, at2F, 1e-9);
  // the true note is an octave lower (its fundamental was too weak for the detector)
  if (f / 2 >= 70 && e(1.5 * f) + e(2.5 * f) > 0.35 * ref && e(1.5 * f) > 0.12 * ref) return f / 2;
  // read an octave too low: hardly anything at f, a strong 2f, and no 3f (which a real note at f would have)
  if (atF < 0.2 * at2F && e(3 * f) < 0.2 * at2F) return 2 * f;
  return f;
}

export class TunerTracker {
  private floor = 0.002;           // background level, learned only from moments with no note
  private lockFreq = 0;            // the note being followed
  private lockAt = -1e9;
  /** Use about 8192 samples: a longer window picks a faint note out of the hiss better. */
  push(buf: Float32Array, sampleRate: number, now: number): { freq: number; clarity: number } | null {
    const level = rmsOf(buf);
    const locked = now - this.lockAt < 600;
    const minRms = Math.max(0.0004, this.floor * (locked ? 1.6 : 2.5));
    const raw = detectPitch(buf, sampleRate, locked ? 0.75 : 0.86, minRms);
    const p = raw && { ...raw, freq: octaveCorrect(buf, sampleRate, raw.freq) };
    if (!p) {
      if (!locked) { this.floor = this.floor * 0.8 + level * 0.2; this.floor = Math.min(Math.max(this.floor, 0.0002), 0.02); }
      return null;
    }
    // while following a note, ignore a stray reading at a different pitch unless it's very clear
    if (locked && Math.abs(1200 * Math.log2(p.freq / this.lockFreq)) > 80 && p.clarity < 0.86) return null;
    this.lockFreq = p.freq; this.lockAt = now;
    return p;
  }
  reset() { this.lockFreq = 0; this.lockAt = -1e9; }
}

// Sounds used by the teaching visuals: strummed chords, single notes, clicks.
// All synthesised (no recordings), played through the speakers/headphones.
import { engine } from './engine';
import { addStrum, addPluck, addClick } from './synth';
import { ChordShape, midiToFreq } from './notes';

export async function ctx() { return engine.ensureContext(); }

function play(buf: Float32Array, when: number) {
  const c = engine.ctx!;
  const b = c.createBuffer(1, buf.length, c.sampleRate);
  b.copyToChannel(buf, 0);
  const src = c.createBufferSource();
  src.buffer = b;
  src.connect(c.destination);
  src.start(Math.max(when, c.currentTime + 0.005));
  return src;
}

export async function playChord(chord: ChordShape, opts: { when?: number; dir?: 'down' | 'up'; gain?: number; spreadMs?: number } = {}) {
  const c = await ctx();
  const sr = c.sampleRate;
  const buf = new Float32Array(sr * 3);
  addStrum(buf, sr, 0, chord, { gain: opts.gain ?? 0.3, direction: opts.dir ?? 'down', spreadMs: opts.spreadMs ?? 18 });
  return play(buf, opts.when ?? c.currentTime + 0.03);
}

export async function playNote(midi: number, when?: number, gain = 0.35, sustain = 1) {
  const c = await ctx();
  const sr = c.sampleRate;
  const buf = new Float32Array(Math.round(sr * 2.5 * sustain));
  addPluck(buf, sr, 0, midiToFreq(midi), { gain, sustain });
  return play(buf, when ?? c.currentTime + 0.03);
}

export async function playClick(when: number, accent = false) {
  const c = await ctx();
  const buf = new Float32Array(Math.round(c.sampleRate * 0.05));
  addClick(buf, c.sampleRate, 0, accent, 0.25);
  return play(buf, when);
}

/** Muted percussive "chuck" (palm or fingers landing on the strings). */
export async function playChuck(when: number, gain = 0.25) {
  const c = await ctx();
  const sr = c.sampleRate;
  const buf = new Float32Array(Math.round(sr * 0.08));
  let lp = 0;
  for (let i = 0; i < buf.length; i++) {
    lp = lp * 0.85 + (Math.random() * 2 - 1) * 0.15;
    buf[i] = lp * gain * 3 * Math.exp(-i / (0.012 * sr));
  }
  return play(buf, when);
}

/** Stop helper: cancels a list of scheduled sources. */
export const stopAll = (srcs: (AudioBufferSourceNode | undefined)[]) => srcs.forEach(s => { try { s?.stop(); } catch { /* done */ } });

// Ready-made strums, rendered once per chord and direction (rendering is slow, playing is cheap).
const strumCache = new Map<string, AudioBuffer>();
async function strumBuffer(chord: ChordShape, dir: 'down' | 'up'): Promise<AudioBuffer> {
  const c = await ctx();
  const key = `${chord.id}|${dir}|${c.sampleRate}`;
  let b = strumCache.get(key);
  if (!b) {
    const sr = c.sampleRate;
    const buf = new Float32Array(Math.round(sr * 2.2));
    addStrum(buf, sr, 0, chord, { gain: dir === 'down' ? 0.3 : 0.17, direction: dir, spreadMs: dir === 'down' ? 18 : 8 });
    b = c.createBuffer(1, buf.length, sr);
    b.copyToChannel(buf, 0);
    strumCache.set(key, b);
  }
  return b;
}

/**
 * Schedule a guitar playing the given strums (times in AudioContext seconds) at `volume`.
 * Each new strum cuts the previous one short, as a real hand would. Returns a cancel function.
 */
export async function scheduleStrums(strums: { at: number; chord: ChordShape; dir: 'down' | 'up' }[], volume = 1): Promise<() => void> {
  const c = await ctx();
  const out = c.createGain();
  out.gain.value = volume;
  out.connect(c.destination);
  const srcs: AudioBufferSourceNode[] = [];
  const sorted = [...strums].sort((a, b) => a.at - b.at);
  for (let i = 0; i < sorted.length; i++) {
    const s = sorted[i];
    const src = c.createBufferSource();
    src.buffer = await strumBuffer(s.chord, s.dir);
    const g = c.createGain();
    src.connect(g); g.connect(out);
    const start = Math.max(s.at, c.currentTime + 0.01);
    src.start(start);
    const next = sorted[i + 1];
    if (next) { g.gain.setValueAtTime(1, next.at); g.gain.linearRampToValueAtTime(0, next.at + 0.06); src.stop(next.at + 0.08); }
    srcs.push(src);
  }
  return () => { stopAll(srcs); try { out.disconnect(); } catch { /* gone */ } };
}

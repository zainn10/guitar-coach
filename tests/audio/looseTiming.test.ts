// "Good enough to move on" is about clean chords / playing the pattern. Being early or late is a tip,
// never a reason to fail; tight timing only counts towards "mastered".
import { analyseTake, Song } from '../../src/audio/performance';
import { addStrum, highpass, addNoise } from '../../src/audio/synth';
import chordsData from '../../content/chords/open-chords.json';
import type { ChordShape } from '../../src/audio/notes';

const library = chordsData.chords as ChordShape[];
const chord = (id: string) => library.find(c => c.id === id)!;
const SR = 48000;
const chords = ['Am', 'D', 'Em', 'G', 'Am', 'D', 'Em', 'G'];

function take(pattern: string | undefined, offBeats: (bar: number) => number, o: { play?: (bar: number, id: string) => string; missing?: (bar: number) => number[] | undefined; checkChords?: boolean; drop?: (bar: number, k: number) => boolean } = {}) {
  const song: Song = { id: 't', title: 't', bpm: 70, beatsPerBar: 4, countInBars: 1, bars: chords, pattern, checkChords: o.checkChords };
  const beat = (60 / song.bpm) * SR, bar = beat * 4;
  const sig = new Float32Array(Math.ceil(bar * (chords.length + 2)));
  const downbeats = chords.map((_, i) => Math.round(bar * (i + 1)));
  const pat = pattern ?? 'D-------';
  chords.forEach((id, i) => [...pat].forEach((c, k) => {
    if (c === '-' || o.drop?.(i, k)) return;
    addStrum(sig, SR, Math.round(downbeats[i] + ((k * 4) / pat.length + offBeats(i)) * beat), chord(o.play?.(i, id) ?? id), { seed: i * 9 + k + 2, missing: o.missing?.(i), direction: c === 'U' ? 'up' : 'down' } as never);
  }));
  addNoise(sig, 0.001);
  return analyseTake({ signal: highpass(sig, SR, 150), sampleRate: SR, song, downbeatFrames: downbeats, library });
}
const wobble = (i: number) => [0.42, -0.35, 0.5, 0.38, -0.4, 0.45, 0.36, -0.38][i]; // ~300-430 ms early or late

describe('timing is a tip, clean chords are what count', () => {
  it('clean chords, every one early or late: solid for moving on, but not "on time"', () => {
    const r = take(undefined, wobble);
    expect(r.chordSolidCount).toBe(8);
    expect(r.greenCount).toBe(0);
    expect(r.bars.some(b => b.status === 'red')).toBe(false); // timing alone never turns a bar red
  });
  it('perfect timing with wrong or muted chords does not count as solid', () => {
    const r = take(undefined, () => 0, { play: (i, id) => (i < 3 ? 'C' : id), missing: i => (i === 4 ? [2] : undefined) });
    expect(r.bars.map(b => b.chordSolid)).toEqual([false, false, false, true, false, true, true, true]);
  });
  it('a pattern played on your own pulse (the whole bar early or late) counts', () => {
    const r = take('D-D-D-DU', i => (i % 2 ? 0.4 : -0.4), { checkChords: false });
    const share = (k: 'matched' | 'looseMatched') => r.bars.reduce((a, b) => a + (b[k] ?? 0), 0) / r.bars.reduce((a, b) => a + (b.expected ?? 0), 0);
    expect(share('looseMatched')).toBeGreaterThanOrEqual(0.9);
    expect(share('looseMatched')).toBeGreaterThan(share('matched'));
  });
  it('stopping most of the pattern still does not pass', () => {
    const r = take('D-D-D-DU', () => 0, { checkChords: false, drop: (_b, k) => k > 0 });
    const loose = r.bars.reduce((a, b) => a + (b.looseMatched ?? 0), 0) / r.bars.reduce((a, b) => a + (b.expected ?? 0), 0);
    expect(loose).toBeLessThan(0.6);
  });
});

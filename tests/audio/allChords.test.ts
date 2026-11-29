// Every chord a lesson's microphone check asks for must come out clean when played cleanly
// (false alarms are worse than misses).
import { analyseChord } from '../../src/audio/chordCheck';
import { addStrum, highpass, addRoomNoise } from '../../src/audio/synth';
import { CHORDS, LESSONS, SONGS, chordById, THRESHOLDS } from '../../src/content';

const checked = [...new Set([
  ...LESSONS.flatMap(l => l.checks.flatMap(c => c.type === 'chord' ? [c.chord] : c.type === 'change' ? [c.from, c.to] : [])),
  ...SONGS.filter(s => s.checkChords !== false).flatMap(s => s.bars.flatMap(b => b.split(' '))),
])].filter(Boolean);

function take(id: string, seed: number, realistic: boolean) {
  const sr = 48000, sig = new Float32Array(sr * 2);
  addStrum(sig, sr, Math.round(0.3 * sr), chordById(id)!, { seed, realistic: realistic || undefined });
  addRoomNoise(sig, sr, 0.002, seed);
  return analyseChord(highpass(sig, sr, 150), sr, Math.round(0.31 * sr), chordById(id)!, CHORDS, THRESHOLDS.chordCheck);
}

describe('every checked chord passes when played cleanly', () => {
  for (const id of checked) it(id, () => {
    for (const [seed, real] of [[3, false], [7, true], [11, true]] as const) {
      const r = take(id, seed, real);
      const certain = r.issues.filter(i => i.certain);
      expect({ id, seed, verdict: r.verdict, issues: certain.map(i => i.message) }).toMatchObject({ verdict: expect.not.stringMatching(/wrong-chord|too-quiet/) });
      expect(certain.map(i => i.message), `${id} seed ${seed}`).toEqual([]);
    }
  });
});

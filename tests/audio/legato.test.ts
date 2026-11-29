import { analyseNoteSequence } from '../../src/audio/stringCheck';
import { detectOnsets, isPluck } from '../../src/audio/onset';
import { addPluck, highpass, addRoomNoise } from '../../src/audio/synth';
import { midiToFreq } from '../../src/audio/notes';

const SR = 48000;

/** One string: a picked note, then notes that change pitch without a pluck (hammer/pull/slide):
 *  the old pitch stops and the new one carries on at the string's current, quieter level. */
function legato(notes: number[], picked: boolean[], step = 0.4, gainDrop = 0.6) {
  const s = new Float32Array(Math.round(SR * (notes.length * step + 1.5)));
  let level = 0.08;
  notes.forEach((m, i) => {
    const at = Math.round((0.3 + i * step) * SR), end = Math.round((0.3 + (i + 1) * step) * SR);
    if (picked[i]) level = 0.08; else level *= gainDrop;
    const tmp = new Float32Array(s.length);
    addPluck(tmp, SR, at, midiToFreq(m), { gain: level, seed: i + 5 });
    // fretting the next note stops this one (fast fade), except the last
    const stop = i < notes.length - 1 ? end : s.length;
    for (let k = at; k < s.length; k++) {
      let g = 1;
      if (k >= stop) g = Math.exp(-(k - stop) / (0.004 * SR));
      if (!picked[i]) { const ramp = Math.min(1, (k - at) / (0.02 * SR)); g *= ramp; } // softer start than a pluck
      s[k] += tmp[k] * g;
    }
  });
  addRoomNoise(s, SR, 0.0015, 3);
  return highpass(s, SR);
}
const plucks = (sig: Float32Array) => detectOnsets(sig, SR).map(o => o.frame).filter(f => isPluck(sig, SR, f));

describe('legato notes (hammer-ons, pull-offs, slides) are heard', () => {
  it('hammer-on run: picked A, hammered B and C', () => {
    const notes = [57, 59, 60], sig = legato(notes, [true, false, false]);
    expect(plucks(sig).length).toBeLessThan(3); // the hammered notes aren't seen as plucks
    const r = analyseNoteSequence(sig, SR, plucks(sig), notes);
    expect(r.map(x => x.ok)).toEqual([true, true, true]);
  });
  it('pull-off pairs inside a longer phrase', () => {
    const notes = [64, 62, 60, 62, 60, 57], picked = [true, false, false, true, false, true];
    const sig = legato(notes, picked);
    const r = analyseNoteSequence(sig, SR, plucks(sig), notes);
    expect(r.filter(x => x.ok).length).toBe(notes.length);
  });
  it('a missing note is "unsure", and does not knock the later notes out of line', () => {
    const played = [52, 55, 57, 59], expected = [52, 54, 55, 57, 59]; // skipped 54
    const sig = legato(played, played.map(() => true));
    const r = analyseNoteSequence(sig, SR, plucks(sig), expected);
    expect(r.map(x => x.ok)).toEqual([true, false, true, true, true]);
    expect(r[1].unsure).toBe(true);
  });
  it('a clearly wrong note is reported as wrong', () => {
    const played = [52, 53, 57], expected = [52, 55, 57];
    const sig = legato(played, played.map(() => true));
    const r = analyseNoteSequence(sig, SR, plucks(sig), expected);
    expect(r[1]).toMatchObject({ ok: false, heard: 53 });
    expect(r[0].ok && r[2].ok).toBe(true);
  });
});

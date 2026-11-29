import { capoFor, parseChord } from '../src/engine/capo';
describe('capo helper', () => {
  it('reads chord names', () => {
    expect(parseChord('Bbmaj7')).toEqual({ pc: 10, q: 'maj7' });
    expect(parseChord('Fsharp')).toEqual({ pc: 6, q: '' });
    expect(parseChord('Am')).toEqual({ pc: 9, q: 'm' });
  });
  it('finds a capo that makes barre chords easy', () => {
    const r = capoFor(['Bm', 'G', 'D', 'A']);
    expect(r?.capo).toBe(7);
    expect(r!.shapes.map(s => s.to)).toEqual(['Em', 'C', 'G', 'D']);
    // no capo makes every chord of the original-key Hotel California easy (hence the capo-7 version)
    expect(capoFor(['Bm', 'Fsharp', 'A', 'E', 'G', 'D', 'Em'])).toBeNull();
  });
  it('says nothing for songs that are already easy', () => {
    expect(capoFor(['G', 'Em', 'C', 'D'])).toBeNull();
  });
});

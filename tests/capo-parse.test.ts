import { parseChord } from '../src/engine/capo';
describe('chord names for the capo helper', () => {
  it('reads sharps written as "sharp"', () => {
    expect(parseChord('Fsharp')).toEqual({ pc: 6, q: '' });
    expect(parseChord('Fsharpm7')).toEqual({ pc: 6, q: 'm7' });
    expect(parseChord('Fsharp7')).toEqual({ pc: 6, q: '7' });
    expect(parseChord('Bb')).toEqual({ pc: 10, q: '' });
  });
  it('skips special voicings', () => { for (const id of ['Fsmall', 'Fflam', 'Fsolea', 'E7flam', 'Bbflam']) expect(parseChord(id)).toBeNull(); });
});

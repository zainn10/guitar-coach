// Capo helper: would a capo turn this song's hard (barre) chords into easy open shapes?
import { CHORDS, chordById } from '../content';
import type { ChordShape } from '../audio/notes';

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Root (0-11) and quality ('', 'm', '7', 'maj7', 'm7'...) of a chord id; null for special shapes. */
export function parseChord(id: string): { pc: number; q: string } | null {
  // special voicings (Fsmall, Fflam, Fsolea, E7flam, ...) aren't plain chord names
  if (/small|flam|solea/i.test(id)) return null;
  const m = id.replace(/^([A-G])sharp/, '$1#').match(/^([A-G])(b|#)?(.*)$/);
  if (!m) return null;
  return { pc: (PC[m[1]] + (m[2] === 'b' ? 11 : m[2] === '#' ? 1 : 0)) % 12, q: m[3] };
}

const isEasy = (c: ChordShape) => !c.barres?.length && c.frets.every(f => f === null || f <= 3);

/** The smallest capo (1-7) that makes every chord an easy open shape, or null. */
export function capoFor(chordIds: string[]): { capo: number; shapes: { from: string; to: string }[] } | null {
  const chords = chordIds.map(chordById).filter(Boolean) as ChordShape[];
  if (!chords.some(c => !isEasy(c))) return null; // already easy
  const easy = new Map<string, string>();
  for (const c of CHORDS) { const p = parseChord(c.id); if (p && isEasy(c)) easy.set(`${p.pc}|${p.q}`, c.id); }
  for (let capo = 1; capo <= 7; capo++) {
    const shapes = chordIds.map(id => {
      const p = parseChord(id);
      const to = p ? easy.get(`${(p.pc - capo + 12) % 12}|${p.q}`) : undefined;
      return to ? { from: id, to } : null;
    });
    if (shapes.every(Boolean)) return { capo, shapes: shapes as { from: string; to: string }[] };
  }
  return null;
}

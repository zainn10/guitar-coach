// Parses the ::staff notation used in lessons (see the lesson writers' guide).
//   | E5/q F5/q G5/h |        one voice per line; optional second line "v2: | E3/w |"
// Pitches are WRITTEN guitar pitch (sounds an octave lower). Durations w h q e s, "." = dotted.
export interface StaffNote { rest: boolean; letter: string; acc: '' | '#' | 'b' | 'n'; octave: number; beats: number; dur: string; dotted: boolean }
export interface StaffBar { notes: StaffNote[] }
export interface StaffVoice { bars: StaffBar[] }
export interface ParsedStaff { voices: StaffVoice[]; errors: string[] }

const BEATS: Record<string, number> = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
export const LETTERS = 'CDEFGAB';

export function timeBeats(time: string) {
  const [n, d] = time.split('/').map(Number);
  return (n * 4) / (d || 4); // in quarter-note beats
}

export function parseStaff(text: string, time = '4/4'): ParsedStaff {
  const errors: string[] = [];
  const perBar = timeBeats(time);
  const voices: StaffVoice[] = [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  lines.forEach((line, li) => {
    const body = line.replace(/^v2:\s*/, '');
    const bars = body.split('|').map(b => b.trim()).filter(Boolean).map((b, bi) => {
      const notes: StaffNote[] = [];
      for (const tok of b.split(/\s+/)) {
        const m = tok.match(/^(r|[A-G](#|b|n)?(\d))\/([whqes])(\.?)$/);
        if (!m) { errors.push(`voice ${li + 1}, bar ${bi + 1}: can't read "${tok}"`); continue; }
        const rest = m[1] === 'r';
        const beats = BEATS[m[4]] * (m[5] ? 1.5 : 1);
        notes.push({ rest, letter: rest ? '' : m[1][0], acc: (rest ? '' : (m[2] ?? '')) as StaffNote['acc'], octave: rest ? 0 : +m[3], beats, dur: m[4], dotted: !!m[5] });
      }
      const sum = notes.reduce((a, n) => a + n.beats, 0);
      if (Math.abs(sum - perBar) > 1e-6) errors.push(`voice ${li + 1}, bar ${bi + 1}: adds up to ${sum} beats, needs ${perBar} (${time})`);
      return { notes };
    });
    voices.push({ bars });
  });
  if (voices.length > 1 && voices[1].bars.length !== voices[0].bars.length) errors.push('the second voice has a different number of bars');
  if (!voices.length) errors.push('no notes');
  return { voices, errors };
}

/** MIDI note the written pitch SOUNDS (guitar sounds an octave below written). */
export function soundingMidi(n: StaffNote, keyAcc: Record<string, '#' | 'b'> = {}) {
  const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const acc = n.acc === 'n' ? 0 : n.acc === '#' ? 1 : n.acc === 'b' ? -1 : keyAcc[n.letter] === '#' ? 1 : keyAcc[n.letter] === 'b' ? -1 : 0;
  return (n.octave + 1) * 12 + base[n.letter] + acc - 12;
}

// Every pass mark comes from content/config/thresholds.json, never from a lesson file.
// Lessons only say *what* to check (and `strict: true` for checkpoints); this file works out
// *how well* it must go. Change a number in thresholds.json and every lesson follows.
//
// Each check has two levels:
//  - "good enough to move on" (moveOn): unlocks the next lesson;
//  - "mastered": the long-term goal; anything short of it goes on the polishing list.
// Ordinary checks: move-on = the moveOn section, mastered = the normal marks.
// Strict checks (checkpoints, graduations): move-on = the normal marks, mastered = the strict marks.
import { THRESHOLDS, songById, type Check } from '../content';

type Marks = { target?: number; accuracy?: number; minGreen?: number; pass?: number };
const M = THRESHOLDS.mastery as typeof THRESHOLDS.mastery & {
  strict?: { changesBonus?: number; strumAccuracy?: number; songMinGreen?: number; quizPass?: number };
  lessons?: Record<string, Marks>;
  moveOn?: { cleanChord?: { clean: number; outOf: number }; changesShare?: number; song?: { minGreen: number }; strum?: { accuracy: number }; quiz?: { pass: number }; notes?: { share: number }; skipAfterFails?: number };
};
const MO = M.moveOn ?? {};

export type Level = 'mastered' | 'moveOn' | 'none';
/** A check resolved at both levels. `single`: both levels are the same (tuning, bend, self…). */
export interface CheckLevels { moveOn: Check; mastered: Check; strict: boolean; single: boolean }

/** Failed tries at move-on level before "Move on anyway" is offered (ordinary checks only). */
export const SKIP_AFTER_FAILS = MO.skipAfterFails ?? 3;

export const isStrict = (c: Check) => 'strict' in c && !!c.strict;

/** Clean changes per minute for a chord pair (order doesn't matter). */
export function changeTarget(a: string, b: string): number {
  const t = M.changes;
  return (t.pairs as Record<string, number>)[[a, b].sort().join('>')] ?? t.default;
}

/** The check with its MASTERED pass mark filled in from the central settings. */
export function resolveCheck(lessonId: string, c: Check): Check {
  const strict = isStrict(c);
  const own = M.lessons?.[lessonId] ?? {};
  const s = M.strict ?? {};
  switch (c.type) {
    case 'change': return { ...c, target: own.target ?? changeTarget(c.from, c.to) + (strict ? s.changesBonus ?? 0 : 0) };
    case 'strum': case 'pick': return { ...c, accuracy: own.accuracy ?? (strict ? s.strumAccuracy : undefined) ?? M.strum.accuracy };
    case 'song': return { ...c, minGreen: own.minGreen ?? (strict ? s.songMinGreen : undefined) ?? M.song.minGreen };
    case 'quiz': return { ...c, pass: own.pass ?? (strict ? s.quizPass : undefined) ?? M.quiz.pass };
    case 'chord': return { ...c, clean: M.cleanChord.clean, outOf: M.cleanChord.outOf };
    case 'notes': return { ...c, need: c.notes.length };
    default: return c;
  }
}

/** The check with its "good enough to move on" mark (never higher than mastered). */
function resolveMoveOn(lessonId: string, c: Check, mastered: Check): Check {
  if (isStrict(c)) return resolveCheck(lessonId, { ...c, strict: false } as Check);
  switch (mastered.type) {
    case 'change': return { ...mastered, target: Math.round((mastered.target ?? 0) * (MO.changesShare ?? 1)) };
    case 'strum': case 'pick': return { ...mastered, accuracy: Math.min(mastered.accuracy ?? 1, MO.strum?.accuracy ?? 1) };
    case 'song': return { ...mastered, minGreen: Math.min(mastered.minGreen ?? 1, MO.song?.minGreen ?? 1) };
    case 'quiz': return { ...mastered, pass: Math.min(mastered.pass ?? 1, MO.quiz?.pass ?? 1) };
    case 'chord': {
      const outOf = mastered.outOf ?? M.cleanChord.outOf;
      const share = (MO.cleanChord?.clean ?? M.cleanChord.clean) / (MO.cleanChord?.outOf ?? M.cleanChord.outOf);
      return { ...mastered, clean: Math.min(mastered.clean ?? outOf, Math.ceil(share * outOf - 1e-9)) };
    }
    case 'notes': return { ...mastered, need: Math.min(mastered.need ?? mastered.notes.length, Math.ceil((MO.notes?.share ?? 1) * mastered.notes.length - 1e-9)) };
    default: return mastered;
  }
}

/** The number a result is compared with (same unit as `levelFor`'s value). */
export function markValue(c: Check): number {
  switch (c.type) {
    case 'change': return c.target ?? 0;
    case 'strum': case 'pick': return c.accuracy ?? 0;
    case 'song': return c.minGreen ?? 0;
    case 'quiz': return c.pass ?? 0;
    case 'chord': return c.clean ?? 0;
    case 'notes': return c.need ?? c.notes.length;
    default: return 1;
  }
}

/** Both levels for a lesson's check. */
export function checkLevels(lessonId: string, c: Check): CheckLevels {
  const mastered = resolveCheck(lessonId, c);
  const moveOn = resolveMoveOn(lessonId, c, mastered);
  return { mastered, moveOn, strict: isStrict(c), single: markValue(moveOn) >= markValue(mastered) };
}

/** Which level a result reaches. value: changes/min, accuracy, share of bars, share right, clean strums, notes right; 1/0 for the rest. */
export function levelFor(l: CheckLevels, value: number): Level {
  const eps = 1e-9;
  if (value + eps >= markValue(l.mastered)) return 'mastered';
  if (value + eps >= markValue(l.moveOn)) return 'moveOn';
  return 'none';
}

/** What a level needs, in words ("9 of 12 bars solid at 75 bpm"). Empty for one-level checks. */
export function markText(c: Check, level: 'moveOn' | 'mastered' = 'mastered'): string {
  const of = (share: number, n: number) => Math.min(n, Math.ceil(share * n - 1e-9));
  // move on = clean chords / the pattern played, early or late is fine; mastered = also tight timing
  switch (c.type) {
    case 'change': return `${c.target} clean changes a minute`;
    case 'strum': case 'pick': return level === 'moveOn'
      ? `${Math.round((c.accuracy ?? 0) * 100)}% of the pattern played (early or late is fine)`
      : `${Math.round((c.accuracy ?? 0) * 100)}% of strums right on the beat`;
    case 'song': {
      const s = songById(c.song);
      const n = c.bars ?? s?.bars.length ?? 0;
      return level === 'moveOn'
        ? `${of(c.minGreen ?? 0, n)} of ${n} bars with clean chords (early or late is fine)`
        : `${of(c.minGreen ?? 0, n)} of ${n} bars clean and on time at ${c.bpm ?? s?.bpm} bpm`;
    }
    case 'quiz': return `${of(c.pass ?? 0, c.questions.length)} of ${c.questions.length} answers right`;
    case 'chord': return `${c.clean} of ${c.outOf} clean strums`;
    case 'notes': return `${c.need ?? c.notes.length} of ${c.notes.length} notes right`;
    default: return '';
  }
}

/** Pass-mark fields a lesson file must not set itself (they belong in thresholds.json). */
export const CENTRAL_FIELDS = ['target', 'accuracy', 'minGreen', 'pass', 'clean', 'outOf', 'need'] as const;

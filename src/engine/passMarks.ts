// Every pass mark comes from content/config/thresholds.json, never from a lesson file.
// Lessons only say *what* to check (and `strict: true` for checkpoints); this file works out
// *how well* it must go. Change a number in thresholds.json and every lesson follows.
import { THRESHOLDS, type Check } from '../content';

type Marks = { target?: number; accuracy?: number; minGreen?: number; pass?: number };
const M = THRESHOLDS.mastery as typeof THRESHOLDS.mastery & {
  strict?: { changesBonus?: number; strumAccuracy?: number; songMinGreen?: number; quizPass?: number };
  lessons?: Record<string, Marks>;
};

/** Clean changes per minute for a chord pair (order doesn't matter). */
export function changeTarget(a: string, b: string): number {
  const t = M.changes;
  return (t.pairs as Record<string, number>)[[a, b].sort().join('>')] ?? t.default;
}

/** The check with its pass mark filled in from the central settings. */
export function resolveCheck(lessonId: string, c: Check): Check {
  const strict = 'strict' in c && !!c.strict;
  const own = M.lessons?.[lessonId] ?? {};
  const s = M.strict ?? {};
  switch (c.type) {
    case 'change': return { ...c, target: own.target ?? changeTarget(c.from, c.to) + (strict ? s.changesBonus ?? 0 : 0) };
    case 'strum': case 'pick': return { ...c, accuracy: own.accuracy ?? (strict ? s.strumAccuracy : undefined) ?? M.strum.accuracy };
    case 'song': return { ...c, minGreen: own.minGreen ?? (strict ? s.songMinGreen : undefined) ?? M.song.minGreen };
    case 'quiz': return { ...c, pass: own.pass ?? (strict ? s.quizPass : undefined) ?? M.quiz.pass };
    default: return c;
  }
}

/** Pass-mark fields a lesson file must not set itself (they belong in thresholds.json). */
export const CENTRAL_FIELDS = ['target', 'accuracy', 'minGreen', 'pass'] as const;

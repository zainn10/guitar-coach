// Two levels per check and the polishing list.
//  - A check "counts" (for unlocking) when it reached "good enough to move on", or when you chose
//    "Move on anyway" after three honest tries (never on strict checkpoint/graduation checks).
//  - Everything that counts but isn't mastered yet (or slipped in a refresh) is on the polishing list,
//    and comes back in your daily practice with spaced timing: 1, 3, 7, 14 days, sooner after a weak try.
// Pure functions only (no storage), so they can be tested and used by the store itself.
import { lessonById, songById, LESSONS, type Check, type Lesson } from '../content';
import type { Data, LessonProgress, CheckState, PolishState, TakeSummary } from '../storage/store';
import { checkLevels, isStrict, type CheckLevels, type Level } from './passMarks';

const DAY = 86400000;
/** Days until a polishing item comes back, by step. */
export const POLISH_GAPS = [1, 3, 7, 14];

/** Where a result came from: the lesson's own check, a polishing block (same check), or a short refresh check. */
export type ResultSource = 'lesson' | 'polish' | 'quick';

/** Does check i count towards unlocking? */
export function checkCounts(lp: LessonProgress | undefined, i: number, strict: boolean): boolean {
  if (!lp) return false;
  return !!lp.checks?.[i] || (!strict && !!lp.levels?.[i]?.skipped);
}

/** A lesson is passed when it was marked passed, or every check counts. */
export function lessonPassed(d: Pick<Data, 'lessons'>, id: string): boolean {
  const lp = d.lessons[id];
  if (!lp) return false;
  if (lp.status === 'passed') return true;
  const l = lessonById(id);
  return !!l && l.checks.length > 0 && l.checks.every((c, i) => checkCounts(lp, i, isStrict(c)));
}

/** Every check mastered (a lesson with no checks is mastered once passed). */
export function lessonMastered(d: Pick<Data, 'lessons'>, id: string): boolean {
  if (!lessonPassed(d, id)) return false;
  const l = lessonById(id);
  const lp = d.lessons[id];
  return !!l && l.checks.every((_, i) => !!lp?.levels?.[i]?.mastered);
}

/** Moved on with at least one check skipped ("Move on anyway"). */
export function lessonMovedOn(d: Pick<Data, 'lessons'>, id: string): boolean {
  const lp = d.lessons[id];
  return !!lp && Object.values(lp.levels ?? {}).some(s => s?.skipped && !s.mastered);
}

/** On the polishing list: counts, but not mastered yet, or mastered and then slipped in a refresh. */
export function onPolishingList(lp: LessonProgress | undefined, i: number, strict: boolean): boolean {
  if (!checkCounts(lp, i, strict)) return false;
  const s = lp?.levels?.[i];
  return !s?.mastered || (!!s.polish && !s.polish.off);
}

/** Next spaced-polishing state after a try. good = reached move-on (or better); weak = fell short. */
export function schedulePolish(prev: PolishState | undefined, quality: 'start' | 'good' | 'weak', t: number): PolishState {
  if (!prev || prev.off || quality === 'start') return { step: 0, due: t + POLISH_GAPS[0] * DAY, t };
  if (quality === 'weak') {
    const step = Math.max(0, prev.step - 1);
    return { step, due: t + POLISH_GAPS[0] * DAY, t };
  }
  // only a try made when it was (nearly) due moves it further out: cramming doesn't fake long-term memory
  const step = t >= prev.due - DAY / 2 ? Math.min(POLISH_GAPS.length - 1, prev.step + 1) : prev.step;
  return { step, due: t + POLISH_GAPS[step] * DAY, t };
}

/** A check's stored state after a result. `counted`: did it count for unlocking before this result? */
export function nextCheckState(prev: CheckState | undefined, r: { level: Level; score: number; summary?: string; source: ResultSource; counted: boolean; t: number }): CheckState {
  const s: CheckState = { ...(prev ?? {}) };
  // a short refresh check is too little evidence for "mastered": it only counts as a good result
  // (pushes the next review further out); mastering needs the full-length check
  if (r.source === 'quick' && r.level === 'mastered') r = { ...r, level: 'moveOn' };
  if (r.source !== 'quick' && r.score > (s.best ?? -1)) { s.best = r.score; s.bestText = r.summary; }
  const nowCounts = r.counted || (r.source === 'lesson' && r.level !== 'none');
  if (!nowCounts) {
    // not passed yet: only the lesson's own check matters, and failed tries are counted
    if (r.source === 'lesson' && r.level === 'none') s.fails = (s.fails ?? 0) + 1;
    return s;
  }
  const wasMastered = !!s.mastered;
  const listed = !wasMastered || (!!s.polish && !s.polish.off);
  if (r.level === 'mastered') {
    s.mastered = true;
    s.polish = { ...(s.polish ?? { step: 0, due: r.t }), t: r.t, off: true };
  } else if (r.level === 'moveOn') {
    if (listed) s.polish = schedulePolish(s.polish, r.counted ? 'good' : 'start', r.t);
  } else {
    if (r.source === 'lesson' && !wasMastered) s.fails = (s.fails ?? 0) + 1;
    s.polish = listed ? schedulePolish(s.polish, 'weak', r.t) : schedulePolish(undefined, 'start', r.t); // slipped: back on the list
  }
  return s;
}

export interface PolishItem {
  lesson: Lesson; index: number; check: Check; levels: CheckLevels; state: CheckState;
  /** moved on anyway / slipped in a refresh / move-on reached */
  why: 'skipped' | 'slipped' | 'moveOn';
  due: number;
}

/** Everything on the polishing list, soonest due first. */
export function polishingList(d: Pick<Data, 'lessons'>): PolishItem[] {
  const out: PolishItem[] = [];
  for (const [id, lp] of Object.entries(d.lessons)) {
    const lesson = lessonById(id);
    if (!lesson) continue;
    lesson.checks.forEach((c, i) => {
      if (!onPolishingList(lp, i, isStrict(c))) return;
      const state = lp.levels?.[i] ?? {};
      const why = state.mastered ? 'slipped' : !lp.checks?.[i] && state.skipped ? 'skipped' : 'moveOn';
      out.push({ lesson, index: i, check: c, levels: checkLevels(id, c), state, why, due: state.polish?.due ?? 0 });
    });
  }
  return out.sort((a, b) => a.due - b.due || LESSONS.indexOf(a.lesson) - LESSONS.indexOf(b.lesson));
}

/** Polishing items due now (moved-on-anyway ones first among equals). */
export function duePolishing(d: Pick<Data, 'lessons'>, now = Date.now()): PolishItem[] {
  return polishingList(d).filter(p => p.due <= now).sort((a, b) => (a.why === 'skipped' ? 0 : 1) - (b.why === 'skipped' ? 0 : 1) || a.due - b.due);
}

/** A short name for a check ("Play-along: Campfire Four"). */
export function checkName(c: Check): string {
  if (c.title) return c.title;
  switch (c.type) {
    case 'chord': return `Clean ${c.chord} chord`;
    case 'change': return `${c.from} ⇄ ${c.to} change drill`;
    case 'song': return `Play-along: ${songById(c.song)?.title ?? c.song}`;
    case 'strum': return 'Strum in time';
    case 'pick': return 'Picking in time';
    case 'quiz': return 'Quick quiz';
    case 'notes': return 'Play the notes';
    case 'bend': return 'Bend to pitch';
    case 'self': return 'Self-check';
    case 'tuning': return 'Tune all six strings';
  }
}

const round5 = (x: number) => Math.round(x / 5) * 5;
/** Tempo ladder for polishing a song: from a little below your last good tempo up to the mastered tempo. */
export function tempoLadder(takes: Pick<TakeSummary, 'song' | 'bpm' | 'statuses'>[], songId: string, target: number, goodShare: number): number[] {
  const good = takes.filter(t => t.song === songId && t.bpm && t.statuses.length && t.statuses.filter(s => s === 'green').length / t.statuses.length + 1e-9 >= goodShare).map(t => t.bpm!);
  const lastGood = good.length ? Math.max(...good) : null;
  if (lastGood !== null && lastGood >= target) return [target];
  const floor = Math.max(40, round5(target * 0.7));
  const start = Math.min(target, Math.max(floor, lastGood !== null ? round5(lastGood) - 5 : round5(target * 0.8)));
  const out: number[] = [];
  for (let b = start; b < target; b += 5) out.push(b);
  out.push(target);
  return out;
}

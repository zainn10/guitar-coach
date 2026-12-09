// Refresh: a short recap of things you've already learned, so skills don't fade when you take a break.
// Pick what to refresh (recent lessons, everything so far, or one stage) and how long (5/10/15 min).
// Each skill gets a reminder card (title, summary, its key visual) and a quick check, shorter than the
// lesson's. Pure functions here; the page is src/screens/Refresh.tsx.
import { LESSONS, STAGES, lessonById, type Check, type Lesson } from '../content';
import { today, practiceOn, allPracticeDays, type Data } from '../storage/store';
import { lessonStatus } from './course';
import { lessonPassed, onPolishingList } from './polish';
import { checkLevels, isStrict, markText, type CheckLevels } from './passMarks';

const DAY = 86400000;
export type RefreshMode = { kind: 'recent' } | { kind: 'everything' } | { kind: 'stage'; stage: number };
export type RefreshLength = 5 | 10 | 15;
/** How many skills fit in each length (a reminder card plus a quick check is about 2½ minutes). */
export const REFRESH_ITEMS: Record<RefreshLength, number> = { 5: 2, 10: 4, 15: 6 };
/** "Recent" = worked on within this many days of the last time you practised. */
export const RECENT_DAYS = 14;

export interface RefreshItem { lessonId: string; checkIndex: number | null }

/** When you last worked on a lesson (checks, attempts, polishing), or 0. */
export function lastWorked(d: Data, id: string): number {
  const lp = d.lessons[id];
  if (!lp) return 0;
  const times = [lp.passedAt ?? 0, ...lp.attempts.map(a => a.t), ...Object.values(lp.levels ?? {}).map(s => s?.polish?.t ?? 0)];
  return Math.max(0, ...times);
}

/** How strong a lesson's skills and chords are right now (0..1; 0.5 when nothing is tracked). */
export function lessonStrength(d: Data, l: Lesson): number {
  const keys = [...l.skills, ...l.chords.map(c => `chord:${c}`)];
  const vals = keys.map(k => d.items[k]?.strength).filter((x): x is number => x !== undefined);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0.5;
}

const onList = (d: Data, l: Lesson) => l.checks.some((c, i) => onPolishingList(d.lessons[l.id], i, isStrict(c)));

/** The lessons a refresh would cover, most useful first. */
export function refreshLessons(d: Data, mode: RefreshMode, now = Date.now()): Lesson[] {
  const worked = LESSONS.filter(l => d.lessons[l.id] && lessonStatus(d, l.id) !== 'locked');
  if (mode.kind === 'recent') {
    const latest = Math.max(0, ...worked.map(l => lastWorked(d, l.id)));
    if (!latest) return [];
    return worked.filter(l => lastWorked(d, l.id) >= latest - RECENT_DAYS * DAY)
      .sort((a, b) => lastWorked(d, b.id) - lastWorked(d, a.id));
  }
  if (mode.kind === 'stage') {
    const st = STAGES.find(s => s.n === mode.stage);
    return (st?.lessons ?? []).map(id => lessonById(id)!).filter(l => !!l && d.lessons[l.id] && lessonStatus(d, l.id) !== 'locked');
  }
  // everything so far: older and weaker skills first, polishing items get a nudge
  const score = (l: Lesson) => {
    const age = (now - (lastWorked(d, l.id) || now)) / DAY;
    return Math.min(1, age / 30) + (1 - lessonStrength(d, l)) + (onList(d, l) ? 0.5 : 0);
  };
  return LESSONS.filter(l => lessonPassed(d, l.id)).map(l => ({ l, s: score(l) }))
    .sort((a, b) => b.s - a.s || LESSONS.indexOf(a.l) - LESSONS.indexOf(b.l)).map(x => x.l);
}

const PREFER: Check['type'][] = ['chord', 'change', 'strum', 'pick', 'song', 'notes', 'quiz', 'bend', 'self'];
/** Which of a lesson's checks to use for its quick check: one on the polishing list first, then the most hands-on. */
export function pickCheck(d: Data, l: Lesson): number | null {
  const idx = l.checks.map((_, i) => i).filter(i => l.checks[i].type !== 'tuning');
  if (!idx.length) return null;
  const lp = d.lessons[l.id];
  const rank = (i: number) => (onPolishingList(lp, i, isStrict(l.checks[i])) ? 0 : 100) + PREFER.indexOf(l.checks[i].type);
  return idx.sort((a, b) => rank(a) - rank(b) || a - b)[0];
}

/** A refresh plan: one item per lesson, as many as fit the length. */
export function buildRefresh(d: Data, mode: RefreshMode, minutes: RefreshLength, now = Date.now()): RefreshItem[] {
  return refreshLessons(d, mode, now).slice(0, REFRESH_ITEMS[minutes]).map(l => ({ lessonId: l.id, checkIndex: pickCheck(d, l) }));
}

/** Deterministic little shuffle so quiz samples vary between refreshes but tests can fix them. */
const sample = <T,>(xs: T[], n: number, seed: number) => xs.map((x, i) => ({ x, k: Math.sin(seed * 9301 + i * 49297) })).sort((a, b) => a.k - b.k).slice(0, n).map(o => o.x);

/** The quick version of a lesson's check, at both levels (same standards, less of it). */
export function quickCheck(lessonId: string, c: Check, seed = Date.now()): CheckLevels {
  const full = checkLevels(lessonId, c);
  const shorten = (k: Check, level: 'moveOn' | 'mastered'): Check => {
    switch (k.type) {
      case 'chord': {
        const outOf = 3;
        const share = (k.clean ?? 4) / (k.outOf ?? 5);
        return { ...k, outOf, clean: Math.min(outOf, Math.ceil(share * outOf - 1e-9)) };
      }
      case 'change': return { ...k, seconds: 30 };
      case 'strum': case 'pick': return { ...k, bars: Math.max(2, Math.min(4, Math.ceil((k.bars ?? 4) / 2))) };
      case 'song': return { ...k, bars: 4 };
      case 'quiz': return { ...k, questions: sample(k.questions, Math.min(3, k.questions.length), seed) };
      case 'notes': {
        const n = Math.min(k.notes.length, Math.max(3, Math.ceil(k.notes.length / 2)));
        const share = (k.need ?? k.notes.length) / k.notes.length;
        return { ...k, notes: k.notes.slice(0, n), need: level === 'mastered' ? n : Math.min(n, Math.ceil(share * n - 1e-9)) };
      }
      case 'bend': return { ...k, times: 2 };
      default: return k;
    }
  };
  const mastered = shorten(full.mastered, 'mastered');
  const moveOn = shorten(full.moveOn, 'moveOn');
  // a quiz sample must use the same questions at both levels
  // with only a few questions, one slip still counts as solid (a short sample shouldn't mark a skill as slipped)
  const mo = moveOn.type === 'quiz' && mastered.type === 'quiz'
    ? { ...moveOn, questions: mastered.questions, pass: Math.min(moveOn.pass ?? 1, mastered.questions.length > 1 ? (mastered.questions.length - 1) / mastered.questions.length : 1) }
    : moveOn;
  const single = full.single || markText(mastered) === markText(mo);
  return { ...full, mastered, moveOn: mo, single };
}

/** The lesson's key visual as lesson text (::chord, ::strum, ::scale, a ::tab block…), or null. */
export function keyVisual(l: Lesson): string | null {
  if (l.chords.length) return `::chord ${l.chords.slice(0, 2).join(' ')}`;
  const lines = l.body.split('\n');
  const want = ['strum', 'pick', 'scale', 'tab', 'staff', 'compas', 'rasgueado', 'fretboard', 'change', 'bend', 'hand', 'posture', 'guitar'];
  for (const name of want) {
    const i = lines.findIndex(t => t.trim().startsWith(`::${name} `) || t.trim() === `::${name}`);
    if (i < 0) continue;
    if (name === 'tab' || name === 'staff') {
      const end = lines.findIndex((t, k) => k > i && t.trim() === '::end');
      if (end > i) return lines.slice(i, end + 1).join('\n');
      continue;
    }
    return lines[i].trim();
  }
  return null;
}

/** Whole days since you last practised (before today), or null with no history. */
export function daysAway(d: Data, now = Date.now()): number | null {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const t0 = start.getTime();
  const todayKey = today(now);
  const dayTimes = allPracticeDays(d).filter(k => k < todayKey && practiceOn(d, k) >= 60).map(k => new Date(`${k}T12:00:00`).getTime());
  const acts = [...Object.values(d.items).map(i => i.last), ...Object.keys(d.lessons).map(id => lastWorked(d, id))].filter(t => t > 0 && t < t0);
  const last = Math.max(0, ...dayTimes, ...acts);
  if (!last) return null;
  const s = new Date(last); s.setHours(0, 0, 0, 0);
  return Math.round((t0 - s.getTime()) / DAY);
}

/** Show "Welcome back" on Today: 5+ days away, not much practice yet today, and something to refresh. */
export function welcomeBack(d: Data, now = Date.now()): boolean {
  const away = daysAway(d, now);
  return away !== null && away >= 5 && practiceOn(d, today(now)) < 300 && refreshLessons(d, { kind: 'recent' }, now).length > 0;
}

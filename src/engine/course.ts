// Course rules: you can always go back, never jump forward.
// Inside a stage, lessons open one after another. A lesson counts as passed when every check reached
// "good enough to move on" (or was moved on from anyway; never allowed on checkpoints/graduations). A stage opens when the stages it requires are
// finished, so the Intermediate and Advanced tracks (classical, lead, flamenco) can open side by side.
import { COURSE_ORDER, LESSONS, STAGES, lessonById, SONGS, CHORDS } from '../content';
import type { Data } from '../storage/store';
import type { Song } from '../audio/performance';
import { lessonPassed, lessonMastered } from './polish';

export type LessonStatus = 'locked' | 'open' | 'passed';

const stageOf = (id: string) => STAGES.find(s => s.lessons.includes(id));
export const stageDone = (d: Data, n: number) => !!STAGES.find(s => s.n === n)?.lessons.every(id => lessonPassed(d, id));
/** Stages that must be finished before this one opens. */
export const stageRequires = (n: number) => STAGES.find(s => s.n === n)?.requires ?? (n > 1 ? [n - 1] : []);
export const stageOpen = (d: Data, n: number) => stageRequires(n).every(r => stageDone(d, r));

export function lessonStatus(d: Data, id: string): LessonStatus {
  if (lessonPassed(d, id)) return 'passed';
  const st = stageOf(id);
  if (!st) return 'locked';
  const i = st.lessons.indexOf(id);
  if (i > 0) return lessonPassed(d, st.lessons[i - 1]) ? 'open' : 'locked';
  return stageOpen(d, st.n) ? 'open' : 'locked';
}

/** The lesson you should do next: the first open lesson not yet passed, in course order. */
export function currentLesson(d: Data) {
  const open = COURSE_ORDER.filter(x => lessonStatus(d, x) === 'open');
  if (!open.length) return undefined;
  // carry on in the stage you were last working in, if it still has an open lesson
  const lastStage = d.lastLesson ? stageOf(d.lastLesson)?.n : undefined;
  const here = lastStage !== undefined ? open.find(x => stageOf(x)?.n === lastStage) : undefined;
  return lessonById(here ?? open[0]);
}

/** What to do after this lesson: the next one in its stage, otherwise the next open lesson anywhere. */
export function lessonAfter(d: Data, id: string) {
  const st = stageOf(id);
  const i = st ? st.lessons.indexOf(id) : -1;
  if (st && i >= 0 && i < st.lessons.length - 1) return lessonById(st.lessons[i + 1]);
  return currentLesson(d);
}

/** Every lesson you could work on right now (one per open stage/track). */
export function openLessons(d: Data) {
  return COURSE_ORDER.filter(x => lessonStatus(d, x) === 'open').map(x => lessonById(x)!);
}

/** Chords taught in lessons you've passed (plus any chord you've passed a clean-chord check on). */
export function knownChords(d: Data): string[] {
  const set = new Set<string>();
  for (const l of LESSONS) if (lessonPassed(d, l.id)) l.chords.forEach(c => set.add(c));
  for (const [k, v] of Object.entries(d.items)) if (k.startsWith('chord:') && v.history.some(h => h.pass)) set.add(k.slice(6));
  return CHORDS.map(c => c.id).filter(c => set.has(c));
}

/** Chords taught so far, including the lesson you're on now (for drills and the library). */
export function chordsSoFar(d: Data): string[] {
  const set = new Set(knownChords(d));
  const cur = currentLesson(d);
  cur?.chords.forEach(c => set.add(c));
  return CHORDS.map(c => c.id).filter(c => set.has(c));
}

export const songChords = (s: Song) => [...new Set(s.bars.flatMap(b => b.split(/\s+/)))];

export function songUnlocked(d: Data, s: Song) {
  const known = new Set(knownChords(d));
  return songChords(s).every(c => known.has(c));
}

export function unlockedSongs(d: Data) { return SONGS.filter(s => songUnlocked(d, s)); }

export function stageProgress(d: Data) {
  return STAGES.map(st => {
    const passed = st.lessons.filter(id => lessonPassed(d, id)).length;
    const mastered = st.lessons.filter(id => lessonMastered(d, id)).length;
    return { stage: st, passed, mastered, total: st.lessons.length, done: passed === st.lessons.length };
  });
}

/** Lesson that teaches a given chord or skill (for "review" links). */
export function lessonTeaching(key: string) {
  const [kind, id] = key.split(':');
  if (kind === 'chord') return LESSONS.find(l => l.chords.includes(id));
  return LESSONS.find(l => l.skills.includes(key));
}

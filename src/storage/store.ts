// Everything the app remembers about you: settings, results, progress through the course,
// how strong each chord/change/skill is, and when it should come back for review.
// Saved inside Chrome on this computer; a copy is kept in your Guitar Coach folder (Backups/).
import { ChordVerdict } from '../audio/chordCheck';
import { BarStatus } from '../audio/performance';
import type { Sensitivity } from '../audio/onset';
import { lessonById } from '../content';
import { isStrict, type Level } from '../engine/passMarks';
import { checkCounts, nextCheckState, onPolishingList, schedulePolish, type ResultSource } from '../engine/polish';

export interface Settings {
  headphones: boolean;
  deviceId?: string;
  loopbackMs?: number;
  strumMs?: number;
  theme: 'system' | 'light' | 'dark';
  diagramView: 'chart' | 'player';
  /** How loud a sound must be to count as a strum. */
  sensitivity: Sensitivity;
  /** Optional: your own Anthropic API key for the "Ask Claude" button. */
  claudeKey?: string;
  /** Read-aloud speed (1 = normal) and chosen voice. */
  speechRate?: number;
  speechVoice?: string;
  /** Play-alongs: a faint guide guitar plays along during the take (headphones only). */
  guideGuitar?: boolean;
  /** Reading size: the whole app scales from this. */
  textSize?: 'normal' | 'large' | 'xl';
  /** Minutes of practice you aim for each day (shown on Today). */
  dailyGoal?: number;
}

export interface ChordAttempt { t: number; verdict: ChordVerdict; issues: string[] }
export interface TakeSummary {
  t: number; song: string; statuses: BarStatus[]; headline: string;
  meanAbsOffsetMs: number | null; latencyMs: number; bpm?: number; trouble?: string[];
}

/** One measurable thing you're learning: a chord, a chord change, a skill or a song. */
export interface ItemState {
  /** 0 (shaky) .. 1 (solid), weighted towards recent results */
  strength: number;
  /** spaced-review box: higher = longer gap before it comes back */
  box: number;
  /** when it's next due for review (ms timestamp) */
  due: number;
  last: number;
  count: number;
  history: { t: number; score: number; pass: boolean }[];
}

/** Spaced polishing for a check that's good enough to move on but not mastered (or slipped). */
export interface PolishState {
  /** index into POLISH_GAPS (1, 3, 7, 14 days) */
  step: number;
  /** when it should come back (ms timestamp) */
  due: number;
  /** when this state was set: the newest wins when syncing */
  t: number;
  /** true once mastered again: off the polishing list */
  off?: boolean;
}

/** Per-check progress beyond "passed": the two levels, "Move on anyway" and polishing. */
export interface CheckState {
  /** reached the mastered level at least once */
  mastered?: boolean;
  /** "Move on anyway" after three honest tries (ordinary checks only) */
  skipped?: boolean;
  /** failed tries at the move-on level */
  fails?: number;
  /** best score so far (0..1) and what it was in words */
  best?: number;
  bestText?: string;
  /** the last tries (newest last): score 0..1, the level reached and what it was in words */
  recent?: { t: number; score: number; level: Level; text?: string }[];
  polish?: PolishState;
}

export interface LessonProgress {
  status: 'started' | 'passed';
  /** which of the lesson's checks reached "good enough to move on" (by index) */
  checks?: Record<number, boolean>;
  /** mastered / moved-on / polishing state per check (by index) */
  levels?: Record<number, CheckState>;
  passedAt?: number;
  attempts: { t: number; passed: boolean; score: number; shortfall: string[] }[];
}

export interface DrillResult { t: number; from: string; to: string; changes: number; clean: number; seconds: number }

export interface SessionState {
  date: string;
  minutes: number | 'open';
  blocks: import('../engine/session').Block[];
}

export interface Data {
  settings: Settings;
  attempts: Record<string, ChordAttempt[]>;
  takes: TakeSummary[];
  lessons: Record<string, LessonProgress>;
  items: Record<string, ItemState>;
  drills: DrillResult[];
  /** seconds practised per day, keyed YYYY-MM-DD */
  practice: Record<string, number>;
  session?: SessionState;
  /** current speed reached on each tempo ladder */
  ladders: Record<string, { bpm: number; cleanReps: number; best: number }>;
  quizzes: { t: number; kind: string; correct: number; total: number }[];
  path?: 'flamenco' | 'fingerstyle' | 'lead';
  lastLesson?: string;
  startedAt: number;
  /** which device this copy lives on ('mac' or 'phone'), for syncing via the iCloud folder */
  device?: string;
  /** practice seconds per day recorded on OTHER devices (copied in when syncing) */
  practiceOthers?: Record<string, Record<string, number>>;
  /** when we last merged each other device's backup (its export time) */
  syncedFrom?: Record<string, string>;
  /** 2 = checks have two levels (move-on / mastered). Older data is upgraded on load. */
  progressVersion?: number;
}

const KEY = 'guitar-coach.v0';

/** Safe JSON reading for files from outside: drops keys that could tamper with JavaScript objects. */
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
export const safeParse = (text: string) => JSON.parse(text, (k, v) => (BAD_KEYS.has(k) ? undefined : v));

const defaults: Data = {
  settings: { headphones: true, theme: 'system', diagramView: 'chart', sensitivity: 'medium' },
  attempts: {}, takes: [], lessons: {}, items: {}, drills: [], practice: {}, ladders: {}, quizzes: [],
  startedAt: Date.now(),
};

export const PROGRESS_VERSION = 2;

/**
 * Old data (before two levels): a check passed back then was passed at today's MASTERED level
 * (the old pass marks are the new mastered marks), so it becomes mastered, and a passed lesson
 * has every check mastered. Nothing lands on the polishing list just because the app updated.
 */
export function upgradeData<T extends Partial<Data>>(d: T): T {
  if ((d.progressVersion ?? 1) >= PROGRESS_VERSION) return d;
  const lessons: Record<string, LessonProgress> = {};
  for (const [id, lp] of Object.entries(d.lessons ?? {})) {
    const n = lessonById(id)?.checks.length ?? 0;
    const checks = { ...(lp.checks ?? {}) };
    const levels = { ...(lp.levels ?? {}) };
    for (let i = 0; i < n; i++) {
      if (lp.status === 'passed') checks[i] = true;
      if (checks[i]) levels[i] = { ...levels[i], mastered: true };
    }
    lessons[id] = { ...lp, checks, levels };
  }
  return { ...d, lessons, progressVersion: PROGRESS_VERSION };
}

function merge(d: Partial<Data>): Data {
  return upgradeData({ ...structuredClone(defaults), ...d, settings: { ...defaults.settings, ...d.settings } } as Data);
}

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(JSON.parse(raw));
  } catch { /* storage unavailable */ }
  return upgradeData(structuredClone(defaults));
}

let data = load();
if (data.settings.claudeKey && typeof location !== 'undefined' && !(location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:')) {
  data = { ...data, settings: { ...data.settings, claudeKey: undefined } };
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
}
if (!data.device) {
  data = { ...data, device: typeof window !== 'undefined' && 'showDirectoryPicker' in window ? 'mac' : 'phone' };
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
}

/** Practice seconds on a day, from every device. */
export function practiceOn(d: Data, day: string) {
  let s = d.practice[day] ?? 0;
  for (const other of Object.values(d.practiceOthers ?? {})) s += other[day] ?? 0;
  return s;
}
export function allPracticeDays(d: Data) {
  const days = new Set(Object.keys(d.practice));
  for (const o of Object.values(d.practiceOthers ?? {})) Object.keys(o).forEach(k => days.add(k));
  return [...days];
}
const subs = new Set<() => void>();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
  subs.forEach(s => s());
}

const DAY = 86400000;
/** Gaps between reviews, in days, for each box. */
export const REVIEW_GAPS = [0, 1, 2, 4, 7, 14, 30, 60];
export const today = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA'); // YYYY-MM-DD

export const store = {
  get: () => data,
  subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; },
  update(fn: (d: Data) => Data) { data = fn(data); save(); },
  setSettings(p: Partial<Settings>) {
    const isLocal = typeof location === 'undefined' || location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:';
    if (!isLocal && p.claudeKey) p = { ...p, claudeKey: undefined }; // never store a key on the shared public web address
    data = { ...data, settings: { ...data.settings, ...p } }; save();
  },
  addAttempt(chord: string, a: ChordAttempt) {
    const list = [...(data.attempts[chord] ?? []), a].slice(-30);
    data = { ...data, attempts: { ...data.attempts, [chord]: list } };
    save();
    store.record(`chord:${chord}`, a.verdict === 'clean' ? 1 : a.verdict === 'issues' ? 0.5 : 0, a.verdict === 'clean');
  },
  addTake(t: TakeSummary) { data = { ...data, takes: [...data.takes, t].slice(-200) }; save(); },

  /**
   * Record a result for an item (e.g. "chord:G", "change:C>G", "skill:strum-du", "song:first-steps").
   * score 0..1; pass = met the standard. Drives weak-point tracking and spaced review.
   */
  record(key: string, score: number, pass: boolean, t = Date.now()) {
    const prev = data.items[key];
    const strength = prev ? prev.strength * 0.6 + score * 0.4 : score * 0.7;
    let box = prev?.box ?? 0;
    // Only one box step per day, so cramming doesn't fake long-term memory.
    const sameDay = prev && today(prev.last) === today(t);
    if (pass) { if (!sameDay || box === 0) box = Math.min(REVIEW_GAPS.length - 1, box + 1); }
    else box = Math.max(0, box - 2);
    const due = t + (pass ? REVIEW_GAPS[box] : 0.5) * DAY;
    const item: ItemState = {
      strength, box, due, last: t, count: (prev?.count ?? 0) + 1,
      history: [...(prev?.history ?? []), { t, score, pass }].slice(-60),
    };
    data = { ...data, items: { ...data.items, [key]: item } };
    save();
  },

  lessonAttempt(id: string, passed: boolean, score: number, shortfall: string[]) {
    const prev = data.lessons[id] ?? { status: 'started', attempts: [] };
    const lp: LessonProgress = {
      status: prev.status === 'passed' || passed ? 'passed' : 'started',
      passedAt: prev.passedAt ?? (passed ? Date.now() : undefined),
      attempts: [...prev.attempts, { t: Date.now(), passed, score, shortfall }].slice(-20),
    };
    data = { ...data, lessons: { ...data.lessons, [id]: lp }, lastLesson: id };
    save();
  },
  /**
   * Record a check result at one of two levels. Lesson checks (and polishing blocks, which use the
   * same check) can pass a check; short refresh checks only move polishing along or promote to mastered.
   * Returns whether the lesson is now passed, and whether it was passed just now.
   */
  checkResult(id: string, index: number, level: Level, score: number, shortfall: string[], summary?: string, source: ResultSource = 'lesson') {
    const prev = data.lessons[id] ?? { status: 'started', attempts: [] };
    const lesson = lessonById(id);
    const checksDef = lesson?.checks ?? [];
    const strict = !!checksDef[index] && isStrict(checksDef[index]);
    const t = Date.now();
    const counted = checkCounts(prev, index, strict);
    const wasListed = onPolishingList(prev, index, strict);
    const state = nextCheckState(prev.levels?.[index], { level, score, summary, source, counted, t });
    if (source !== 'quick') state.recent = [...(prev.levels?.[index]?.recent ?? []), { t, score, level, ...(summary ? { text: summary } : {}) }].slice(-12);
    const checks = { ...(prev.checks ?? {}), [index]: (prev.checks?.[index] ?? false) || (source !== 'quick' && level !== 'none') };
    const levels = { ...(prev.levels ?? {}), [index]: state };
    const next: LessonProgress = { ...prev, checks, levels };
    const all = checksDef.length > 0 && checksDef.every((c, i) => checkCounts(next, i, isStrict(c)));
    const wasPassed = prev.status === 'passed';
    const lp: LessonProgress = {
      ...next,
      status: wasPassed || all ? 'passed' : 'started',
      passedAt: prev.passedAt ?? (all ? t : undefined),
      attempts: source === 'quick' ? prev.attempts : [...prev.attempts, { t, passed: level !== 'none', score, shortfall }].slice(-30),
    };
    data = { ...data, lessons: { ...data.lessons, [id]: lp }, ...(source === 'lesson' ? { lastLesson: id } : {}) };
    save();
    const listed = onPolishingList(lp, index, strict);
    return { all: lp.status === 'passed', newlyPassed: !wasPassed && lp.status === 'passed', newlyMastered: level === 'mastered' && !prev.levels?.[index]?.mastered, promoted: wasListed && !listed, addedToPolishing: !wasListed && listed };
  },
  /** "Move on anyway (keep practising this)": counts for unlocking, goes on the polishing list. Never for strict checks. */
  skipCheck(id: string, index: number) {
    const lesson = lessonById(id);
    const c = lesson?.checks[index];
    if (!lesson || !c || isStrict(c)) return false;
    const prev = data.lessons[id] ?? { status: 'started', attempts: [] };
    const t = Date.now();
    const levels = { ...(prev.levels ?? {}), [index]: { ...(prev.levels?.[index] ?? {}), skipped: true, polish: schedulePolish(undefined, 'start', t) } };
    const next: LessonProgress = { ...prev, levels };
    const all = lesson.checks.every((k, i) => checkCounts(next, i, isStrict(k)));
    data = { ...data, lessons: { ...data.lessons, [id]: { ...next, status: prev.status === 'passed' || all ? 'passed' : 'started', passedAt: prev.passedAt ?? (all ? t : undefined) } }, lastLesson: id };
    save();
    return true;
  },
  openLesson(id: string) {
    if (!data.lessons[id]) data = { ...data, lessons: { ...data.lessons, [id]: { status: 'started', attempts: [] } } };
    data = { ...data, lastLesson: id };
    save();
  },

  addDrill(r: DrillResult) {
    data = { ...data, drills: [...data.drills, r].slice(-500) };
    save();
  },
  addQuiz(kind: string, correct: number, total: number) {
    data = { ...data, quizzes: [...data.quizzes, { t: Date.now(), kind, correct, total }].slice(-300) };
    save();
  },
  addPractice(seconds: number) {
    const d = today();
    data = { ...data, practice: { ...data.practice, [d]: (data.practice[d] ?? 0) + seconds } };
    save();
  },
  setLadder(key: string, v: { bpm: number; cleanReps: number; best: number }) {
    data = { ...data, ladders: { ...data.ladders, [key]: v } };
    save();
  },
  setSession(s: SessionState | undefined) { data = { ...data, session: s }; save(); },

  /** Everything, as a backup file's contents (your API key is left out). */
  exportJson() {
    const { claudeKey: _omit, ...settings } = data.settings;
    void _omit;
    const { session: _s, ...rest } = data;
    void _s;
    return JSON.stringify({ app: 'guitar-coach', version: 1, exported: new Date().toISOString(), data: { ...rest, settings } }, null, 2);
  },
  /** Combine another device's backup into this one (nothing is lost on either side). */
  mergeJson(text: string): { from: string; changed: boolean } {
    const parsed = safeParse(text);
    if (parsed?.app !== 'guitar-coach' || !parsed.data || typeof parsed.data !== 'object' || typeof parsed.exported !== 'string') throw new Error("That file isn't a Guitar Coach backup.");
    const r = upgradeData(parsed.data as Data);
    const from = r.device ?? 'other';
    if (from === data.device) throw new Error('That backup came from this same device. On the other device, save its backup, then sync it here.');
    if (data.syncedFrom?.[from] && data.syncedFrom[from] >= parsed.exported) return { from, changed: false };
    data = mergeData(data, r, parsed.exported);
    save();
    return { from, changed: true };
  },
  importJson(text: string) {
    const parsed = safeParse(text);
    if (parsed?.app !== 'guitar-coach' || !parsed.data) throw new Error("That file isn't a Guitar Coach backup.");
    const key = data.settings.claudeKey;
    data = merge({ ...parsed.data, settings: { ...parsed.data.settings, claudeKey: undefined } });
    if (key) data.settings.claudeKey = key;
    save();
  },
};

/** The delay (ms) used to line up what the mic hears with the metronome. */
export function effectiveLatency(s: Settings): { ms: number; source: string } {
  if (s.strumMs != null) return { ms: s.strumMs, source: 'measured from your strumming' };
  if (s.loopbackMs != null && !s.headphones) return { ms: s.loopbackMs, source: 'speaker test' };
  return { ms: 60, source: 'a rough guess (run a calibration test)' };
}

/** Mastery: at least `clean` clean attempts in the last `outOf`. */
export function masteryState(attempts: ChordAttempt[] | undefined, clean: number, outOf: number) {
  const last = (attempts ?? []).slice(-outOf);
  const n = last.filter(a => a.verdict === 'clean').length;
  return { last, cleanCount: n, passed: last.length >= outOf && n >= clean };
}

const byT = <T extends { t: number }>(a: T[] = [], b: T[] = [], key: (x: T) => string = x => String(x.t)) => {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) m.set(key(x), x);
  return [...m.values()].sort((x, y) => x.t - y.t);
};

/** One check from two devices: mastered/skipped stay true, the most tries and best score win, the newest polishing schedule wins. */
export function mergeCheckState(a: CheckState | undefined, b: CheckState | undefined): CheckState {
  if (!a) return { ...b };
  if (!b) return { ...a };
  const best = (b.best ?? -1) > (a.best ?? -1) ? b : a;
  const polish = !a.polish ? b.polish : !b.polish ? a.polish : b.polish.t > a.polish.t ? b.polish : a.polish;
  const out: CheckState = { mastered: !!(a.mastered || b.mastered), skipped: !!(a.skipped || b.skipped), fails: Math.max(a.fails ?? 0, b.fails ?? 0) };
  if (best.best !== undefined) { out.best = best.best; out.bestText = best.bestText; }
  if (polish) out.polish = polish;
  const recent = byT(a.recent, b.recent).slice(-12);
  if (recent.length) out.recent = recent;
  return out;
}

/** Merge rules: keep everything from both sides; passed stays passed; newest item state wins. */
export function mergeData(local: Data, remote: Data, exported: string): Data {
  local = upgradeData(local);
  const r = upgradeData(remote);
  const attempts = { ...local.attempts };
  for (const [k, v] of Object.entries(r.attempts ?? {})) attempts[k] = byT(attempts[k], v).slice(-30);
  const lessons = { ...local.lessons };
  for (const [k, v] of Object.entries(r.lessons ?? {})) {
    const l = lessons[k];
    if (!l) { lessons[k] = v; continue; }
    const checks = { ...(v.checks ?? {}) };
    for (const [i, ok] of Object.entries(l.checks ?? {})) checks[+i] = checks[+i] || ok;
    const levels: Record<number, CheckState> = { ...(l.levels ?? {}) };
    for (const [i, s] of Object.entries(v.levels ?? {})) levels[+i] = mergeCheckState(levels[+i], s);
    lessons[k] = {
      status: l.status === 'passed' || v.status === 'passed' ? 'passed' : 'started',
      passedAt: [l.passedAt, v.passedAt].filter((x): x is number => !!x).sort()[0],
      checks, levels, attempts: byT(l.attempts, v.attempts).slice(-30),
    };
  }
  const items = { ...local.items };
  for (const [k, v] of Object.entries(r.items ?? {})) {
    const l = items[k];
    if (!l) { items[k] = v; continue; }
    const newer = v.last > l.last ? v : l;
    items[k] = { ...newer, count: Math.max(l.count, v.count), history: byT(l.history, v.history).slice(-60) };
  }
  const ladders = { ...local.ladders };
  for (const [k, v] of Object.entries(r.ladders ?? {})) {
    const l = ladders[k];
    ladders[k] = !l ? v : { bpm: Math.max(l.bpm, v.bpm), cleanReps: l.cleanReps, best: Math.max(l.best, v.best) };
  }
  const from = r.device ?? 'other';
  const practiceOthers = { ...(local.practiceOthers ?? {}) };
  practiceOthers[from] = r.practice ?? {};
  for (const [dev, p] of Object.entries(r.practiceOthers ?? {})) if (dev !== local.device) practiceOthers[dev] = p;
  return {
    ...local,
    attempts, lessons, items, ladders, practiceOthers,
    takes: byT(local.takes, r.takes, x => `${x.t}-${x.song}`).slice(-200),
    drills: byT(local.drills, r.drills, x => `${x.t}-${x.from}-${x.to}`).slice(-500),
    quizzes: byT(local.quizzes, r.quizzes).slice(-300),
    startedAt: Math.min(local.startedAt, r.startedAt ?? local.startedAt),
    path: local.path ?? r.path,
    progressVersion: PROGRESS_VERSION,
    syncedFrom: { ...(local.syncedFrom ?? {}), [from]: exported },
  };
}

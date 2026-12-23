// Two levels per check ("good enough to move on" / "mastered"), "Move on anyway", the polishing list,
// Refresh selection, Welcome back, and keeping old and synced data working.
import { vi } from 'vitest';
import { checkLevels, levelFor, markText, resolveCheck, type CheckLevels } from '../src/engine/passMarks';
import { lessonById, STAGES, type Check } from '../src/content';
import { store, upgradeData, mergeData, mergeCheckState, PROGRESS_VERSION, type Data, type LessonProgress } from '../src/storage/store';
import { lessonStatus, stageProgress, currentLesson } from '../src/engine/course';
import { lessonPassed, lessonMastered, polishingList, duePolishing, schedulePolish, nextCheckState, tempoLadder, POLISH_GAPS } from '../src/engine/polish';
import { buildSession, nextOpenBlock } from '../src/engine/session';
import { refreshLessons, buildRefresh, quickCheck, keyVisual, pickCheck, daysAway, welcomeBack, REFRESH_ITEMS } from '../src/engine/refresh';

const DAY = 864e5;
const base = (over: Partial<Data> = {}): Data => ({
  settings: { headphones: true, theme: 'system', diagramView: 'chart', sensitivity: 'medium' },
  attempts: {}, takes: [], lessons: {}, items: {}, drills: [], practice: {}, ladders: {}, quizzes: [],
  startedAt: 1000, device: 'mac', progressVersion: PROGRESS_VERSION, ...over,
});
/** Every lesson in these stages passed and mastered (as old data upgrades to). */
const mastered = (...ns: number[]) => {
  const lessons: Data['lessons'] = {};
  for (const st of STAGES) if (ns.includes(st.n)) for (const id of st.lessons) lessons[id] = { status: 'passed', attempts: [] };
  return upgradeData(base({ lessons, progressVersion: undefined }));
};
const lv = (lessonId: string, i: number) => checkLevels(lessonId, lessonById(lessonId)!.checks[i]);
const val = (c: Check) => (c as { target?: number; accuracy?: number; minGreen?: number; pass?: number; clean?: number; need?: number });

describe('pass marks: two levels, all from thresholds.json', () => {
  it('ordinary checks: move-on is lower, mastered is today\'s normal mark', () => {
    const song = checkLevels('x', { type: 'song', song: 'first-steps' });
    expect(val(song.moveOn).minGreen).toBe(0.6);
    expect(val(song.mastered).minGreen).toBe(0.75);
    const strum = checkLevels('x', { type: 'strum', pattern: 'D-D-D-D-', bpm: 70 });
    expect([val(strum.moveOn).accuracy, val(strum.mastered).accuracy]).toEqual([0.6, 0.7]);
    const pick = checkLevels('x', { type: 'pick', chord: 'Am', pattern: 'p i m a', bpm: 60 });
    expect([val(pick.moveOn).accuracy, val(pick.mastered).accuracy]).toEqual([0.6, 0.7]);
    const change = checkLevels('x', { type: 'change', from: 'Em', to: 'Am' });
    expect([val(change.moveOn).target, val(change.mastered).target]).toEqual([21, 30]); // 70% of 30
    expect(val(checkLevels('x', { type: 'change', from: 'Bm', to: 'F' }).moveOn).target).toBe(11); // 70% of 15, rounded
    const quiz = checkLevels('x', { type: 'quiz', questions: [] });
    expect([val(quiz.moveOn).pass, val(quiz.mastered).pass]).toEqual([0.7, 0.8]);
    const chord = checkLevels('x', { type: 'chord', chord: 'Em' });
    expect([val(chord.moveOn).clean, val(chord.mastered).clean, (chord.mastered as { outOf: number }).outOf]).toEqual([3, 4, 5]);
    const notes = checkLevels('x', { type: 'notes', notes: Array(10).fill({ string: 1, fret: 0 }) });
    expect([val(notes.moveOn).need, val(notes.mastered).need]).toEqual([8, 10]);
  });
  it('strict checks: move-on = the normal mark, mastered = the strict mark', () => {
    const song = checkLevels('x', { type: 'song', song: 'first-steps', strict: true });
    expect([val(song.moveOn).minGreen, val(song.mastered).minGreen]).toEqual([0.75, 0.85]);
    const strum = checkLevels('x', { type: 'strum', pattern: 'D-D-D-D-', bpm: 70, strict: true });
    expect([val(strum.moveOn).accuracy, val(strum.mastered).accuracy]).toEqual([0.7, 0.8]);
    const change = checkLevels('x', { type: 'change', from: 'Em', to: 'Am', strict: true });
    expect([val(change.moveOn).target, val(change.mastered).target]).toEqual([30, 35]);
    const quiz = checkLevels('x', { type: 'quiz', questions: [], strict: true });
    expect([val(quiz.moveOn).pass, val(quiz.mastered).pass]).toEqual([0.8, 0.9]);
    expect(song.strict).toBe(true);
  });
  it('tuning, bend and self checks have one level', () => {
    for (const c of [{ type: 'tuning' }, { type: 'self', items: ['a'] }, { type: 'bend', string: 2, fret: 7, semitones: 2 }] as Check[]) {
      const l = checkLevels('x', c);
      expect(l.single, c.type).toBe(true);
      expect(levelFor(l, 1)).toBe('mastered');
    }
  });
  it('lesson exceptions change mastered only; move-on never goes above mastered', () => {
    const power = checkLevels('s5-03-power', { type: 'strum', pattern: 'D-D-D-D-', bpm: 70 });
    expect([val(power.moveOn).accuracy, val(power.mastered).accuracy]).toEqual([0.6, 0.8]);
    const pickSong = checkLevels('s4-05-picking-song', { type: 'song', song: 'first-steps' });
    expect([val(pickSong.moveOn).minGreen, val(pickSong.mastered).minGreen]).toEqual([0.6, 0.7]);
    // the old single pass mark is now the mastered mark (resolveCheck is unchanged)
    expect(val(resolveCheck('s5-03-power', { type: 'strum', pattern: 'D-D-D-D-', bpm: 70 })).accuracy).toBe(0.8);
  });
  it('one try reaches mastered, move-on, or neither', () => {
    const song = checkLevels('x', { type: 'song', song: 'first-steps' });
    expect(levelFor(song, 9 / 12)).toBe('mastered');
    expect(levelFor(song, 8 / 12)).toBe('moveOn');
    expect(levelFor(song, 7 / 12)).toBe('none');
    const change = checkLevels('x', { type: 'change', from: 'Em', to: 'Am' });
    expect([levelFor(change, 30), levelFor(change, 21), levelFor(change, 20.9)]).toEqual(['mastered', 'moveOn', 'none']);
    const quiz = checkLevels('x', { type: 'quiz', questions: Array(10).fill({ q: '', options: [], answer: 0 }) });
    expect([levelFor(quiz, 0.8), levelFor(quiz, 0.7), levelFor(quiz, 0.6)]).toEqual(['mastered', 'moveOn', 'none']);
  });
  it('says what each level needs in words', () => {
    const l = lv('s1-09-em-am', 1);
    expect(markText(l.mastered)).toMatch(/^\d+ of \d+ bars clean and on time at \d+ bpm$/);
    expect(markText(l.moveOn, 'moveOn')).toMatch(/^\d+ of \d+ bars with clean chords \(early or late is fine\)$/);
    expect(markText(lv('s1-09-em-am', 0).moveOn)).toBe('21 clean changes a minute');
  });
});

describe('unlocking with move-on and "Move on anyway"', () => {
  const L = 's1-09-em-am'; // change + song
  const N = 's1-10-flamenco';
  beforeEach(() => { store.update(() => mastered(1)); store.update(d => { const { [L]: _a, [N]: _b, ...rest } = d.lessons; return { ...d, lessons: rest }; }); });

  it('a lesson passes when every check reaches move-on, and the next one opens', () => {
    expect(lessonStatus(store.get(), N)).toBe('locked');
    store.checkResult(L, 0, 'moveOn', 0.75, [], '22 clean changes a minute');
    expect(lessonPassed(store.get(), L)).toBe(false);
    const r = store.checkResult(L, 1, 'mastered', 0.8, []);
    expect(r.newlyPassed).toBe(true);
    expect(lessonStatus(store.get(), L)).toBe('passed');
    expect(lessonStatus(store.get(), N)).toBe('open');
    expect(lessonMastered(store.get(), L)).toBe(false);
    // the move-on check is on the polishing list, the mastered one isn't
    expect(polishingList(store.get()).map(p => `${p.lesson.id}#${p.index}`)).toEqual([`${L}#0`]);
    expect(store.get().lessons[L].levels?.[0].bestText).toBe('22 clean changes a minute');
  });
  it('three failed tries, then "Move on anyway" counts for unlocking and goes on the polishing list', () => {
    for (let k = 0; k < 3; k++) store.checkResult(L, 1, 'none', 0.3, ['x']);
    expect(store.get().lessons[L].levels?.[1].fails).toBe(3);
    store.checkResult(L, 0, 'mastered', 1, []);
    expect(lessonPassed(store.get(), L)).toBe(false);
    expect(store.skipCheck(L, 1)).toBe(true);
    expect(lessonPassed(store.get(), L)).toBe(true);
    expect(lessonStatus(store.get(), N)).toBe('open');
    const list = polishingList(store.get());
    expect(list).toHaveLength(1);
    expect(list[0].why).toBe('skipped');
    // reaching mastered later takes it off the list
    store.checkResult(L, 1, 'mastered', 0.9, [], undefined, 'polish');
    expect(polishingList(store.get())).toHaveLength(0);
    expect(lessonMastered(store.get(), L)).toBe(true);
  });
  it('strict checks (checkpoints, graduations) can\'t be skipped', () => {
    store.update(() => mastered(1, 2));
    const C = 's3-11-checkpoint';
    const strictIdx = lessonById(C)!.checks.findIndex(c => 'strict' in c && c.strict);
    expect(store.skipCheck(C, strictIdx)).toBe(false);
    expect(store.get().lessons[C]?.levels?.[strictIdx]?.skipped).toBeFalsy();
    // and a skipped flag that somehow got there (e.g. hand-edited backup) still doesn't count
    const lp: LessonProgress = { status: 'started', attempts: [], checks: {}, levels: {} };
    lessonById(C)!.checks.forEach((_, i) => { lp.checks![i] = i !== strictIdx; lp.levels![i] = { skipped: true }; });
    expect(lessonPassed({ lessons: { [C]: lp } }, C)).toBe(false);
    // an ordinary check in the same checkpoint can be
    expect(store.skipCheck(C, 0)).toBe(true);
  });
  it('stage cards count passed and mastered lessons', () => {
    store.checkResult(L, 0, 'moveOn', 0.75, []);
    store.checkResult(L, 1, 'moveOn', 0.65, []);
    const s1 = stageProgress(store.get()).find(s => s.stage.n === 1)!;
    expect(s1.passed).toBe(s1.total - 1); // s1-10 not done
    expect(s1.mastered).toBe(s1.total - 2);
  });
});

describe('polishing list scheduling', () => {
  const t = 1_700_000_000_000;
  it('comes back after 1, 3, 7, 14 days, sooner after a weak try', () => {
    let p = schedulePolish(undefined, 'start', t);
    expect(p).toMatchObject({ step: 0, due: t + DAY });
    p = schedulePolish(p, 'good', t + DAY);
    expect(p).toMatchObject({ step: 1, due: t + DAY + 3 * DAY });
    p = schedulePolish(p, 'good', t + 4 * DAY);
    expect(p.step).toBe(2);
    expect(p.due).toBe(t + 4 * DAY + 7 * DAY);
    const early = schedulePolish(p, 'good', t + 5 * DAY); // practised early: no step up
    expect(early.step).toBe(2);
    p = schedulePolish(p, 'good', t + 11 * DAY);
    expect(p.step).toBe(3);
    expect(schedulePolish(p, 'good', p.due).step).toBe(3); // stays at 14 days
    const weak = schedulePolish(p, 'weak', t + 30 * DAY);
    expect(weak).toMatchObject({ step: 2, due: t + 30 * DAY + DAY });
    expect(POLISH_GAPS).toEqual([1, 3, 7, 14]);
  });
  it('slipping in a refresh puts it back on the list; only a full-length check takes it off again', () => {
    let s = nextCheckState({ mastered: true }, { level: 'none', score: 0.3, source: 'quick', counted: true, t });
    expect(s.mastered).toBe(true);
    expect(s.polish?.off).toBeFalsy();
    // a good short refresh check only pushes the next review further out
    s = nextCheckState(s, { level: 'mastered', score: 1, source: 'quick', counted: true, t: t + DAY });
    expect(s.polish?.off).toBeFalsy();
    expect(s.polish!.due).toBeGreaterThan(t + DAY);
    s = nextCheckState(s, { level: 'mastered', score: 1, source: 'polish', counted: true, t: t + 2 * DAY });
    expect(s.polish?.off).toBe(true);
    // a quick check never passes a check that hasn't been passed in its lesson
    expect(nextCheckState(undefined, { level: 'mastered', score: 1, source: 'quick', counted: false, t })).toEqual({});
  });
  it('sessions bring due polishing items back without crowding out the next lesson', () => {
    const d = mastered(1);
    const now = Date.now();
    d.lessons['s1-09-em-am'].levels![1] = { polish: { step: 0, due: now - 1000, t: now - DAY } };
    d.lessons['s1-09-em-am'].levels![1].mastered = false;
    d.lessons['s1-10-flamenco'] = { status: 'started', attempts: [] };
    expect(duePolishing(d, now).map(p => p.index)).toEqual([1]);
    for (const m of [15, 30, 45] as const) {
      const s = buildSession(m, d);
      expect(s.blocks.some(b => b.kind === 'polish' && b.ref === 's1-09-em-am#1'), `${m} min`).toBe(true);
      expect(s.blocks.some(b => b.kind === 'new'), `${m} min`).toBe(true);
    }
    // open-ended: one polishing block, then the new lesson
    const first = nextOpenBlock(d, ['warmup']);
    expect(first.kind).toBe('polish');
    expect(nextOpenBlock(d, ['warmup', 'polish'], ['s1-09-em-am#1']).kind).toBe('new');
    // not due yet: not in the session
    d.lessons['s1-09-em-am'].levels![1].polish!.due = now + 3 * DAY;
    expect(buildSession(30, d).blocks.some(b => b.kind === 'polish')).toBe(false);
    expect(polishingList(d)).toHaveLength(1);
  });
  it('a song gets a tempo ladder from just below the last good tempo up to the mastered tempo', () => {
    const takes = [{ song: 's', bpm: 70, statuses: ['green', 'green', 'red', 'green', 'green'] as never }, { song: 's', bpm: 80, statuses: ['red', 'red', 'green'] as never }];
    expect(tempoLadder(takes, 's', 90, 0.6)).toEqual([65, 70, 75, 80, 85, 90]);
    expect(tempoLadder([], 's', 90, 0.6)).toEqual([70, 75, 80, 85, 90]);
    expect(tempoLadder([{ song: 's', bpm: 95, statuses: ['green'] as never }], 's', 90, 0.6)).toEqual([90]);
  });
});

describe('Refresh', () => {
  const now = Date.now();
  const withTimes = () => {
    const d = mastered(1, 2);
    const at = (id: string, daysAgo: number) => { d.lessons[id] = { ...d.lessons[id], attempts: [{ t: now - daysAgo * DAY, passed: true, score: 1, shortfall: [] }] }; };
    STAGES[0].lessons.forEach(id => at(id, 60));
    STAGES[1].lessons.forEach((id, i) => at(id, 30 - i)); // stage 2: 30..22 days ago
    return d;
  };
  it('recent = lessons worked on within two weeks of your last practice, newest first', () => {
    const d = withTimes();
    const r = refreshLessons(d, { kind: 'recent' }, now);
    expect(r[0].id).toBe(STAGES[1].lessons.slice(-1)[0]);
    expect(r.every(l => l.stage === 2)).toBe(true); // stage 1 was 60 days ago
    expect(r.length).toBe(STAGES[1].lessons.length);
  });
  it('everything so far = all passed lessons, older and weaker first', () => {
    const d = withTimes();
    d.items['chord:Em'] = { strength: 0.1, box: 0, due: 0, last: now - 60 * DAY, count: 3, history: [] };
    const r = refreshLessons(d, { kind: 'everything' }, now);
    expect(r.length).toBe(STAGES[0].lessons.length + STAGES[1].lessons.length);
    expect(r[0].id).toBe('s1-07-em'); // old and weak
    expect(r.findIndex(l => l.stage === 1)).toBeLessThan(r.findIndex(l => l.stage === 2));
  });
  it('pick a stage = that stage\'s lessons you have worked on', () => {
    const d = withTimes();
    expect(refreshLessons(d, { kind: 'stage', stage: 2 }, now).map(l => l.id)).toEqual(STAGES[1].lessons);
    expect(refreshLessons(d, { kind: 'stage', stage: 5 }, now)).toEqual([]);
  });
  it('length decides how many skills; each gets one quick check (polishing items first)', () => {
    const d = withTimes();
    for (const m of [5, 10, 15] as const) expect(buildRefresh(d, { kind: 'everything' }, m, now)).toHaveLength(REFRESH_ITEMS[m]);
    expect(pickCheck(d, lessonById('s1-04-tuning')!)).toBeNull(); // tuning isn't refreshed
    const L = lessonById('s2-07-changes')!;
    expect(pickCheck(d, L)).toBe(0);
    d.lessons[L.id].levels![1] = { ...d.lessons[L.id].levels![1], polish: { step: 0, due: 0, t: 1 } }; // slipped
    expect(pickCheck(d, L)).toBe(1);
  });
  it('quick checks are shorter but keep the standards', () => {
    const chord = quickCheck('x', { type: 'chord', chord: 'Em' });
    expect([val(chord.moveOn).clean, val(chord.mastered).clean, (chord.mastered as { outOf: number }).outOf]).toEqual([2, 3, 3]);
    const change = quickCheck('x', { type: 'change', from: 'Em', to: 'Am' });
    expect((change.mastered as { seconds: number }).seconds).toBe(30);
    expect(val(change.mastered).target).toBe(30); // still per minute
    expect((quickCheck('x', { type: 'strum', pattern: 'D-D-D-D-', bpm: 70 }).mastered as { bars: number }).bars).toBe(2);
    expect((quickCheck('x', { type: 'song', song: 'first-steps' }).mastered as { bars: number }).bars).toBe(4);
    const qs = Array.from({ length: 6 }, (_, i) => ({ q: `q${i}`, options: ['a', 'b'], answer: 0 }));
    const quiz = quickCheck('x', { type: 'quiz', questions: qs }, 42);
    expect((quiz.mastered as { questions: unknown[] }).questions).toHaveLength(3);
    expect((quiz.moveOn as { questions: unknown[] }).questions).toEqual((quiz.mastered as { questions: unknown[] }).questions);
    expect([levelFor(quiz, 3 / 3), levelFor(quiz, 2 / 3), levelFor(quiz, 1 / 3)]).toEqual(['mastered', 'moveOn', 'none']);
    const notes = quickCheck('x', { type: 'notes', notes: Array(10).fill({ string: 1, fret: 0 }) });
    expect([(notes.mastered as { notes: unknown[] }).notes.length, val(notes.moveOn).need, val(notes.mastered).need]).toEqual([5, 4, 5]);
  });
  it('the reminder card uses the lesson\'s own visual', () => {
    expect(keyVisual(lessonById('s1-07-em')!)).toBe('::chord Em');
    expect(keyVisual(lessonById('s2-05-counting')!)).toMatch(/^::(strum|metronome|tab)/);
  });
  it('quick results never promote to mastered (too short), but do add slipped skills', () => {
    store.update(() => mastered(1));
    store.update(d => ({ ...d, lessons: { ...d.lessons, 's1-07-em': { status: 'passed', attempts: [], checks: { 0: true }, levels: { 0: { polish: { step: 0, due: 0, t: 1 } } } } } }));
    expect(polishingList(store.get())).toHaveLength(1);
    expect(store.checkResult('s1-07-em', 0, 'mastered', 1, [], undefined, 'quick').promoted).toBeFalsy();
    expect(polishingList(store.get())).toHaveLength(1);
    expect(polishingList(store.get())[0].due).toBeGreaterThan(Date.now()); // but its next review moves out
    expect(store.checkResult('s1-08-am', 0, 'none', 0.2, [], undefined, 'quick').addedToPolishing).toBe(true);
    expect(polishingList(store.get())[0].why).toBe('slipped');
    // a quick check doesn't count as a lesson attempt
    expect(store.get().lessons['s1-08-am'].attempts).toHaveLength(0);
  });
});

describe('Welcome back', () => {
  afterEach(() => vi.useRealTimers());
  it('after 5+ days away, Today suggests a refresh', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-09T10:00:00'));
    const now = Date.now();
    const d = mastered(1);
    d.lessons['s1-09-em-am'].attempts = [{ t: now - 7 * DAY, passed: true, score: 1, shortfall: [] }];
    d.practice = { '2026-12-02': 900 };
    expect(daysAway(d, now)).toBe(7);
    expect(welcomeBack(d, now)).toBe(true);
    d.practice['2026-12-07'] = 600;
    expect(daysAway(d, now)).toBe(2);
    expect(welcomeBack(d, now)).toBe(false);
    expect(daysAway(base(), now)).toBeNull();
    expect(welcomeBack(base(), now)).toBe(false);
  });
});

describe('old data and syncing', () => {
  it('old data loads: passed lessons are mastered, nothing lands on the polishing list', () => {
    const old = { ...base(), progressVersion: undefined, lessons: {
      's1-09-em-am': { status: 'passed', attempts: [], checks: { 0: true, 1: true } },
      's1-07-em': { status: 'passed', attempts: [] },
      's2-07-changes': { status: 'started', attempts: [], checks: { 0: true } },
    } } as unknown as Data;
    const d = upgradeData(old);
    expect(d.progressVersion).toBe(PROGRESS_VERSION);
    expect(lessonMastered(d, 's1-09-em-am')).toBe(true);
    expect(lessonMastered(d, 's1-07-em')).toBe(true);
    expect(d.lessons['s1-07-em'].checks).toEqual({ 0: true });
    expect(d.lessons['s2-07-changes'].levels).toEqual({ 0: { mastered: true } });
    expect(polishingList(d)).toEqual([]);
    expect(lessonStatus(d, 's1-09-em-am')).toBe('passed');
    // upgrading twice changes nothing; new data isn't touched
    expect(upgradeData(d)).toBe(d);
    // course functions still work on data without the new fields at all
    expect(currentLesson({ lessons: {} } as unknown as Data)?.id).toBe(STAGES[0].lessons[0]);
  });
  it('merges the new fields: OR for mastered/skipped, max for tries and best, newest polishing schedule', () => {
    const lp = (levels: LessonProgress['levels'], checks: LessonProgress['checks'] = { 0: true, 1: true }): LessonProgress => ({ status: 'passed', attempts: [], checks, levels });
    const mac = base({ device: 'mac', lessons: { 's1-09-em-am': lp({ 0: { mastered: true, fails: 1, best: 0.9, bestText: 'mac best', polish: { step: 1, due: 50, t: 10, off: true } }, 1: { fails: 4, polish: { step: 2, due: 99, t: 30 } } }) } });
    const phone = base({ device: 'phone', lessons: { 's1-09-em-am': lp({ 0: { fails: 3, best: 0.7, bestText: 'phone', polish: { step: 0, due: 5, t: 20 } }, 1: { skipped: true, best: 0.5, polish: { step: 0, due: 40, t: 25 } } }, { 0: true }) } });
    const m = mergeData(mac, phone, '2026-12-01T00:00:00Z').lessons['s1-09-em-am'];
    expect(m.levels![0]).toEqual({ mastered: true, skipped: false, fails: 3, best: 0.9, bestText: 'mac best', polish: { step: 0, due: 5, t: 20 } });
    expect(m.levels![1]).toEqual({ mastered: false, skipped: true, fails: 4, best: 0.5, bestText: undefined, polish: { step: 2, due: 99, t: 30 } });
    expect(m.checks).toEqual({ 0: true, 1: true });
    expect(mergeCheckState(undefined, { mastered: true })).toEqual({ mastered: true });
  });
  it('an old backup from the other device is upgraded before merging', () => {
    const mac = base({ device: 'mac', lessons: { 's1-07-em': { status: 'passed', attempts: [], checks: { 0: true }, levels: { 0: { polish: { step: 0, due: 1, t: 1 } } } } } });
    const oldPhone = { ...base({ device: 'phone' }), progressVersion: undefined, lessons: { 's1-07-em': { status: 'passed', attempts: [], checks: { 0: true } }, 's1-08-am': { status: 'passed', attempts: [] } } } as unknown as Data;
    const m = mergeData(mac, oldPhone, '2026-12-01T00:00:00Z');
    expect(m.progressVersion).toBe(PROGRESS_VERSION);
    expect(m.lessons['s1-07-em'].levels![0].mastered).toBe(true); // passed on the old phone = mastered
    expect(lessonMastered(m, 's1-08-am')).toBe(true);
  });
  it('checks combined from both devices complete a lesson', () => {
    const a = base({ device: 'mac', lessons: { 's1-09-em-am': { status: 'started', attempts: [], checks: { 0: true } } } });
    const b = base({ device: 'phone', lessons: { 's1-09-em-am': { status: 'started', attempts: [], checks: {}, levels: { 1: { skipped: true } } } } });
    expect(lessonPassed(mergeData(a, b, '2026-12-01T00:00:00Z'), 's1-09-em-am')).toBe(true);
  });
});

// keep the type import used
export type _L = CheckLevels;

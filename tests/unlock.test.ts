import { lessonStatus, currentLesson, openLessons, lessonAfter } from '../src/engine/course';
import { STAGES } from '../src/content';
import type { Data } from '../src/storage/store';

const passStages = (...ns: number[]) => {
  const lessons: Data['lessons'] = {};
  for (const st of STAGES) if (ns.includes(st.n)) for (const id of st.lessons) lessons[id] = { status: 'passed', attempts: [] };
  return { lessons } as unknown as Data;
};
const first = (n: number) => STAGES.find(s => s.n === n)!.lessons[0];

describe('course unlocking', () => {
  it('starts with only the first lesson open', () => {
    const d = passStages();
    expect(lessonStatus(d, first(1))).toBe('open');
    expect(lessonStatus(d, STAGES[0].lessons[1])).toBe('locked');
    expect(lessonStatus(d, first(2))).toBe('locked');
    expect(currentLesson(d)?.id).toBe(first(1));
  });
  it('opens the next stage when the previous one is finished', () => {
    const d = passStages(1, 2, 3);
    expect(lessonStatus(d, first(4))).toBe('open');
    expect(lessonStatus(d, first(5))).toBe('locked');
  });
  it('opens the three intermediate tracks side by side after stage 5', () => {
    const d = passStages(1, 2, 3, 4, 5);
    for (const n of [6, 7, 9, 10, 11]) expect(lessonStatus(d, first(n)), `stage ${n}`).toBe('open');
    expect(lessonStatus(d, first(8))).toBe('locked'); // reading needs stage 6
    expect(openLessons(d).length).toBe(5);
  });
  it('advanced stages wait for all their prerequisites', () => {
    expect(lessonStatus(passStages(1, 2, 3, 4, 5, 6), first(12))).toBe('locked');
    expect(lessonStatus(passStages(1, 2, 3, 4, 5, 6, 7), first(12))).toBe('open');
    expect(lessonStatus(passStages(1, 2, 3, 4, 5, 6, 7, 9), first(14))).toBe('locked'); // needs reading (8) too
    expect(lessonStatus(passStages(1, 2, 3, 4, 5, 6, 7, 8, 9), first(14))).toBe('open');
  });
  it('after a stage\'s last lesson, the next suggestion is an open lesson', () => {
    const d = passStages(1, 2, 3, 4, 5, 6);
    const last6 = STAGES.find(s => s.n === 6)!.lessons.slice(-1)[0];
    expect(lessonStatus(d, lessonAfter(d, last6)!.id)).toBe('open');
  });
  it('carries on in the stage you were last working in', () => {
    const d = passStages(1, 2, 3, 4, 5);
    const s7 = STAGES.find(s => s.n === 7)!.lessons;
    d.lessons[s7[0]] = { status: 'passed', attempts: [] } as never;
    expect(currentLesson({ ...d, lastLesson: s7[0] } as Data)?.id).toBe(s7[1]);
    expect(currentLesson(d)?.stage).toBe(6); // nothing worked on yet: first open in course order
  });
});

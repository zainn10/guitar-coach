import { store, mergeCheckState, type CheckState } from '../src/storage/store';
import { trendLine } from '../src/checks/ScoreTrend';
import { songTrend } from '../src/screens/Songs';

describe('score history on checks', () => {
  it('keeps the last 12 tries per check, with level and words; refresh checks are not counted', () => {
    store.update(d => ({ ...d, lessons: {} }));
    for (let k = 0; k < 14; k++) store.checkResult('s3-06-songs', 0, k > 12 ? 'moveOn' : 'none', 0.3 + k * 0.02, [], `${k} of 12 bars solid`, 'lesson');
    store.checkResult('s3-06-songs', 0, 'none', 0.1, [], 'quick one', 'quick');
    const st = store.get().lessons['s3-06-songs'].levels![0];
    expect(st.recent).toHaveLength(12);
    expect(st.recent!.at(-1)).toMatchObject({ level: 'moveOn', text: '13 of 12 bars solid' });
    expect(st.recent!.some(r => r.text === 'quick one')).toBe(false);
    expect(st.best).toBeCloseTo(0.3 + 13 * 0.02);
  });
  it('merges histories from Mac and phone without duplicates', () => {
    const a: CheckState = { recent: [{ t: 1, score: .2, level: 'none' }, { t: 3, score: .5, level: 'none' }] };
    const b: CheckState = { recent: [{ t: 2, score: .4, level: 'none' }, { t: 3, score: .5, level: 'none' }] };
    expect(mergeCheckState(a, b).recent!.map(r => r.t)).toEqual([1, 2, 3]);
  });
  it('says plainly whether you improved', () => {
    const mk = (...s: number[]): CheckState => ({ recent: s.map((score, i) => ({ t: i, score, level: 'none' as const })) });
    expect(trendLine(mk(0.5))).toMatch(/First try/);
    expect(trendLine(mk(0.4, 0.5, 0.7))).toMatch(/New best! Up from 50%/);
    expect(trendLine(mk(0.8, 0.4, 0.6))).toMatch(/Better than your last try \(40% → 60%\)/);
    expect(trendLine(mk(0.8, 0.6))).toMatch(/best is still 80%/);
    expect(trendLine(undefined)).toBeNull();
  });
  it('song play-alongs show best and history from saved takes', () => {
    const t = (n: number, g: number, bpm = 75) => ({ t: n, song: 'campfire-four', statuses: Array.from({ length: 8 }, (_, i) => (i < g ? 'green' : 'amber')) as ('green' | 'amber')[], headline: '', meanAbsOffsetMs: null, latencyMs: 0, bpm });
    const st = songTrend([t(1, 3), t(2, 6), t(3, 5)], 'campfire-four')!;
    expect(st.best).toBe(6 / 8);
    expect(st.bestText).toBe('6 of 8 bars solid at 75 bpm');
    expect(st.recent!.map(r => r.level)).toEqual(['none', 'mastered', 'moveOn']);
    expect(songTrend([], 'campfire-four')).toBeUndefined();
  });
});

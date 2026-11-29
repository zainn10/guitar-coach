// Checks every content file: lessons parse, and everything they reference exists.
import { CONTENT_PROBLEMS, LESSONS, CHORDS, SONGS, COURSE_ORDER, songById } from '../src/content';
import troubles from '../content/troubles.json';
import { MISTAKES } from '../src/visuals/Mistakes';
import { SCALES } from '../src/visuals/Fretboard';
import { parseTab } from '../src/visuals/Tab';
import { parseStaff } from '../src/visuals/staffParse';
import { chordStrings } from '../src/audio/notes';
import goals from '../content/goals.json';

const trIds = new Set(troubles.troubles.map(t => t.id));
const chordIds = new Set(CHORDS.map(c => c.id));

describe('course content', () => {
  it('has no structural problems', () => expect(CONTENT_PROBLEMS).toEqual([]));
  it('every lesson in course order exists, ordered by stage', () => {
    expect(COURSE_ORDER.length).toBe(LESSONS.length);
    const stages = COURSE_ORDER.map(id => LESSONS.find(l => l.id === id)!.stage);
    expect([...stages].sort((a, b) => a - b)).toEqual(stages);
  });
  it('every lesson ends with at least one check (except none)', () => {
    for (const l of LESSONS) expect(l.checks.length, l.id).toBeGreaterThan(0);
  });
  it('every visual in every lesson refers to something real', () => {
    const problems: string[] = [];
    for (const l of LESSONS) {
      const lines = l.body.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const t = lines[i].trim();
        if (!t.startsWith('::')) continue;
        const [name, ...args] = t.slice(2).split(/\s+/);
        const plain = args.filter(a => !a.includes('='));
        const kv = Object.fromEntries(args.filter(a => a.includes('=')).map(a => a.split('=')));
        const need = (ok: boolean, what: string) => { if (!ok) problems.push(`${l.id}: ${what}`); };
        switch (name) {
          case 'chord': case 'listen': if (!kv.notes) plain.forEach(c => need(chordIds.has(c), `unknown chord ${c}`)); break;
          case 'build': need(chordIds.has(plain[0]), `unknown chord ${plain[0]}`); need(!!CHORDS.find(c => c.id === plain[0])?.steps, `no build steps for ${plain[0]}`); break;
          case 'change': plain.forEach(c => need(chordIds.has(c), `unknown chord ${c}`)); break;
          case 'strum': (kv.chords ?? 'G').split(',').forEach((c: string) => need(chordIds.has(c), `unknown chord ${c}`)); need(/^[DUX-]+$/.test(plain[0]), `bad pattern ${plain[0]}`); break;
          case 'pick': if (kv.chord) need(chordIds.has(kv.chord), `unknown chord ${kv.chord}`); break;
          case 'mistake': plain.forEach(m => need(!!MISTAKES[m], `unknown mistake ${m}`)); break;
          case 'trouble': plain.forEach(m => need(trIds.has(m), `unknown trouble ${m}`)); break;
          case 'scale': need(!!SCALES[plain[0]], `unknown scale ${plain[0]}`); break;
          case 'song': need(!!songById(plain[0]), `unknown song ${plain[0]}`); break;
          case 'tab': {
            const body: string[] = [];
            while (++i < lines.length && lines[i].trim() !== '::end') body.push(lines[i]);
            need(parseTab(body.join('\n')).length > 0, 'tab did not parse');
            break;
          }
          case 'staff': {
            const body: string[] = [];
            while (++i < lines.length && lines[i].trim() !== '::end') body.push(lines[i]);
            const r = parseStaff(body.join('\n'), kv.time ?? '4/4');
            r.errors.forEach(e => problems.push(`${l.id}: staff ${e}`));
            break;
          }
          case 'compas': {
            const beats = +(kv.beats ?? 12);
            need(beats >= 2 && beats <= 16, 'compas beats must be 2-16');
            (kv.accents ?? '').split(',').filter(Boolean).forEach((a: string) => need(+a >= 1 && +a <= beats, `compas accent ${a} out of range`));
            break;
          }
          case 'rasgueado': case 'hand': case 'fretboard': case 'guitar': case 'posture': case 'bend': case 'metronome':
          case 'tip': case 'flamenco': case 'warn': case 'goal': break;
          default: problems.push(`${l.id}: unknown visual ::${name}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
  it('every chord taught has a sensible shape', () => {
    for (const c of CHORDS) {
      const s = chordStrings(c);
      expect(s.filter(x => x.midi !== null).length, c.id).toBeGreaterThanOrEqual(3);
      for (const x of s) if (x.fret && x.fret > 0) expect(x.finger, `${c.id} string ${x.string} needs a finger`).not.toBeNull();
    }
  });
  it('every song is chords only and unlockable', () => {
    const taught = new Set(LESSONS.flatMap(l => l.chords));
    for (const s of SONGS) for (const bar of s.bars) for (const c of bar.split(' ')) expect(taught.has(c), `${s.id} uses ${c}, which no lesson teaches`).toBe(true);
  });
  it('goal readiness refers to real lessons and songs', () => {
    for (const g of goals.goals) for (const n of g.needs as { lesson?: string; song?: string }[]) {
      if (n.lesson) expect(COURSE_ORDER.includes(n.lesson), n.lesson).toBe(true);
      if (n.song) expect(!!songById(n.song), n.song).toBe(true);
    }
  });
});

describe('pass marks live in one place', () => {
  it('no lesson sets its own pass mark (they come from thresholds.json)', async () => {
    const { CENTRAL_FIELDS } = await import('../src/engine/passMarks');
    const { LESSONS } = await import('../src/content');
    const bad = LESSONS.flatMap(l => l.checks.flatMap(c => CENTRAL_FIELDS.filter(k => k in c).map(k => `${l.id}: ${k}`)));
    expect(bad).toEqual([]);
  });
  it('strum checks with beats= have a pattern that divides into the beats', async () => {
    const { LESSONS } = await import('../src/content');
    const bad = LESSONS.flatMap(l => l.checks.filter(c => c.type === 'strum' && c.pattern.replace(/\s/g, '').length % (c.beats ?? 4) !== 0).map(() => l.id));
    expect(bad).toEqual([]);
  });
  it('every per-lesson exception names a real lesson', async () => {
    const { LESSONS, THRESHOLDS } = await import('../src/content');
    const ids = new Set(LESSONS.map(l => l.id));
    const extra = Object.keys((THRESHOLDS.mastery as { lessons?: object }).lessons ?? {}).filter(k => k !== '_about' && !ids.has(k));
    expect(extra).toEqual([]);
  });
  it('checkpoints are stricter and lessons follow the central numbers', async () => {
    const { resolveCheck } = await import('../src/engine/passMarks');
    const a = resolveCheck('x', { type: 'change', from: 'Em', to: 'Am' }) as { target: number };
    const b = resolveCheck('x', { type: 'change', from: 'Am', to: 'Em', strict: true }) as { target: number };
    expect(a.target).toBe(30);
    expect(b.target).toBeGreaterThan(a.target);
    expect((resolveCheck('s5-03-power', { type: 'strum', pattern: 'D-D-D-D-', bpm: 70 }) as { accuracy: number }).accuracy).toBe(0.8);
  });
});

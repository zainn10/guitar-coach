import { STAGES, PATHS, lessonById, chordById } from '../content';
import { lessonStatus, stageProgress, lessonAfter, stageOpen, stageRequires } from '../engine/course';
import { LessonBody } from '../visuals/LessonBody';
import { ChordDiagram, chordText } from '../visuals/ChordDiagram';
import { LessonChecks } from '../checks/Checks';
import { AskClaude } from '../ask/AskClaude';
import { Card, useStore } from '../ui';
import { store } from '../storage/store';
import { COURSE_ORDER } from '../content';
import { useEffect, useRef, useState } from 'react';
import { ReadAloud } from '../visuals/ReadAloud';

const LEVELS: { id: 'beginner' | 'intermediate' | 'advanced'; title: string; intro: string }[] = [
  { id: 'beginner', title: 'Beginner', intro: 'From your very first chord to strumming and fingerpicking real songs. Ends with the Beginner graduation.' },
  { id: 'intermediate', title: 'Intermediate', intro: 'Barre chords, theory you can use, rhythm in depth and reading music, plus three tracks to choose from: classical, lead and flamenco.' },
  { id: 'advanced', title: 'Advanced', intro: 'The whole fretboard, advanced harmony, advanced tracks and musicianship, up to the final graduation.' },
];

export function Course() {
  const d = useStore();
  const stages = stageProgress(d);
  // stages you can work in right now (open, not finished) start unfolded; tap any other to look inside
  const active = STAGES.filter((st, i) => !stages[i].done && stageOpen(d, st.n)).map(st => st.n);
  const [openStages, setOpenStages] = useState<number[]>(active.slice(0, 3));
  const toggle = (n: number) => setOpenStages(o => o.includes(n) ? o.filter(x => x !== n) : [...o, n]);
  const titleOf = (n: number) => STAGES.find(s => s.n === n)?.title ?? `Stage ${n}`;
  return (
    <div className="stack">
      <header className="page-head">
        <h1>Course</h1>
        <p className="lead">{STAGES.length} stages, from your first chord to advanced classical, lead and flamenco playing. Each lesson ends with a check you must pass before the next opens, and every stage ends with a checkpoint, so each skill is solid before you build on it. You can always go back.</p>
      </header>
      {LEVELS.map(lv => {
        const inLevel = STAGES.map((st, i) => ({ st, p: stages[i] })).filter(x => x.st.level === lv.id);
        if (!inLevel.length) return null;
        const passed = inLevel.reduce((a, x) => a + x.p.passed, 0), total = inLevel.reduce((a, x) => a + x.p.total, 0);
        return (
          <section key={lv.id} className={`level level-${lv.id}`}>
            <div className="level-head">
              <h2>{lv.title}</h2>
              <span className="small muted">{passed}/{total} lessons</span>
              <p className="muted">{lv.intro}</p>
            </div>
            {inLevel.map(({ st, p }) => {
              const open = stageOpen(d, st.n);
              const isOpen = openStages.includes(st.n);
              const here = active.includes(st.n);
              const track = st.title.startsWith('Track:');
              const needs = stageRequires(st.n).filter(r => !stages[STAGES.findIndex(x => x.n === r)]?.done);
              return (
                <section key={st.n} className={`stage-card ${open ? '' : 'locked'} ${here ? 'current' : ''}`}>
                  <button className="stage-head stage-toggle" onClick={() => toggle(st.n)} aria-expanded={isOpen}>
                    <span className="stage-num">{p.done ? '✓' : st.n}</span>
                    <div>
                      <h2>{track && <span className="track-tag">Track</span>}{st.title.replace(/^Track:\s*/, '')}{here && <span className="now-tag">{p.passed ? "You're here" : 'Open'}</span>}</h2>
                      <p className="muted">{st.intro}</p>
                      {!open && needs.length > 0 && <p className="small muted needs">🔒 Opens after: {needs.map(n => `${n}. ${titleOf(n).replace(/^Track:\s*/, '')}`).join(' and ')}</p>}
                    </div>
                    <span className="small muted stage-count">{p.passed}/{p.total} <span aria-hidden>{isOpen ? '▴' : '▾'}</span></span>
                  </button>
                  {isOpen && <ol className="lesson-list">
                    {st.lessons.map(id => {
                      const l = lessonById(id)!;
                      const s = lessonStatus(d, id);
                      const checkpoint = /checkpoint|graduation/i.test(id);
                      return (
                        <li key={id} className={`ls-${s} ${l.flamenco ? 'flam' : ''} ${checkpoint ? 'checkpoint' : ''}`}>
                          {s === 'locked'
                            ? <span className="lesson-row"><span className="ls-dot">🔒</span><span className="ls-title">{checkpoint && <span className="cp-tag">Checkpoint</span>}{l.title}</span><span className="small muted">{l.minutes} min</span></span>
                            : <a className="lesson-row" href={`#lesson/${id}`}><span className="ls-dot">{s === 'passed' ? '✓' : '●'}</span><span className="ls-title">{checkpoint && <span className="cp-tag">Checkpoint</span>}{l.flamenco && <span className="flam-tag">Flamenco</span>}{l.title}</span><span className="small muted">{l.minutes} min</span></a>}
                        </li>
                      );
                    })}
                  </ol>}
                </section>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

export function PathChooser({ enabled }: { enabled: boolean }) {
  const d = useStore();
  return (
    <div className="path-grid">
      {PATHS.map(p => (
        <div key={p.id} className={`path-card ${d.path === p.id ? 'on' : ''}`}>
          <h3>{p.title}</h3>
          <p className="small">{p.summary}</p>
          <ul className="small">{p.next.map(n => <li key={n}>{n}</li>)}</ul>
          <button className="btn" disabled={!enabled} onClick={() => store.update(x => ({ ...x, path: p.id }))}>{d.path === p.id ? 'Your path ✓' : enabled ? 'Choose this path' : 'Unlocks after Stage 6'}</button>
        </div>
      ))}
    </div>
  );
}

export function LessonPage({ id }: { id: string }) {
  const d = useStore();
  const l = lessonById(id);
  const readRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (l && lessonStatus(store.get(), id) !== 'locked') store.openLesson(id); window.scrollTo(0, 0); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!l) return <p>Lesson not found. <a href="#course">Back to the course</a></p>;
  const status = lessonStatus(d, id);
  const i = COURSE_ORDER.indexOf(id);
  const prev = COURSE_ORDER[i - 1], next = lessonAfter(d, id)?.id;
  const st = STAGES.find(s => s.n === l.stage)!;
  if (status === 'locked') return (
    <div className="stack">
      <a className="back-link" href="#course">← Course</a>
      <Card><h1>🔒 {l.title}</h1><p>This lesson unlocks when you pass the one before it. No skipping ahead: each step builds on the last.</p>{prev && <a className="btn primary" href={`#lesson/${prev}`}>Go to the previous lesson</a>}</Card>
    </div>
  );
  return (
    <div className="lesson-layout">
    <div className="stack lesson-page">
      <a className="back-link" href="#course">← Course · Stage {st.n}: {st.title}</a>
      <div ref={readRef} className="stack">
      <header className="page-head">
        <p className="eyebrow">{l.flamenco ? 'Flamenco corner · ' : ''}Stage {l.stage} · about {l.minutes} min{status === 'passed' ? ' · ✓ passed' : ''}</p>
        <h1>{l.title}</h1>
        {l.summary && <p className="lead">{l.summary}</p>}
        {l.checks.length > 0 && status !== 'passed' && <button className="btn link jump-check" data-noread onClick={() => document.getElementById('lesson-check')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Jump to the check ↓</button>}
      </header>
      <ReadAloud key={id} target={readRef} />
      <LessonBody text={l.body} />
      </div>
      <AskClaude context={`Lesson "${l.title}" (Stage ${l.stage}). ${l.summary}`} label="Stuck? Ask Claude about this lesson" />
      <LessonChecks lesson={l} />
      <nav className="lesson-nav">
        {prev ? <a className="btn" href={`#lesson/${prev}`}>← {lessonById(prev)?.title}</a> : <span />}
        {next && (status === 'passed'
          ? (l.checks.length ? <span /> : <a className="btn primary" href={`#lesson/${next}`}>Next: {lessonById(next)?.title} →</a>)
          : <span className="btn disabled" aria-disabled>🔒 Pass the check to unlock the next lesson</span>)}
      </nav>
    </div>
    <LessonAside lesson={l} passed={status === 'passed'} next={next} />
    </div>
  );
}

/** Side panel on wide screens: where you are in the lesson, your check, and the chords, always in view. */
function LessonAside({ lesson, passed, next }: { lesson: NonNullable<ReturnType<typeof lessonById>>; passed: boolean; next?: string }) {
  const d = useStore();
  const lp = d.lessons[lesson.id];
  const headings = lesson.body.split('\n').filter(t => /^##\s/.test(t.trim())).map(t => t.trim().replace(/^##\s+/, '').replace(/\*\*/g, ''));
  const goHeading = (k: number) => document.querySelectorAll('.lesson-body h2')[k]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const nextLesson = next ? lessonById(next) : undefined;
  return (
    <aside className="lesson-aside" aria-label="Lesson overview">
      <div className="card">
        <h3>In this lesson</h3>
        <ol className="la-outline">{headings.map((h, k) => <li key={k}><button className="btn link" onClick={() => goHeading(k)}>{chordText(h)}</button></li>)}</ol>
      </div>
      {lesson.checks.length > 0 && (
        <div className="card">
          <h3>Your check</h3>
          <ul className="la-checks">{lesson.checks.map((c, k) => <li key={k} className={lp?.checks?.[k] ? 'done' : ''}>{lp?.checks?.[k] ? '✓' : '○'} {c.title ?? CHECK_NAMES[c.type]}</li>)}</ul>
          {passed
            ? (nextLesson ? <a className="btn primary" href={`#lesson/${nextLesson.id}`}>Next: {nextLesson.title} →</a> : <p className="small">Course complete!</p>)
            : <button className="btn primary" data-pedal="go" data-pedal-prio="0" onClick={() => document.getElementById('lesson-check')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Go to the check ↓</button>}
        </div>
      )}
      {lesson.chords.length > 0 && (
        <div className="card la-chords">
          <h3>Chords</h3>
          <div className="la-chord-row">{lesson.chords.map(c => <a key={c} href={`#chords/${c}`}><ChordDiagram chord={chordById(c)} view={d.settings.diagramView} width={130} /></a>)}</div>
        </div>
      )}
    </aside>
  );
}

const CHECK_NAMES: Record<string, string> = {
  quiz: 'Quick quiz', self: 'Self-check', tuning: 'Tune all six strings', chord: 'Clean chord', change: 'Change drill',
  strum: 'Strum in time', song: 'Play-along', notes: 'Play the notes', pick: 'Picking in time', bend: 'Bend to pitch',
};

// Refresh: a short recap of things you've already learned. Choose recent lessons, everything so far
// or one stage, and 5, 10 or 15 minutes. Each skill: a reminder card (title, summary, its key visual),
// then a quick check (shorter than the lesson's). Results feed the same strengths and polishing list.
import { useEffect, useMemo, useState } from 'react';
import { STAGES, lessonById } from '../content';
import { lessonStatus } from '../engine/course';
import { buildRefresh, keyVisual, quickCheck, refreshLessons, REFRESH_ITEMS, type RefreshItem, type RefreshLength, type RefreshMode } from '../engine/refresh';
import { checkName, checkCounts, onPolishingList } from '../engine/polish';
import type { Level } from '../engine/passMarks';
import { CheckView, LevelFeedback, Marks, type Outcome } from '../checks/Checks';
import { LessonBody } from '../visuals/LessonBody';
import { store } from '../storage/store';
import { Card, Labels, stopMic, useStore } from '../ui';
import { celebrate, dipThen } from '../motion';

interface Result { level: Level | null; promoted: boolean; added: boolean; listed: boolean }
interface Run { items: RefreshItem[]; pos: number; phase: 'card' | 'check'; results: (Result | undefined)[]; seed: number; done: boolean; label: string }

// The refresh you're in survives a visit to the full lesson and back (for this visit to the app only).
let saved: Run | null = null;

const LENGTHS: RefreshLength[] = [5, 10, 15];
type Kind = RefreshMode['kind'];

function parseSub(sub?: string): { mode: RefreshMode; minutes: RefreshLength } | null {
  if (!sub) return null;
  const p = sub.split('/');
  const len = (n: string | undefined): RefreshLength => (LENGTHS.includes(+(n ?? 5) as RefreshLength) ? +(n ?? 5) : 5) as RefreshLength;
  if (p[0] === 'recent' || p[0] === 'everything') return { mode: { kind: p[0] }, minutes: len(p[1]) };
  if (p[0] === 'stage' && +p[1]) return { mode: { kind: 'stage', stage: +p[1] }, minutes: len(p[2]) };
  return null;
}

const modeLabel = (m: RefreshMode) => m.kind === 'recent' ? 'Recent lessons' : m.kind === 'everything' ? 'Everything so far' : `Stage ${m.stage}`;

export function Refresh({ sub }: { sub?: string }) {
  const start = (mode: RefreshMode, minutes: RefreshLength) => {
    const items = buildRefresh(store.get(), mode, minutes);
    return items.length ? { items, pos: 0, phase: 'card' as const, results: [], seed: Date.now(), done: false, label: `${modeLabel(mode)} · ${minutes} min` } : null;
  };
  const [run, setRun] = useState<Run | null>(() => {
    const auto = parseSub(sub);
    return auto ? start(auto.mode, auto.minutes) ?? saved : saved;
  });
  useEffect(() => {
    saved = run && !run.done ? run : null;
    // a started link (#refresh/recent/5) shouldn't start again when you come back
    if (sub && typeof history !== 'undefined') history.replaceState(null, '', '#refresh');
  }, [run]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!run) return <Chooser onStart={(m, len) => setRun(start(m, len))} />;
  if (run.done) return <Summary run={run} onAgain={() => setRun(null)} />;
  return <Runner run={run} setRun={setRun} />;
}

function Chooser({ onStart }: { onStart: (m: RefreshMode, len: RefreshLength) => void }) {
  const d = useStore();
  const stages = STAGES.filter(st => st.lessons.some(id => d.lessons[id] && lessonStatus(d, id) !== 'locked'));
  const [kind, setKind] = useState<Kind>(() => refreshLessons(d, { kind: 'recent' }).length ? 'recent' : 'everything');
  const [stage, setStage] = useState<number>(stages[stages.length - 1]?.n ?? 1);
  const [len, setLen] = useState<RefreshLength>(5);
  const mode: RefreshMode = kind === 'stage' ? { kind, stage } : { kind };
  const count = (m: RefreshMode) => refreshLessons(d, m).length;
  const plan = buildRefresh(d, mode, len);
  const choices: { k: Kind; title: string; desc: string; n: number }[] = [
    { k: 'recent', title: 'Recent', desc: 'What you were working on in the last two weeks of practice', n: count({ kind: 'recent' }) },
    { k: 'everything', title: 'Everything so far', desc: 'All passed lessons, older and weaker skills first', n: count({ kind: 'everything' }) },
    { k: 'stage', title: 'Pick a stage', desc: 'One stage you have worked on', n: stages.length },
  ];
  return (
    <div className="stack refresh">
      <section className="hero refresh-hero" aria-label="Refresh">
        <span className="hero-ghost" aria-hidden data-noread>↻</span>
        <div className="hero-copy">
          <p className="eyebrow">Refresh</p>
          <h1>Keep it fresh</h1>
          <p className="hero-lead">A short recap of things you've learned: a reminder of each skill, then a quick check. Anything that's slipped goes on your polishing list, so your daily practice brings it back.</p>
          <div className="choice-grid" role="radiogroup" aria-label="What to refresh">
            {choices.map(c => (
              <button key={c.k} role="radio" aria-checked={kind === c.k} className={`choice ${kind === c.k ? 'on' : ''}`} disabled={!c.n} onClick={() => setKind(c.k)}>
                <strong>{c.title}</strong>
                <span>{c.n ? c.desc : 'Nothing here yet'}</span>
              </button>
            ))}
          </div>
          <div className="row wrap refresh-opts">
            {kind === 'stage' && stages.length > 0 && (
              <label className="small">Stage <select value={stage} onChange={e => setStage(+e.target.value)}>{stages.map(st => <option key={st.n} value={st.n}>{st.n}. {st.title.replace(/^Track:\s*/, '')}</option>)}</select></label>
            )}
            <div className="seg" role="radiogroup" aria-label="How long">
              {LENGTHS.map(m => <button key={m} role="radio" aria-checked={len === m} className={len === m ? 'on' : ''} onClick={() => setLen(m)}>{m} min</button>)}
            </div>
          </div>
        </div>
        <div className="hero-visual">
          <div className="refresh-plan" aria-live="polite">
            <p className="eyebrow">{plan.length ? `You'll refresh ${plan.length} skill${plan.length > 1 ? 's' : ''}` : 'Nothing to refresh yet'}</p>
            {plan.length ? (
              <ol>
                {plan.map(it => { const l = lessonById(it.lessonId)!; return <li key={it.lessonId}><span className="rp-stage">{l.stage}</span><span>{l.title}</span></li>; })}
                {Array.from({ length: Math.max(0, REFRESH_ITEMS[len] - plan.length) }, (_, i) => <li key={`e${i}`} className="rp-empty" aria-hidden><span className="rp-stage" /><span /></li>)}
              </ol>
            ) : <p className="small muted">Pass a lesson or two first: then there's something to come back to.</p>}
          </div>
        </div>
        <button className="btn primary big hero-cta" data-pedal="go" data-pedal-prio="0" disabled={!plan.length}
          onClick={e => dipThen(e, () => onStart(mode, len))}>Start the refresh <span aria-hidden>→</span></button>
      </section>
      <p className="small muted">The microphone only switches on during a quick check, and goes off when you move on.</p>
    </div>
  );
}

function Runner({ run, setRun }: { run: Run; setRun: (r: Run) => void }) {
  const item = run.items[run.pos];
  const lesson = lessonById(item.lessonId)!;
  const idx = item.checkIndex;
  const levels = useMemo(() => idx !== null ? quickCheck(lesson.id, lesson.checks[idx], run.seed + run.pos) : null, [run.pos]); // eslint-disable-line react-hooks/exhaustive-deps
  const [outcome, setOutcome] = useState<{ o: Outcome; note?: string } | null>(null);
  const visual = keyVisual(lesson);
  const last = run.pos === run.items.length - 1;
  const next = (r?: Result) => {
    stopMic();
    const results = [...run.results];
    results[run.pos] = r ?? results[run.pos] ?? { level: null, promoted: false, added: false, listed: false };
    setOutcome(null);
    setRun(last ? { ...run, results, done: true } : { ...run, results, pos: run.pos + 1, phase: 'card' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <div className="stack refresh">
      <div className="session-plan refresh-steps" aria-label="Refresh plan">
        {run.items.map((it, i) => (
          <span key={it.lessonId} className={`sp-step ${i < run.pos ? 'done' : i === run.pos ? 'now' : ''}`} title={lessonById(it.lessonId)?.title}>
            <span aria-hidden className={i < run.pos ? 'sp-tick' : ''}>{i < run.pos ? '✓' : i + 1}</span>
          </span>
        ))}
        <span className="small muted">{run.label}</span>
        <button className="btn link" onClick={() => { stopMic(); setRun({ ...run, done: true }); }}>End refresh</button>
      </div>
      {run.phase === 'card' ? (
        <section className="refresh-card card" key={`card-${run.pos}`} aria-label="Reminder">
          <div className="rc-copy">
            <p className="eyebrow">Reminder · Stage {lesson.stage} · {run.pos + 1} of {run.items.length}</p>
            <h1>{lesson.title}</h1>
            <p className="hero-lead">{lesson.summary}</p>
            <div className="row wrap">
              {levels
                ? <button className="btn primary big" data-pedal="go" data-pedal-prio="1" onClick={() => setRun({ ...run, phase: 'check' })}>Quick check <span aria-hidden>→</span></button>
                : <button className="btn primary big" data-pedal="go" data-pedal-prio="1" onClick={() => next()}>{last ? 'See the summary' : 'Next item'} <span aria-hidden>→</span></button>}
              <a className="btn" href={`#lesson/${lesson.id}`}>Open the full lesson</a>
            </div>
          </div>
          {visual && <div className="rc-visual"><LessonBody text={visual} /></div>}
        </section>
      ) : levels && idx !== null && (
        <Card className="refresh-check">
          <div key={`check-${run.pos}`} className="stack">
            <div>
              <p className="eyebrow">Quick check · {lesson.title}</p>
              <h2>{checkName(levels.mastered)}</h2>
              <Marks levels={levels} />
            </div>
            <CheckView levels={levels} onDone={o => {
              const before = store.get().lessons[lesson.id];
              const r = store.checkResult(lesson.id, idx, o.level, o.score, o.shortfall, o.summary, 'quick');
              for (const sk of lesson.skills) store.record(sk, o.score, o.level !== 'none');
              const counted = checkCounts(before, idx, levels.strict);
              const listed = onPolishingList(store.get().lessons[lesson.id], idx, levels.strict);
              const note = o.level === 'mastered' ? (listed ? 'Great playing. A quick check is short, so taking it off your polishing list needs the full check in your daily practice or the lesson.' : undefined)
                : o.level === 'moveOn' ? (levels.single ? undefined : 'Solid. A quick check is short, so mastered needs the full check in your daily practice or the lesson.')
                  : r.addedToPolishing ? 'It\'s on your polishing list now and comes back in your daily practice.'
                    : counted ? 'It comes back a little sooner in your daily practice.' : 'Keep going with the lesson\'s own check.';
              setOutcome({ o, note });
              const results = [...run.results];
              results[run.pos] = { level: o.level, promoted: r.promoted, added: r.addedToPolishing, listed };
              setRun({ ...run, results });
              if (r.promoted) setTimeout(() => celebrate('small', document.querySelector('.refresh-check .check-passed')), 300);
            }} />
            {outcome && <LevelFeedback o={outcome.o} levels={levels} note={outcome.note} />}
            {outcome?.o.level === 'mastered' && run.results[run.pos]?.promoted && <p className="small muted">★ That's off your polishing list.</p>}
            <div className="row wrap rf-foot">
              <button className={`btn ${outcome ? 'primary' : ''}`} {...(outcome ? { 'data-pedal': 'go', 'data-pedal-prio': '3' } : {})} onClick={() => next()}>
                <Labels cur={!outcome ? 'skip' : last ? 'fin' : 'next'} items={{ skip: 'Skip this check', next: <>Next item <span aria-hidden>→</span></>, fin: <>See the summary <span aria-hidden>→</span></> }} />
              </button>
              <button className="btn link" onClick={() => { stopMic(); setOutcome(null); setRun({ ...run, phase: 'card' }); }}>Back to the reminder</button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function Summary({ run, onAgain }: { run: Run; onAgain: () => void }) {
  useEffect(() => { const t = setTimeout(() => celebrate('small', document.querySelector('.refresh-summary')), 120); return () => clearTimeout(t); }, []);
  const seen = run.items.map((it, i) => ({ it, r: run.results[i], l: lessonById(it.lessonId)! })).filter(x => x.r !== undefined);
  const solid = seen.filter(x => x.r!.level === 'mastered' || x.r!.level === 'moveOn').length;
  const promoted = seen.filter(x => x.r!.promoted).length;
  const added = seen.filter(x => x.r!.added).length;
  // peak-end: the good news first
  const order = (r?: Result) => !r ? 4 : r.promoted ? 0 : r.level === 'mastered' ? 1 : r.level === 'moveOn' ? 2 : r.level === null ? 3 : 5;
  const text = (r?: Result) => !r || r.level === null ? ['·', 'Reminder only'] : r.promoted ? ['★', 'Mastered: off your polishing list'] : r.level === 'mastered' ? ['★', r.listed ? 'At mastered level: confirm it with the full check' : 'At mastered level'] : r.level === 'moveOn' ? ['✓', 'Solid'] : r.added ? ['↻', 'Added to your polishing list'] : r.listed ? ['↻', 'On your polishing list: comes back soon'] : ['↻', 'Needs a little more work'];
  return (
    <div className="stack refresh">
      <section className="session-summary refresh-summary pop-in" aria-label="Refresh complete">
        <p className="eyebrow">Refresh complete</p>
        <p className="ss-line">{seen.length} skill{seen.length === 1 ? '' : 's'} refreshed{solid ? ` · ${solid} solid` : ''}{promoted ? ` · ${promoted} mastered` : ''}</p>
        <ul className="rs-list stagger">
          {[...seen].sort((a, b) => order(a.r) - order(b.r)).map(({ it, r, l }) => {
            const [sym, words] = text(r);
            return <li key={it.lessonId} className={`rs-${r?.level ?? 'card'}`}><span className="rs-sym" aria-hidden>{sym}</span><span><strong>{l.title}</strong> <span className="small muted">· {words}</span></span></li>;
          })}
        </ul>
        <p className="small muted">{added ? `${added} thing${added > 1 ? 's' : ''} added to your polishing list: your daily sessions bring ${added > 1 ? 'them' : 'it'} back a few minutes at a time.` : 'Nothing new to polish. Nicely kept up.'} Everything you played also counts towards your weakest-areas tracking.</p>
        <div className="row wrap">
          <a className="btn primary" href="#today" data-pedal="go" data-pedal-prio="0">Back to Today <span aria-hidden>→</span></a>
          <button className="btn" onClick={onAgain}>Another refresh</button>
        </div>
      </section>
    </div>
  );
}

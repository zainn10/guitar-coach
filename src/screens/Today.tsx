import { useEffect, useRef, useState } from 'react';
import { TunerPanel } from './Tuner';
import { buildSession, nextOpenBlock, rankedItems, Block, BlockKind } from '../engine/session';
import { currentLesson, stageProgress, knownChords, openLessons } from '../engine/course';
import { store, today, Data } from '../storage/store';
import { lessonById, songById, chordById, STAGES } from '../content';
import { ChordCheckBody } from './ChordCheck';
import { ChangeDrill } from '../checks/ChangeDrill';
import { SongPractice } from './Songs';
import { QuickQuiz } from './QuickQuiz';
import { chordSymbol, ChordDiagram } from '../visuals/ChordDiagram';
import { LessonBody } from '../visuals/LessonBody';
import { StrumPattern } from '../visuals/StrumPattern';
import { PickingPattern } from '../visuals/PickingPattern';
import { Metronome } from '../visuals/Metronome';
import { TabView } from '../visuals/Tab';
import { TroubleLink, troublesFor } from './Help';
import { Card, useStore, stopMic, Swap } from '../ui';
import { streak, minutesOn } from './Progress';
import { folderSupported } from '../storage/folder';
import { celebrate, dipThen, useTilt } from '../motion';
import { PolishCheck } from '../checks/Checks';
import { lessonPassed, polishingList, checkName } from '../engine/polish';
import { welcomeBack, daysAway, refreshLessons } from '../engine/refresh';

const LENGTHS: { m: number | 'open'; label: string; desc: string }[] = [
  { m: 5, label: '5 min', desc: 'Weakest spot, then a song' },
  { m: 15, label: '15 min', desc: 'Warm-up, weak spot, new skill, song, quiz' },
  { m: 30, label: '30 min', desc: 'Adds review, technique and ear training' },
  { m: 45, label: '45+ min', desc: 'Longer song work and free play' },
  { m: 'open', label: 'Open-ended', desc: 'One block at a time until you stop' },
];

const KIND_LABEL: Record<BlockKind, string> = { warmup: 'Warm-up', weak: 'Weak spot', review: 'Review', new: 'New skill', drill: 'Change drill', song: 'Song', quiz: 'Quiz', technique: 'Technique', ear: 'Ear training', free: 'Free play', break: 'Break', chord: 'Chord', polish: 'Polish' };
const KIND_ICON: Record<BlockKind, string> = { warmup: '⏱', weak: '!', review: '↺', new: '★', drill: '⇄', song: '♫', quiz: '?', technique: '≋', ear: '♪', free: '☺', break: '☕', chord: '✋', polish: '↻' };

export function Today() {
  const d = useStore();
  const session = d.session && d.session.date === today() ? d.session : undefined;
  const active = session?.blocks.find(b => !b.done);
  const lesson = currentLesson(d);
  const stages = stageProgress(d);
  const curStage = (lesson && stages.find(s => s.stage.n === lesson.stage)) ?? stages.find(s => !s.done) ?? stages[stages.length - 1];
  const alsoOpen = openLessons(d).filter(l => l.id !== lesson?.id && l.stage !== lesson?.stage);
  const weakest = rankedItems(d).filter(r => r.it.strength < 0.75).slice(0, 3);
  const mins = minutesOn(d, today());
  const st = streak(d);

  const goal = d.settings.dailyGoal ?? 15;
  const firstRun = !Object.keys(d.lessons).length && !session;
  // Hick's law + Von Restorff: one suggested session length (the one nearest your daily goal); the others stay quiet
  const rec = [5, 15, 30, 45].reduce((a, m) => Math.abs(m - goal) < Math.abs(a - goal) ? m : a, 15);
  // follow-through: the goal tick only pops when you reach the goal while you're on this page
  const reached = mins >= goal;
  const reachedAtOpen = useRef(reached);
  // Welcome back: after 5+ days away, the hero suggests a short refresh first; the next lesson stays one tap away
  const back = !session && welcomeBack(d);
  const away = daysAway(d);
  const recent = back ? refreshLessons(d, { kind: 'recent' }).slice(0, 2) : [];
  const polishing = polishingList(d);
  const polishDue = polishing.filter(p => p.due <= Date.now());

  return (
    <div className="stack today">
      <header className="today-top">
        <p className="eyebrow">{greeting()}{lesson ? <> · Stage {lesson.stage}: {STAGES.find(s => s.n === lesson.stage)?.title}</> : ''}</p>
        <ul className="quiet-stats" aria-label="Today at a glance">
          <li><strong>{st}</strong> day streak</li>
          <li><a href="#settings" title="Change your daily goal in Settings"><span className={`goal-ring ${reached && !reachedAtOpen.current ? 'pop-in' : ''}`} style={{ ['--p' as string]: `${Math.min(100, Math.round((mins / goal) * 100))}%` }} aria-hidden /><strong>{mins}</strong> {reached ? <>min · goal reached <span className={reachedAtOpen.current ? '' : 'pop-in'}>✓</span></> : `of ${goal} min today`}</a></li>
          <li><strong>{knownChords(d).length}</strong> chords</li>
          {/* frequency of use: you tune at the start of nearly every session, so it's one tap from here */}
          <li><a className="tune-link" href="#tuner"><span aria-hidden>♪</span> Tune up</a></li>
        </ul>
      </header>

      {session && active ? (
        <SessionRunner />
      ) : (
        <>
          {session && !active && <SessionSummary d={d} />}
          {back ? (
            <section className="hero welcome-back" aria-label="Welcome back">
              <span className="hero-ghost" aria-hidden data-noread>↻</span>
              <div className="hero-copy">
                <p className="eyebrow">{away} days since you last practised</p>
                <h1>Welcome back</h1>
                <p className="hero-lead">A 5-minute refresh of what you were working on{recent.length ? <>: {recent.map(l => l.title).join(' and ')}</> : ''}. It wakes your hands up and shows what needs a little polish.</p>
                {lesson && <p className="small hero-also">Or go straight on: <a className="btn small" href={`#lesson/${lesson.id}`}>Next lesson: {lesson.title}</a></p>}
              </div>
              {recent[0] && <HeroVisual lesson={recent[0]} />}
              <a className="btn primary big hero-cta" href="#refresh/recent/5" data-pedal="go" data-pedal-prio="0" onClick={e => dipThen(e, () => { location.hash = '#refresh/recent/5'; })}>Start a 5-minute refresh <span aria-hidden>→</span></a>
            </section>
          ) : lesson ? (
            <section className="hero" aria-label="Your next lesson">
              <span className="hero-ghost" aria-hidden data-noread>{lesson.chords[0] ? chordSymbol(lesson.chords[0]) : lesson.stage}</span>
              <div className="hero-copy">
                <p className="eyebrow">{firstRun ? 'Start here' : 'Next lesson'} · Stage {lesson.stage} · {lesson.minutes} min</p>
                <h1>{lesson.title}</h1>
                <p className="hero-lead">{lesson.summary}</p>
                <div className="stage-bar" aria-label={`Stage ${curStage.stage.n}: ${curStage.passed} of ${curStage.total} lessons passed`}>
                  {curStage.stage.lessons.map(id => <span key={id} className={lessonPassed(d, id) ? 'done' : id === lesson.id ? 'now' : ''} />)}
                </div>
                <p className="small muted">{curStage.passed} of {curStage.total} lessons in this stage passed</p>
              </div>
              <HeroVisual lesson={lesson} />
              <a className="btn primary big hero-cta" href={`#lesson/${lesson.id}`} data-pedal="go" data-pedal-prio="0" onClick={e => dipThen(e, () => { location.hash = `#lesson/${lesson.id}`; })}>{firstRun ? 'Start the first lesson' : 'Start lesson'} <span aria-hidden>→</span></a>
            </section>
          ) : (
            <section className="hero" aria-label="Course complete">
              <span className="hero-ghost" aria-hidden data-noread>17</span>
              <div className="hero-copy">
                <p className="eyebrow">Course complete</p>
                <h1>You did it.</h1>
                <p className="hero-lead">You have finished the whole course. Revisit any stage to keep your skills sharp.</p>
              </div>
              <a className="btn primary big hero-cta" href="#course" data-pedal="go" data-pedal-prio="0">Open the course <span aria-hidden>→</span></a>
            </section>
          )}
          {alsoOpen.length > 0 && <p className="small muted also-open rise" style={{ ['--i' as string]: 1 }}>Also open: {alsoOpen.slice(0, 4).map((l, k) => <span key={l.id}>{k ? ' · ' : ''}<a href={`#lesson/${l.id}`}>Stage {l.stage}: {l.title}</a></span>)}{alsoOpen.length > 4 ? ` and ${alsoOpen.length - 4} more on the Course page` : ''}</p>}

          {firstRun && (
            <section className="quiet-section welcome rise" style={{ ['--i' as string]: 2 }}>
              <h2>Welcome! Three steps</h2>
              <ol className="welcome-steps">
                <li><a href="#settings">Set up the microphone and timing</a> (2 minutes, once).</li>
                <li><a href="#lesson/s1-01-meet">Start the first lesson: Meet your guitar</a>.</li>
                <li>From then on, come to this page, pick how long you've got, and follow the session.</li>
              </ol>
            </section>
          )}
          {Date.now() - d.startedAt < 21 * 864e5 && (
            <p className="note tip-fingers small rise" style={{ ['--i' as string]: 3 }}>
              <strong>Your fingertips are toughening up.</strong> Sore fingertips are normal for the first two or three weeks. Short sessions every day beat one long one; stop if anything feels sharp rather than sore. Longer sessions here include short breaks.
            </p>
          )}
          <section className="quiet-section rise" style={{ ['--i' as string]: 4 }}>
            <h2>Or practise: how long have you got?</h2>
            <div className="length-grid has-rec">
              {LENGTHS.map(l => (
                <button key={String(l.m)} className={`length-btn ${l.m === rec ? 'rec' : ''}`} onClick={() => store.setSession(buildSession(l.m))}>
                  <strong>{l.label}</strong><span>{l.desc}</span>
                  {l.m === rec && <em className="rec-tag">Suggested for your {goal}-minute goal</em>}
                </button>
              ))}
            </div>
            {!firstRun && <p className="small"><a href="#refresh">Refresh what you've learned</a> <span className="muted">· a short recap of recent lessons, everything so far, or one stage</span></p>}
          </section>
          <div className="quiet-grid rise" style={{ ['--i' as string]: 5 }}>
            <section className="quiet-section">
              <h2>Your weakest areas right now</h2>
              {weakest.length ? (
                <ul className="weak-list">
                  {weakest.map(w => (
                    <li key={w.key}>
                      <a className="weak-link" href={practiceHref(w.key)} title="Practise this now">
                        <span>{labelFor(w.key)}</span>
                        <span className="strength"><span style={{ width: `${Math.round(w.it.strength * 100)}%`, background: w.it.strength < 0.4 ? 'var(--bad)' : 'var(--warn)' }} /></span>
                        <span className="weak-go" aria-hidden>Practise →</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted small">Nothing yet. As you play, chords, changes and songs that need work appear here, and every session starts with them.</p>}
            </section>
            {polishing.length > 0 && (
              <section className="quiet-section">
                <h2>Polishing: on the way to mastered</h2>
                <ul className="polish-mini">
                  {(polishDue.length ? polishDue : polishing).slice(0, 3).map(p => (
                    <li key={`${p.lesson.id}#${p.index}`}>
                      <a className="weak-link" href={`#practice/polish/${p.lesson.id}/${p.index}`} title="Practise this now">
                        <span>{checkName(p.check)}<span className="small muted"> · {p.why === 'skipped' ? 'moved on' : p.why === 'slipped' ? 'slipped a little' : 'good enough to move on'}</span></span>
                        <span className="weak-go" aria-hidden>Practise →</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="small muted">{polishDue.length ? `${polishDue.length} due now; your sessions bring them back a few minutes at a time.` : 'Nothing due today. They come back in your sessions when it\'s time.'} <a href="#progress">See the whole list</a></p>
              </section>
            )}
            {!folderSupported() && (
              <section className="quiet-section">
                <h2>On your phone</h2>
                <p className="small">Keep this phone and your Mac in step through the iCloud Guitar Coach folder.</p>
                <a className="btn small" href="#settings">Sync with your Mac</a>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** The picture in the middle layer of the Today hero: the lesson's chord, or its first simple diagram. */
function HeroVisual({ lesson }: { lesson: NonNullable<ReturnType<typeof currentLesson>> }) {
  const d = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const c = lesson.chords.length ? chordById(lesson.chords[0]) : undefined;
  const line = c ? undefined : lesson.body.split('\n').map(t => t.trim()).find(t => /^::(fretboard|scale|guitar|posture|hand|rasgueado|bend)\b/.test(t));
  // solid drawing: the card in the middle layer tilts a few degrees towards the cursor
  useTilt(ref, c ? '.chord-diagram' : '.lesson-visual');
  if (c) return <div className="hero-visual" ref={ref}><ChordDiagram chord={c} view={d.settings.diagramView} width={240} /></div>;
  return line ? <div className="hero-visual" ref={ref}><LessonBody text={line} /></div> : null;
}

/** Peak-end rule: the end of a session says, briefly and positively, what you did. Existing data only. */
export function sessionSummary(d: Data, now = Date.now()) {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const t0 = start.getTime();
  const blocks = d.session?.blocks.filter(b => b.done && b.kind !== 'break').length ?? 0;
  let cleaner = 0;
  for (const [k, it] of Object.entries(d.items)) {
    if (!k.startsWith('chord:')) continue;
    const todays = it.history.filter(h => h.t >= t0);
    if (!todays.length) continue;
    const before = it.history.filter(h => h.t < t0);
    const base = before.length ? before[before.length - 1].score : todays[0].score;
    if (todays[todays.length - 1].score > base + 0.02) cleaner++;
  }
  const rate = (r: { clean: number; seconds: number }) => (r.clean * 60) / Math.max(1, r.seconds);
  let change: { from: string; to: string; gain: number } | null = null;
  for (const r of d.drills.filter(x => x.t >= t0)) {
    const prev = d.drills.filter(x => x.t < t0 && ((x.from === r.from && x.to === r.to) || (x.from === r.to && x.to === r.from)));
    if (!prev.length) continue;
    const gain = Math.round(rate(r) - Math.max(...prev.map(rate)));
    if (gain >= 1 && (!change || gain > change.gain)) change = { from: r.from, to: r.to, gain };
  }
  return { minutes: minutesOn(d, today(now)), blocks, cleaner, change };
}

function SessionSummary({ d }: { d: Data }) {
  const s = sessionSummary(d);
  const bits = [
    `${s.minutes} minute${s.minutes === 1 ? '' : 's'}`,
    s.cleaner ? `${s.cleaner} chord${s.cleaner > 1 ? 's' : ''} cleaner` : `${s.blocks} block${s.blocks === 1 ? '' : 's'} done`,
    ...(s.change ? [`${chordSymbol(s.change.from)}→${chordSymbol(s.change.to)} +${s.change.gain}/min`] : []),
  ];
  return (
    <section className="session-summary pop-in" aria-label="Session complete">
      <p className="eyebrow">Session complete</p>
      <p className="ss-line">{bits.join(' · ')}</p>
      <p className="small muted">Nice work. Start another below if you have more time: it carries on from where you left off.</p>
    </section>
  );
}

export function labelFor(key: string) {
  const [k, v] = key.split(':');
  if (k === 'chord') return `${chordSymbol(v)} chord`;
  if (k === 'change') return `${v.split('>').map(chordSymbol).join(' ⇄ ')} change`;
  if (k === 'song') return songById(v)?.title ?? v;
  const t = v.replace(/-/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Where to go to work on an item straight away. */
export function practiceHref(key: string) {
  const [k, v] = key.split(':');
  if (k === 'chord') return `#practice/check/${v}`;
  if (k === 'change') return `#practice/drill/${v}`;
  if (k === 'song') return `#songs/${v}`;
  if (k === 'skill' && /recall/.test(v)) return '#practice/quiz';
  return '#practice/free';
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function SessionRunner() {
  const d = useStore();
  const s = d.session!;
  const idx = s.blocks.findIndex(b => !b.done);
  const block = s.blocks[idx];
  const total = s.blocks.reduce((a, b) => a + b.minutes, 0);
  const done = s.blocks.filter(b => b.done).reduce((a, b) => a + b.minutes, 0);
  const complete = () => {
    stopMic();
    const blocks = s.blocks.map((b, i) => i === idx ? { ...b, done: true } : b);
    if (s.minutes === 'open') blocks.push(nextOpenBlock(store.get(), blocks.filter(b => b.done).map(b => b.kind as BlockKind), blocks.filter(b => b.done && b.kind === 'polish').map(b => b.ref ?? '')));
    store.setSession({ ...s, blocks });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // peak-end: finishing the whole session gets a small burst over the summary
    if (s.minutes !== 'open' && idx === s.blocks.length - 1) setTimeout(() => celebrate('small', document.querySelector('.session-summary')), 80);
  };
  return (
    <div className="session">
      <div className="session-plan" aria-label="Session plan">
        {s.blocks.map((b, i) => (
          <span key={b.id} className={`sp-step ${b.done ? 'done' : i === idx ? 'now' : ''}`} title={b.title}><span aria-hidden className={b.done ? 'sp-tick' : ''}>{b.done ? '✓' : KIND_ICON[b.kind]}</span> {KIND_LABEL[b.kind]}</span>
        ))}
        <span className="small muted">{s.minutes === 'open' ? `${done} min so far` : `${done} of ~${total} min`}</span>
        <button className="btn link" onClick={() => { stopMic(); store.setSession(undefined); }}>End session</button>
      </div>
      <Card className="block-card">
        <div className="block-head" key={block.id}>
          <div>
            <p className="eyebrow">{KIND_ICON[block.kind]} {KIND_LABEL[block.kind]}{block.why ? ` · ${block.why}` : ''}</p>
            <h2>{block.title}</h2>
          </div>
          <BlockTimer key={block.id} minutes={block.minutes} />
          <button className="btn primary" data-pedal="go" data-pedal-prio="0" onClick={complete}>{s.minutes === 'open' ? 'Done: next block' : idx === s.blocks.length - 1 ? 'Finish session' : 'Done: next'}</button>
        </div>
        <BlockBody block={block} onDone={complete} />
        <div className="row wrap block-foot">
          <button className="btn primary" onClick={complete}>{s.minutes === 'open' ? 'Done: next block' : idx === s.blocks.length - 1 ? 'Finish session' : 'Done: next'}</button>
          {s.minutes === 'open' && <button className="btn" onClick={() => { stopMic(); store.setSession({ ...s, blocks: s.blocks.map((b, i) => i === idx ? { ...b, done: true } : b) }); }}>Stop here</button>}
        </div>
      </Card>
    </div>
  );
}

function BlockBody({ block, onDone }: { block: Block; onDone: () => void }) {
  const d = useStore();
  const lesson = currentLesson(d);
  const stage = lesson?.stage ?? 6;
  switch (block.kind) {
    case 'warmup':
      return (
        <div className="stack">
          <p>1. Quick tune: check all six strings (30 seconds).</p>
          <details className="inline-tuner"><summary>Open the tuner here</summary><TunerPanel /></details>
          <p>2. Finger warm-up: each finger on its own fret, fingertips just behind the fret wire. Slow and even with the click.</p>
          <TabView title="1-2-3-4 warm-up (one finger per fret)" text={`e|--------------------------------1-2-3-4|\nB|--------------------------1-2-3-4------|\nG|--------------------1-2-3-4------------|\nD|--------------1-2-3-4------------------|\nA|--------1-2-3-4------------------------|\nE|--1-2-3-4------------------------------|`} bpm={stage < 3 ? 60 : 80} />
          <Metronome initialBpm={stage < 3 ? 60 : 80} compact />
        </div>
      );
    case 'chord':
    case 'weak':
      return block.ref ? (
        <div className="stack">
          <ChordCheckBody chordId={block.ref} />
          <div className="trouble-grid">{troublesFor(`chord:${block.ref}`).slice(0, 2).map(t => <TroubleLink key={t.id} id={t.id} />)}</div>
        </div>
      ) : null;
    case 'drill': {
      const [a, b] = (block.ref ?? 'Em>Am').split('>');
      return <ChangeDrill from={a} to={b} />;
    }
    case 'review':
    case 'new': {
      const l = block.ref ? lessonById(block.ref) : undefined;
      return l ? (
        <div className="stack">
          <p>{l.summary}</p>
          <p><a className="btn primary" href={`#lesson/${l.id}`}>Open the lesson</a> <span className="small muted">Come back here with the Today tab when you're done; your session waits for you.</span></p>
        </div>
      ) : null;
    }
    case 'song': {
      const s = block.ref ? songById(block.ref) : undefined;
      return s ? <SongPractice song={s} /> : null;
    }
    case 'polish': {
      const [lid, idx] = (block.ref ?? '').split('#');
      return <PolishCheck key={block.id} lessonId={lid} index={+idx} />;
    }
    case 'quiz': return <QuickQuiz />;
    case 'ear': return <QuickQuiz kinds={['ear']} />;
    case 'technique':
      return stage >= 4
        ? <div className="stack"><p>Fingerpicking: thumb on the bass string, then i-m-a on strings 3-2-1. Slow and even.</p><PickingPattern pattern="p i m a m i" chord="Am" bpm={60} /></div>
        : <div className="stack"><p>Keep your arm moving down-up like a pendulum. Strum along with the pattern, then try it with the chord you find hardest.</p><StrumPattern pattern={stage >= 3 ? 'D-DU-UDU' : stage >= 2 ? 'D-D-D-DU' : 'D-D-D-D-'} bpm={stage >= 3 ? 80 : 70} chords={stage >= 3 ? ['G', 'C'] : ['Em', 'Am']} /></div>;
    case 'free': return <FreePlay onDone={onDone} minutes={block.minutes} />;
    case 'break': return <BreakTimer minutes={block.minutes} onDone={onDone} />;
  }
}

function FreePlay({ minutes }: { minutes: number; onDone: () => void }) {
  return (
    <div className="stack">
      <p>Play anything you enjoy for {minutes} minutes: a song you've unlocked, chords in any order, or make up your own rhythm. Enjoying it is part of learning fast.</p>
      <Metronome initialBpm={70} compact />
    </div>
  );
}

function BreakTimer({ minutes, onDone }: { minutes: number; onDone: () => void }) {
  const [left, setLeft] = useState(minutes * 60);
  useEffect(() => {
    const id = setInterval(() => setLeft(l => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { if (left === 0) onDone(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="stack center-text">
      <div className="drill-big">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div>
      <p>Put the guitar down. Open and close your hands slowly 10 times, roll your shoulders, and let your fingertips rest. Short breaks now mean longer, pain-free practice later.</p>
    </div>
  );
}

/** A gentle countdown for one block. It never moves you on by itself; it just says when time's up. */
function BlockTimer({ minutes }: { minutes: number }) {
  const [left, setLeft] = useState(Math.round(minutes * 60));
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setLeft(l => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [paused]);
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
  return (
    <div className={`block-timer ${left === 0 ? 'up' : ''}`} aria-live={left === 0 ? 'polite' : 'off'}>
      {left === 0 ? <span>Time's up: move on when you're ready</span> : <span className="bt-time">{mm}:{ss}</span>}
      {left > 0 && <button className="btn link small" onClick={() => setPaused(p => !p)}><Swap on={paused} a="Resume" b="Pause" /></button>}
    </div>
  );
}

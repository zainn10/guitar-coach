import { useState } from 'react';
import { Data, today, practiceOn, allPracticeDays } from '../storage/store';
import { stageProgress, knownChords } from '../engine/course';
import { rankedItems } from '../engine/session';
import { changeKey } from '../engine/progress';
import { BarChart, LineChart } from '../visuals/Charts';
import { changeTarget } from '../checks/ChangeDrill';
import { songById } from '../content';
import { Card, useStore } from '../ui';
import { labelFor, practiceHref } from './Today';
import { GoalReadiness } from './Goals';
import { WeekSummary, PracticeCalendar } from './WeekViews';
import { lessonPassed, polishingList, checkName, type PolishItem } from '../engine/polish';
import { markText } from '../engine/passMarks';

export const minutesOn = (d: Data, day: string) => Math.round(practiceOn(d, day) / 60);

/** Days in a row with at least 5 minutes of practice (today counts if done; otherwise it ends yesterday). */
export function streak(d: Data) {
  let n = 0;
  const day = new Date();
  if (practiceOn(d, today()) < 300) day.setDate(day.getDate() - 1);
  for (;;) {
    const k = today(day.getTime());
    if (practiceOn(d, k) >= 300) { n++; day.setDate(day.getDate() - 1); } else break;
  }
  return n;
}

export function Progress() {
  const d = useStore();
  const days = Array.from({ length: 28 }, (_, i) => { const t = new Date(); t.setDate(t.getDate() - 27 + i); return today(t.getTime()); });
  const total = Math.round(allPracticeDays(d).reduce((a, k) => a + practiceOn(d, k), 0) / 60);
  const pairs = [...new Set(d.drills.map(r => changeKey(r.from, r.to)))];
  const [pair, setPair] = useState(pairs[pairs.length - 1] ?? '');
  const drillData = d.drills.filter(r => changeKey(r.from, r.to) === pair).slice(-20)
    .map(r => ({ x: new Date(r.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), y: Math.round(r.clean * 60 / r.seconds), label: new Date(r.t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }));
  const songsPlayed = [...new Set(d.takes.map(t => t.song))];
  const [song, setSong] = useState(songsPlayed[songsPlayed.length - 1] ?? '');
  const songData = d.takes.filter(t => t.song === song).slice(-20)
    .map(t => ({ x: new Date(t.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), y: Math.round(100 * t.statuses.filter(s => s === 'green').length / t.statuses.length), label: `${new Date(t.t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${t.bpm ? ` at ${t.bpm} bpm` : ''}` }));
  const weakest = rankedItems(d).sort((a, b) => a.it.strength - b.it.strength).slice(0, 8);
  const stages = stageProgress(d);
  const [a, b] = pair.replace('change:', '').split('>');
  const passedCount = Object.keys(d.lessons).filter(id => lessonPassed(d, id)).length;
  const masteredCount = stages.reduce((n, s) => n + s.mastered, 0);
  const polishing = polishingList(d);
  const totalLessons = stages.reduce((n, s) => n + s.total, 0);

  return (
    <div className="stack">
      <header className="page-head layered progress-head">
        <span className="ghost" aria-hidden>Progress</span>
        <p className="eyebrow">Progress</p>
        <h1><span className="hero-num">{passedCount}</span> <span className="hero-of">of {totalLessons} lessons passed</span></h1>
        <ul className="quiet-stats" aria-label="Totals">
          <li><strong>{streak(d)}</strong> day streak</li>
          <li><strong>{total}</strong> minutes in total</li>
          <li><strong>{masteredCount}</strong> mastered</li>
          <li><strong>{knownChords(d).length}</strong> chords learned</li>
        </ul>
      </header>

      <WeekSummary d={d} />
      <PracticeCalendar d={d} />

      <Card title="Practice time, last 4 weeks">
        <BarChart data={days.map(k => ({ x: k.slice(8), y: minutesOn(d, k), label: new Date(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) }))} unit="min" />
        <p className="small muted">A day counts towards your streak with at least 5 minutes. Little and often beats long and rare.</p>
      </Card>

      <Card title="Course">
        <ol className="stage-list">
          {stages.map(s => (
            <li key={s.stage.n}>
              <span>Stage {s.stage.n}: {s.stage.title}</span>
              <span className="strength"><span style={{ width: `${Math.round((s.passed / s.total) * 100)}%` }} /></span>
              <span className="small muted">{s.passed}/{s.total}{s.mastered ? ` · ${s.mastered}★` : ''}</span>
            </li>
          ))}
        </ol>
      </Card>

      <PolishingList items={polishing} />

      <div className="grid-2">
        <Card title="Chord-change drills">
          {pairs.length ? (
            <>
              <select aria-label="Chord pair" value={pair} onChange={e => setPair(e.target.value)}>{pairs.map(p => <option key={p} value={p}>{p.replace('change:', '').replace('>', ' ⇄ ')}</option>)}</select>
              <LineChart data={drillData} unit="clean changes / min" target={a && b ? changeTarget(a, b) : undefined} />
            </>
          ) : <p className="muted">Do a one-minute change drill (Practice) and your scores appear here.</p>}
        </Card>
        <Card title="Song improvement">
          {songsPlayed.length ? (
            <>
              <select aria-label="Song" value={song} onChange={e => setSong(e.target.value)}>{songsPlayed.map(s => <option key={s} value={s}>{songById(s)?.title ?? s}</option>)}</select>
              <LineChart data={songData} unit="% bars solid" max={100} />
            </>
          ) : <p className="muted">Play a play-along and each take's score appears here.</p>}
        </Card>
      </div>

      <Card title="Weakest areas">
        {weakest.length ? (
          <ul className="weak-list wide">
            {weakest.map(w => (
              <li key={w.key}>
                <a className="weak-link" href={practiceHref(w.key)} title="Practise this now">
                  <span>{labelFor(w.key)}{w.due && <span className="due-tag">due</span>}</span>
                  <span className="strength"><span style={{ width: `${Math.round(w.it.strength * 100)}%`, background: w.it.strength >= 0.75 ? 'var(--ok)' : w.it.strength >= 0.5 ? 'var(--warn)' : 'var(--bad)' }} /></span>
                  <span className="small muted">{Math.round(w.it.strength * 100)}%</span>
                  <span className="weak-go" aria-hidden>Practise →</span>
                </a>
              </li>
            ))}
          </ul>
        ) : <p className="muted">Nothing tracked yet.</p>}
        <p className="small muted">Strength mixes your recent results (recent counts more). "Due" means it's time to revisit it before you forget. Tap any row to practise it now; Today's sessions always start with the weakest.</p>
      </Card>

      <GoalReadiness />
    </div>
  );
}

const dueText = (due: number) => {
  const days = Math.ceil((due - Date.now()) / 864e5);
  return days <= 0 ? 'due now' : days === 1 ? 'back tomorrow' : `back in ${days} days`;
};

/** Checks that are good enough to move on but not mastered yet (or moved on from, or slipped). */
function PolishingList({ items }: { items: PolishItem[] }) {
  return (
    <Card title="Polishing list">
      {items.length ? (
        <ul className="polish-list">
          {items.map(p => (
            <li key={`${p.lesson.id}#${p.index}`}>
              <div className="pl-text">
                <strong>{checkName(p.check)}</strong>
                <span className="small muted">{p.lesson.title} · {p.why === 'skipped' ? '↻ moved on' : p.why === 'slipped' ? '↻ slipped in a refresh' : '✓ good enough to move on'} · {dueText(p.due)}</span>
                <span className="small">Best so far: {p.state.bestText ?? 'not recorded yet'}{!p.levels.single && markText(p.levels.mastered) ? <span className="muted"> · mastered: {markText(p.levels.mastered)}</span> : ''}</span>
              </div>
              <a className="btn small" href={`#practice/polish/${p.lesson.id}/${p.index}`}>Practise</a>
            </li>
          ))}
        </ul>
      ) : <p className="muted">Nothing to polish. Checks that reach "good enough to move on" but not "mastered" land here, and your daily sessions bring them back a few minutes at a time.</p>}
      {items.length > 0 && <p className="small muted">No rush: each one comes back after 1, 3, 7 and 14 days (sooner after a tricky try), mixed into your Today sessions. Reaching mastered takes it off the list.</p>}
    </Card>
  );
}

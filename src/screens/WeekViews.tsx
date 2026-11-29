// Progress extras: this week vs last week, and a calendar of practice days.
import { Data, today, practiceOn } from '../storage/store';
import { rankedItems } from '../engine/session';
import { changeKey } from '../engine/progress';
import { lessonById } from '../content';
import { labelFor, practiceHref } from './Today';
import { chordText } from '../visuals/ChordDiagram';

const DAY = 864e5;
const mins = (d: Data, from: number, to: number) => {
  let s = 0;
  for (let t = from; t < to; t += DAY) s += practiceOn(d, today(t));
  return Math.round(s / 60);
};
const daysPractised = (d: Data, from: number, to: number) => {
  let n = 0;
  for (let t = from; t < to; t += DAY) if (practiceOn(d, today(t)) >= 300) n++;
  return n;
};

/** This week (last 7 days) compared with the 7 days before. */
export function WeekSummary({ d }: { d: Data }) {
  const now = Date.now();
  const start = now - 6 * DAY, prevStart = start - 7 * DAY;
  const m = mins(d, start, now + 1), pm = mins(d, prevStart, start);
  const days = daysPractised(d, start, now + 1);
  const passed = Object.entries(d.lessons).filter(([, l]) => l.passedAt && l.passedAt >= start).map(([id]) => lessonById(id)?.title).filter(Boolean) as string[];
  // best change speeds this week, and whether they beat everything before
  const pairs = new Map<string, { now: number; before: number }>();
  for (const r of d.drills) {
    const k = changeKey(r.from, r.to), v = Math.round(r.clean * 60 / r.seconds);
    const p = pairs.get(k) ?? { now: 0, before: 0 };
    if (r.t >= start) p.now = Math.max(p.now, v); else p.before = Math.max(p.before, v);
    pairs.set(k, p);
  }
  const records = [...pairs.entries()].filter(([, p]) => p.now > 0 && p.now > p.before).map(([k, p]) => `${labelFor(k)}: ${p.now}/min${p.before ? ` (was ${p.before})` : ''}`);
  // what improved: items whose recent results beat their earlier ones
  const improved = Object.entries(d.items).map(([k, it]) => {
    const recent = it.history.filter(h => h.t >= start), older = it.history.filter(h => h.t < start);
    if (!recent.length || !older.length) return null;
    const avg = (a: typeof recent) => a.reduce((s, h) => s + h.score, 0) / a.length;
    return { k, gain: avg(recent) - avg(older) };
  }).filter((x): x is { k: string; gain: number } => !!x && x.gain > 0.08).sort((a, b) => b.gain - a.gain).slice(0, 3);
  const focus = rankedItems(d).filter(r => r.it.strength < 0.75).slice(0, 2);
  const trend = pm ? Math.round(((m - pm) / pm) * 100) : null;
  return (
    <section className="card week">
      <h2>This week</h2>
      <div className="week-grid">
        <div><span className="big-num">{m}</span><span className="small muted">minutes{trend !== null ? ` (${trend >= 0 ? '+' : ''}${trend}% on last week)` : ''}</span></div>
        <div><span className="big-num">{days}<small>/7</small></span><span className="small muted">days practised</span></div>
        <div><span className="big-num">{passed.length}</span><span className="small muted">lesson{passed.length === 1 ? '' : 's'} passed</span></div>
      </div>
      <ul className="week-list">
        {passed.length > 0 && <li><strong>Passed:</strong> {passed.join(', ')}</li>}
        {records.length > 0 && <li><strong>New best changes:</strong> {chordText(records.join('; '))}</li>}
        {improved.length > 0 && <li><strong>Got better:</strong> {improved.map(x => labelFor(x.k)).join(', ')}</li>}
        {focus.length > 0 && <li><strong>Focus next:</strong> {focus.map((f, i) => <span key={f.key}>{i ? ', ' : ''}<a href={practiceHref(f.key)}>{labelFor(f.key)}</a></span>)}</li>}
        {!m && <li className="muted">No practice yet this week. Even 5 minutes today starts a streak.</li>}
      </ul>
    </section>
  );
}

/** The last 16 weeks as a grid of days, darker = more minutes. */
export function PracticeCalendar({ d }: { d: Data }) {
  const weeks = 16;
  const end = new Date(); end.setHours(12, 0, 0, 0);
  const dow = (end.getDay() + 6) % 7; // Monday = 0
  const first = new Date(end.getTime() - (dow + (weeks - 1) * 7) * DAY);
  const cells: { k: string; m: number; future: boolean }[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const t = first.getTime() + i * DAY;
    cells.push({ k: today(t), m: Math.round(practiceOn(d, today(t)) / 60), future: t > end.getTime() });
  }
  const level = (m: number) => (m === 0 ? 0 : m < 5 ? 1 : m < 15 ? 2 : m < 30 ? 3 : 4);
  return (
    <section className="card">
      <h2>Practice calendar</h2>
      <div className="cal" role="img" aria-label={`Practice over the last ${weeks} weeks`}>
        <div className="cal-days small muted"><span>Mon</span><span /><span>Wed</span><span /><span>Fri</span><span /><span>Sun</span></div>
        <div className="cal-grid" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
          {Array.from({ length: weeks }, (_, w) => (
            <div key={w} className="cal-week">
              {cells.slice(w * 7, w * 7 + 7).map(c => <span key={c.k} className={`cal-day l${c.future ? 'x' : level(c.m)}`} title={c.future ? '' : `${new Date(c.k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}: ${c.m} min`} />)}
            </div>
          ))}
        </div>
      </div>
      <p className="small muted cal-key">Less <span className="cal-day l0" /><span className="cal-day l1" /><span className="cal-day l2" /><span className="cal-day l3" /><span className="cal-day l4" /> More · each square is a day</p>
    </section>
  );
}

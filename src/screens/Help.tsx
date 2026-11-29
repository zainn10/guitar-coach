// "Stuck on something?" — the trouble-shooter.
import { useRef, useState } from 'react';
import { ReadAloud } from '../visuals/ReadAloud';
import troublesJson from '../../content/troubles.json';
import { MistakeVisual } from '../visuals/Mistakes';
import { Card } from '../ui';
import { AskClaude } from '../ask/AskClaude';

export interface Trouble { id: string; title: string; group: string; symptom: string; why: string; steps: string[]; visual?: string; related: string[] }
export const TROUBLES = troublesJson.troubles as Trouble[];
export const troubleById = (id: string) => TROUBLES.find(t => t.id === id);

/** Troubles relevant to an item key like "chord:G" or "change:C>G". */
export function troublesFor(key: string): Trouble[] {
  const [kind] = key.split(':');
  const exact = TROUBLES.filter(t => t.related.includes(key));
  const general = TROUBLES.filter(t => t.related.includes(`${kind}:*`));
  return [...exact, ...general.filter(g => !exact.includes(g))];
}

export function TroubleLink({ id }: { id: string }) {
  const t = troubleById(id);
  if (!t) return null;
  return (
    <a className="trouble-link" href={`#help/${t.id}`}>
      <span className="tl-icon" aria-hidden>?</span>
      <span><strong>{t.title}</strong><br /><span className="small muted">{t.symptom}</span></span>
    </a>
  );
}

export function TroubleArticle({ t }: { t: Trouble }) {
  const ref = useRef<HTMLElement>(null);
  return (
    <article className="trouble-article" ref={ref}>
      <h2>{t.title}</h2>
      <p className="lead">{t.symptom}</p>
      <ReadAloud key={t.id} target={ref} what="help topic" />
      <p><strong>Why it happens:</strong> {t.why}</p>
      {t.visual && <div className="lesson-visual"><MistakeVisual id={t.visual} /></div>}
      <h3>How to fix it</h3>
      <ol className="fix-steps">{t.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <AskClaude context={`The learner is reading the help topic "${t.title}" (${t.symptom}).`} />
    </article>
  );
}

export function Help({ sub }: { sub?: string }) {
  const [q, setQ] = useState('');
  const open = sub ? troubleById(sub) : undefined;
  if (open) return (
    <div className="stack">
      <a className="back-link" href="#help">← All help topics</a>
      <Card><TroubleArticle t={open} /></Card>
    </div>
  );
  const groups = [...new Set(TROUBLES.map(t => t.group))];
  const match = (t: Trouble) => !q || (t.title + t.symptom + t.why).toLowerCase().includes(q.toLowerCase());
  return (
    <div className="stack">
      <header className="page-head">
        <h1>Stuck on something?</h1>
        <p className="lead">The things almost every beginner struggles with, and exactly how to fix them. The app also points you here automatically when a check shows you're stuck.</p>
      </header>
      <input className="search" type="search" placeholder="Search, e.g. buzzing, F chord, sore fingers" value={q} onChange={e => setQ(e.target.value)} aria-label="Search help topics" />
      {groups.map(g => {
        const items = TROUBLES.filter(t => t.group === g && match(t));
        if (!items.length) return null;
        return (
          <section key={g}>
            <h2 className="group-title">{g}</h2>
            <div className="trouble-grid">{items.map(t => <TroubleLink key={t.id} id={t.id} />)}</div>
          </section>
        );
      })}
      {!q && <Glossary />}
    </div>
  );
}

const GLOSSARY: [string, string][] = [
  ['Beat', 'The steady pulse of the music, the thing you tap your foot to. The click marks each beat.'],
  ['Bar', 'A group of beats, usually 4. Count "1, 2, 3, 4", then start again: each "1" starts a new bar.'],
  ['bpm', 'Beats per minute: how fast the music goes. 60 bpm is one beat a second; 120 is twice as fast.'],
  ['4/4 and 3/4', '4/4: four beats in each bar (most songs). 3/4: three beats, like a waltz ("1, 2, 3").'],
  ['Count-in', 'One bar of clicks before you start playing, so you can feel the speed first.'],
  ['Strumming pattern', 'The order of down (↓) and up (↑) strums in a bar. Faint arrows mean your hand still moves but misses the strings.'],
  ['Fret', 'The metal wires across the neck, and the spaces between them. "2nd fret" means just behind the second wire.'],
  ['Open string', 'A string played without any finger pressing it. Shown as ○ on chord diagrams; × means don\'t play that string.'],
  ['Chord change', 'Moving your fingers from one chord shape to the next while keeping the rhythm going.'],
  ['Barre', 'One finger pressing several strings at once, laid flat across the neck (as in full F or Bm).'],
  ['Capo', 'A clamp across the neck that raises every string, so easy shapes sound higher.'],
  ['Tab', 'A way of writing notes: six lines are the strings (top line = thinnest), numbers are frets.'],
  ['p, i, m, a', 'Right-hand fingers in classical and flamenco guitar: thumb, index, middle, ring (from Spanish names).'],
  ['Tempo ladder', 'Songs start slower than their target speed and go up 5 bpm after two clean takes in a row.'],
  ['Fix-it loop', 'Repeating just the bars that went wrong, a little slower, until they\'re clean.'],
  ['Rasgueado', 'Flamenco strumming where the fingers flick out one after another for a rolling sound.'],
  ['Compás', 'Flamenco\'s rhythm cycle: the pattern of beats and accents a style is built on.'],
];

export function Glossary() {
  return (
    <section className="card glossary">
      <h2>Words you'll see</h2>
      <dl>{GLOSSARY.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
    </section>
  );
}

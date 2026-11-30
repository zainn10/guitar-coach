import { useRef, useState } from 'react';
import { CHORDS, chordById, LESSONS } from '../content';
import { chordsSoFar, knownChords } from '../engine/course';
import { ChordDiagram, FingerLegend, chordSymbol } from '../visuals/ChordDiagram';
import { BuildChord } from '../visuals/BuildChord';
import { ChordChange } from '../visuals/ChordChange';
import { MistakeVisual } from '../visuals/Mistakes';
import { TroubleLink, troublesFor } from './Help';
import { playChord } from '../audio/sounds';
import { AskClaude } from '../ask/AskClaude';
import { Card, useStore, PageHead, LockIcon } from '../ui';
import { store } from '../storage/store';
import { openFromTile, useTilt } from '../motion';

export function Chords({ sub }: { sub?: string }) {
  const d = useStore();
  const { settings } = d;
  const soFar = chordsSoFar(d);
  const known = knownChords(d);
  const taught = CHORDS.filter(c => LESSONS.some(l => l.chords.includes(c.id)));
  const [q, setQ] = useState('');
  const [show, setShow] = useState<'all' | 'mine' | 'work' | 'locked'>('all');
  if (sub) return <ChordDetail id={sub} />;
  const needsWork = (id: string) => soFar.includes(id) && (d.items[`chord:${id}`]?.strength ?? 0) < 0.75;
  const matches = (c: typeof taught[number]) => {
    const text = `${c.id} ${chordSymbol(c.id)} ${c.name}`.toLowerCase();
    if (q && !q.toLowerCase().split(/\s+/).every(w => text.includes(w))) return false;
    if (show === 'mine') return soFar.includes(c.id);
    if (show === 'work') return needsWork(c.id);
    if (show === 'locked') return !soFar.includes(c.id);
    return true;
  };
  const list = taught.filter(matches);
  // learned and current chords first, then the rest in the order the course teaches them
  const stageOf = (id: string) => LESSONS.find(l => l.chords.includes(id))?.stage ?? 9;
  const orderOf = (id: string) => { const i = LESSONS.findIndex(l => l.chords.includes(id)); return i < 0 ? 999 : i; };
  const rank = (id: string) => (soFar.includes(id) ? 0 : 10000) + stageOf(id) * 1000 + orderOf(id);
  return (
    <div className="stack">
      <PageHead ghost="Chords" eyebrow={`${soFar.length} of ${taught.length} open to you`} title="Chord library" lead="Every chord you've learned, with the shape, how to build it, how to change to your other chords, and how to fix common problems.">
        <div className="seg" role="radiogroup" aria-label="Diagram view">
          <button role="radio" aria-checked={settings.diagramView === 'chart'} className={settings.diagramView === 'chart' ? 'on' : ''} onClick={() => store.setSettings({ diagramView: 'chart' })}>Chord chart</button>
          <button role="radio" aria-checked={settings.diagramView === 'player'} className={settings.diagramView === 'player' ? 'on' : ''} onClick={() => store.setSettings({ diagramView: 'player' })}>Player's view</button>
        </div>
      </PageHead>
      <div className="row wrap lib-filter">
        <input className="search" type="search" placeholder="Find a chord, e.g. Am, F, seventh" value={q} onChange={e => setQ(e.target.value)} aria-label="Find a chord" />
        <div className="seg" role="radiogroup" aria-label="Which chords">
          {([['all', 'All'], ['mine', 'Learned & learning'], ['work', 'Needs work'], ['locked', 'Coming later']] as const).map(([id, label]) => (
            <button key={id} role="radio" aria-checked={show === id} className={show === id ? 'on' : ''} onClick={() => setShow(id)}>{label}</button>
          ))}
        </div>
      </div>
      <FingerLegend />
      {!list.length && <p className="muted">No chords match. {show === 'work' ? 'Nothing needs work right now. Nice!' : 'Try a different search.'}</p>}
      <div className={`chord-grid stagger view-${settings.diagramView}`}>
        {[...list].sort((a, b) => rank(a.id) - rank(b.id)).map(c => {
          const open = soFar.includes(c.id);
          const lesson = LESSONS.find(l => l.chords.includes(c.id));
          return open ? (
            <a key={c.id} href={`#chords/${c.id}`} className="chord-tile" onClick={e => openFromTile(e, '.chord-hero .build-wrap')}>
              <ChordDiagram chord={c} view={settings.diagramView} width={160} />
              <span className="small">{known.includes(c.id) ? '✓ learned' : 'learning now'}</span>
            </a>
          ) : (
            <div key={c.id} className="chord-tile locked"><span className="chord-id">{c.name}</span><span className="small muted"><LockIcon /> Stage {lesson?.stage}</span></div>
          );
        })}
      </div>
    </div>
  );
}

function ChordDetail({ id }: { id: string }) {
  const d = useStore();
  const c = chordById(id);
  const others = chordsSoFar(d).filter(x => x !== id);
  const [other, setOther] = useState(others[0]);
  const troubles = [...(c.troubles ?? []).map(t => ({ id: t })), ...troublesFor(`chord:${id}`)].filter((t, i, a) => a.findIndex(x => x.id === t.id) === i).slice(0, 4);
  const item = d.items[`chord:${id}`];
  const hero = useRef<HTMLDivElement>(null);
  useTilt(hero, '.build-chord > .chord-diagram'); // only the diagram tilts; the build controls never move
  return (
    <div className="stack">
      <a className="back-link" href="#chords">← Chord library</a>
      <PageHead quiet className="chord-head" ghost={chordSymbol(c.id)} eyebrow="Chord" title={c.name} lead={c.notes} />
      <section className="chord-hero">
        <div className="build-wrap" ref={hero}><BuildChord chord={c} width={340} /></div>
        <div className="chord-hero-side">
          <div className="chord-actions">
            <a className="btn primary big" href={`#practice/check/${c.id}`} data-pedal="go" data-pedal-prio="0">Check it with the mic</a>
            <button className="btn" onClick={() => playChord(c)}>▶ Hear it</button>
          </div>
          <h2>Tips</h2>
          {c.tips ? <ul className="tips">{c.tips.map(t => <li key={t}>{t}</li>)}</ul> : <p className="muted">Build it slowly, then check it with the mic.</p>}
          <div className="seg" role="radiogroup" aria-label="Diagram view">
            <button role="radio" aria-checked={d.settings.diagramView === 'chart'} className={d.settings.diagramView === 'chart' ? 'on' : ''} onClick={() => store.setSettings({ diagramView: 'chart' })}>Chord chart</button>
            <button role="radio" aria-checked={d.settings.diagramView === 'player'} className={d.settings.diagramView === 'player' ? 'on' : ''} onClick={() => store.setSettings({ diagramView: 'player' })}>Player's view (as you look down)</button>
          </div>
        </div>
      </section>
      {item && (
        <div className="strength-banner">
          <span className="sb-label">How you're doing on {chordSymbol(c.id)}</span>
          <span className="strength big"><span style={{ width: `${Math.round(item.strength * 100)}%`, background: item.strength >= 0.75 ? 'var(--ok)' : item.strength >= 0.5 ? 'var(--warn)' : 'var(--bad)' }} /></span>
          <strong>{Math.round(item.strength * 100)}%</strong>
          <span className="small muted">from {item.count} check{item.count === 1 ? '' : 's'}{item.strength < 0.75 ? ' · it comes up in your Today sessions until it\'s solid' : ''}</span>
        </div>
      )}
      {others.length > 0 && (
        <Card title="Changing chords">
          <div className="row wrap"><span className="muted">Change from {c.id} to</span>
            {others.map(o => <button key={o} className={`chip ${other === o ? 'on' : ''}`} onClick={() => setOther(o)}>{chordSymbol(o)}</button>)}
          </div>
          {other && <div className="center-row"><ChordChange key={other} from={c} to={chordById(other)} /></div>}
          <p><a className="btn" href={`#practice/drill/${c.id}>${other}`}>Do a one-minute {chordSymbol(c.id)} ⇄ {other && chordSymbol(other)} drill →</a></p>
        </Card>
      )}
      <Card title="Common problems and fixes">
        <MistakeVisual id={c.barres?.length ? 'barre-roll' : 'finger-flat'} />
        <div className="trouble-grid" style={{ marginTop: 12 }}>{troubles.map(t => <TroubleLink key={t.id} id={t.id} />)}</div>
      </Card>
      <AskClaude context={`Working on the ${c.name} chord (${c.id}).`} />
    </div>
  );
}

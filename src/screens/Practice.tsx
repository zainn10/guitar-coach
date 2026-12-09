import { useState } from 'react';
import { ChangeDrill } from '../checks/ChangeDrill';
import { Metronome } from '../visuals/Metronome';
import { QuickQuiz } from './QuickQuiz';
import { ChordCheckBody } from './ChordCheck';
import { FreePlay } from './FreePlay';
import { chordSymbol } from '../visuals/ChordDiagram';
import { chordsSoFar } from '../engine/course';
import { rankedItems } from '../engine/session';
import { Card, useStore, PageHead } from '../ui';
import { PolishCheck } from '../checks/Checks';
import { lessonById } from '../content';
import { checkName } from '../engine/polish';

const TABS = [
  { id: 'free', label: 'Play freely' }, { id: 'check', label: 'Chord check' }, { id: 'drill', label: 'Change drill' },
  { id: 'metronome', label: 'Metronome' }, { id: 'quiz', label: 'Quizzes' },
] as const;

export function Practice({ sub }: { sub?: string }) {
  const d = useStore();
  const [rawTab, arg] = (sub ?? 'check').split('/');
  // older links: tempo ladders now live on the Songs page; ear training is one of the quizzes
  const tab = rawTab === 'ear' ? 'quiz' : rawTab;
  const [quizKind, setQuizKind] = useState<'mixed' | 'ear' | 'problem'>(rawTab === 'ear' ? 'ear' : 'mixed');
  const chords = chordsSoFar(d);
  const weakChange = rankedItems(d).find(r => r.key.startsWith('change:'))?.key.slice(7);
  const [pair, setPair] = useState<string>(arg && tab === 'drill' ? arg : weakChange ?? (chords.length >= 2 ? `${chords[0]}>${chords[1]}` : 'Em>Am'));
  const [chord, setChord] = useState<string>(arg && tab === 'check' ? arg : chords[0] ?? 'Em');
  const [a, b] = pair.split('>');
  const [round, setRound] = useState(0); // a new quiz only when you ask for another round
  if (rawTab === 'ladder') { location.hash = '#songs'; return null; }
  if (rawTab === 'polish') {
    // a polishing item from the list: the lesson's own check again (#practice/polish/<lesson>/<check>)
    const [, lid, idx] = (sub ?? '').split('/');
    const l = lessonById(lid);
    const c = l?.checks[+idx];
    return (
      <div className="stack">
        <a className="back-link" href="#progress">← Polishing list</a>
        <PageHead ghost="↻" quiet eyebrow={l ? `Polishing · ${l.title}` : 'Polishing'} title={c ? checkName(c) : 'Not found'} lead="Good enough to move on already. A few relaxed tries here, now and then, take it to mastered." />
        {l && c ? <Card><PolishCheck lessonId={lid} index={+idx} /></Card> : <p>This item isn't in the course any more. <a href="#progress">Back to Progress</a></p>}
      </div>
    );
  }
  return (
    <div className="stack">
      <PageHead ghost="Practice" title={TABS.find(t => t.id === tab)?.label ?? 'Practice'} eyebrow="Practice" lead="Tools to work on anything directly. The Today page builds these into sessions for you." />
      <nav className="subnav" aria-label="Practice tools">{TABS.map(t => <a key={t.id} href={`#practice/${t.id}`} className={tab === t.id ? 'on' : ''}>{t.label}</a>)}<a href="#refresh">↻ Refresh</a></nav>
      {tab === 'free' && <FreePlay />}
      {tab === 'check' && (
        <>
          <div className="chips">{(chords.length ? chords : ['Em', 'Am']).map(c => <button key={c} className={`chip big ${chord === c ? 'on' : ''}`} onClick={() => setChord(c)}>{chordSymbol(c)}</button>)}</div>
          <ChordCheckBody key={chord} chordId={chord} />
        </>
      )}
      {tab === 'drill' && (
        <Card>
          <div className="row wrap">
            <label>From <select value={a} onChange={e => setPair(`${e.target.value}>${b}`)}>{[...new Set([...chords, a, b])].map(c => <option key={c} value={c}>{chordSymbol(c)}</option>)}</select></label>
            <label>to <select value={b} onChange={e => setPair(`${a}>${e.target.value}`)}>{[...new Set([...chords, a, b])].filter(c => c !== a).map(c => <option key={c} value={c}>{chordSymbol(c)}</option>)}</select></label>
            {weakChange && <span className="small muted">Suggested (your weakest change): {weakChange.replace('>', ' ⇄ ')}</span>}
          </div>
          <ChangeDrill key={pair} from={a} to={b} />
        </Card>
      )}
      {tab === 'metronome' && <Card><Metronome initialBpm={70} /></Card>}
      {tab === 'quiz' && (
        <Card title="30-second quizzes">
          <div className="seg" role="radiogroup" aria-label="Which quiz">
            {([['mixed', 'Chords & notes'], ['ear', 'Major or minor? (ears)'], ['problem', 'Spot the problem (ears)']] as const).map(([id, label]) => (
              <button key={id} role="radio" aria-checked={quizKind === id} className={quizKind === id ? 'on' : ''} onClick={() => { setQuizKind(id); setRound(r => r + 1); }}>{label}</button>
            ))}
          </div>
          <p className="small muted">{quizKind === 'mixed' ? 'Name chords from their shape, find notes on the neck, spot a finger in the wrong place.' : quizKind === 'ear' ? 'Major chords sound bright and settled; minor chords sound darker. Train your ear and you start recognising chords in songs.' : 'Hear a clean chord and the same chord with a muted string: which was clean? Training your ears means you catch problems yourself.'}</p>
          <QuickQuiz key={quizKind + round} kinds={quizKind === 'mixed' ? undefined : [quizKind]} onAgain={() => setRound(r => r + 1)} />
        </Card>
      )}
    </div>
  );
}

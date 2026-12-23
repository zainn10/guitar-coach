import { useState } from 'react';
import { SONGS, songById, chordById, THRESHOLDS } from '../content';
import { Song } from '../audio/performance';
import { TakeRunner, Take } from '../checks/TakeRunner';
import { ScoreTrend } from '../checks/ScoreTrend';
const songMarks = () => ({ moveOn: (THRESHOLDS.mastery as { moveOn?: { song?: { minGreen?: number } } }).moveOn?.song?.minGreen, mastered: THRESHOLDS.mastery.song.minGreen });
import type { CheckState, TakeSummary } from '../storage/store';
import { TakeView } from '../visuals/TakeView';
import { chordSymbol, chordText } from '../visuals/ChordDiagram';
import { capoFor } from '../engine/capo';
import { recordTake } from '../engine/progress';
import { songUnlocked, songChords, knownChords } from '../engine/course';
import { store } from '../storage/store';
import { Card, useStore, PageHead, LockIcon } from '../ui';
import { StrumPattern } from '../visuals/StrumPattern';
import { ChordDiagram } from '../visuals/ChordDiagram';
import { AskClaude } from '../ask/AskClaude';

const KIND_LABEL = { practice: 'Practice progressions', traditional: 'Traditional songs (chords only)', goal: 'Goal songs (chord progressions only)' };

/** Tempo ladder: start slow; after 2 clean takes in a row, go up 5 bpm, up to the target tempo. */
export function ladderFor(song: Song) {
  const l = store.get().ladders[song.id];
  return l ?? { bpm: song.startBpm ?? Math.max(40, song.bpm - 20), cleanReps: 0, best: 0 };
}

export function SongPractice({ song, onDone }: { song: Song; onDone?: () => void }) {
  const d = useStore();
  const ladder = ladderFor(song);
  const [bpm, setBpm] = useState(ladder.bpm);
  const [take, setTake] = useState<Take | null>(null);
  const [fix, setFix] = useState<{ range: [number, number]; bpm: number; clean: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loopFrom, setLoopFrom] = useState(1);
  const [loopTo, setLoopTo] = useState(Math.min(4, song.bars.length));
  const minGreen = THRESHOLDS.mastery.song.minGreen;

  const afterTake = (t: Take) => {
    setTake(t);
    if (fix) {
      const clean = t.result.greenCount === t.result.bars.length;
      if (clean) {
        const next = Math.min(song.bpm, fix.bpm + 5);
        if (fix.bpm >= song.bpm || next === fix.bpm) { setMsg(`Those bars are clean at ${fix.bpm} bpm. Fix-it loop complete!`); setFix(null); }
        else { setFix({ ...fix, bpm: next, clean: fix.clean + 1 }); setMsg(`Clean! Speeding up to ${next} bpm.`); }
      } else setMsg('Not clean yet. Same tempo again: relax and keep going.');
      recordTake(song.id, t, song.bpm);
      return;
    }
    recordTake(song.id, t, song.bpm);
    const ratio = t.result.greenCount / t.result.bars.length;
    const l = ladderFor(song);
    if (ratio >= 0.9 && t.bpm >= l.bpm) {
      const reps = l.cleanReps + 1;
      if (reps >= 2 && l.bpm < song.bpm) {
        const nb = Math.min(song.bpm, l.bpm + 5);
        store.setLadder(song.id, { bpm: nb, cleanReps: 0, best: Math.max(l.best, t.bpm) });
        setBpm(nb);
        setMsg(`Two clean takes in a row: the tempo ladder moves up to ${nb} bpm.`);
      } else {
        store.setLadder(song.id, { ...l, cleanReps: reps, best: Math.max(l.best, t.bpm) });
        setMsg(l.bpm >= song.bpm ? `Clean at full tempo (${song.bpm} bpm)!` : `Clean take! One more clean take at ${l.bpm} bpm and the tempo goes up.`);
      }
    } else {
      store.setLadder(song.id, { ...l, cleanReps: 0 });
      setMsg(ratio >= minGreen ? 'Good take. Get it fully clean twice to move up the tempo ladder.' : 'Some bars need work. Try the fix-it loop on the trouble spots.');
    }
  };

  return (
    <div className="song-practice">
      <div className="row wrap spread">
        <div className="row wrap">
          <span className="muted">Tempo</span>
          <button className="btn small" disabled={!!fix} onClick={() => setBpm(Math.max(30, bpm - 5))}>−5</button>
          <strong className="tempo">{fix ? fix.bpm : bpm} <abbr className="term" title="beats per minute: how fast the music goes">bpm</abbr></strong>
          <button className="btn small" disabled={!!fix} onClick={() => setBpm(Math.min(200, bpm + 5))}>+5</button>
        </div>
        <span className="small muted">Tempo ladder: {ladder.bpm} → {song.bpm} bpm{ladder.best ? ` · best clean ${ladder.best}` : ''}</span>
      </div>
      {!fix && song.bars.length > 2 && (
        <details className="loop-chooser">
          <summary>Loop just part of the song</summary>
          <div className="row wrap">
            <label>From bar <select value={loopFrom} onChange={e => { const v = +e.target.value; setLoopFrom(v); if (loopTo < v) setLoopTo(v); }}>{song.bars.map((b, i) => <option key={i} value={i + 1}>{i + 1}: {chordText(b)}</option>)}</select></label>
            <label>to bar <select value={loopTo} onChange={e => setLoopTo(+e.target.value)}>{song.bars.map((b, i) => i + 1 >= loopFrom && <option key={i} value={i + 1}>{i + 1}: {chordText(b)}</option>)}</select></label>
            <button className="btn primary" onClick={() => { setFix({ range: [loopFrom, loopTo], bpm, clean: 0 }); setMsg(null); setTake(null); }}>Loop these bars</button>
          </div>
          <p className="small muted">Plays those bars twice through at the current tempo. Each clean pass speeds it up by 5.</p>
        </details>
      )}
      {fix && <p className="note warn"><strong>Fix-it loop:</strong> bars {fix.range[0]}–{fix.range[1]}, twice through, at {fix.bpm} bpm. <button className="btn link" onClick={() => setFix(null)}>Exit loop</button></p>}
      <TakeRunner key={fix ? `fix-${fix.bpm}` : `song-${bpm}`} onStart={() => { setTake(null); setMsg(null); }} song={song} bpm={fix ? fix.bpm : bpm} barRange={fix?.range} loops={fix ? 2 : 1}
        startLabel={take ? 'Play again' : 'Start'} onResult={afterTake}
        bigSummary={take ? <div className="take-big-summary"><p className="tbs-score">{take.result.headline.replace(' Tap a bar to see what happened.', '')}</p>{msg && <p className="small">{msg}</p>}<ScoreTrend state={songTrend(d.takes, song.id)} big marks={songMarks()} /></div> : null} />
      {msg && <p className="note ok" role="status">{msg}</p>}
      <ScoreTrend state={songTrend(d.takes, song.id)} marks={songMarks()} />
      {take && <Card title="Song map"><TakeView take={take} onFixIt={range => { setFix({ range, bpm: Math.max(40, (fix?.bpm ?? bpm) - 15), clean: 0 }); setMsg(null); }} /></Card>}
      {onDone && <button className="btn" onClick={onDone}>Done with this song</button>}
    </div>
  );
}

export function Songs({ sub }: { sub?: string }) {
  const d = useStore();
  const { settings } = d;
  const open = sub ? songById(sub) : undefined;
  if (open) {
    const unlocked = songUnlocked(d, open);
    return (
      <div className="stack">
        <a className="back-link" href="#songs">← All songs</a>
        <PageHead className="song-head" ghost={`${open.bpm}`} eyebrow={<>{open.credit}{open.capo ? ` · Capo on fret ${open.capo}` : ''} · {open.bpm} bpm target · {open.time ?? (open.beatsPerBar === 12 ? '12-beat compás' : `${open.beatsPerBar}/4`)}</>} title={open.title} />
        {open.notes && <p>{open.notes}</p>}
        <div className="chord-row">{songChords(open).map(c => <ChordDiagram key={c} chord={chordById(c)} view={settings.diagramView} width={175} />)}</div>
        {(() => {
          const cap = capoFor(songChords(open));
          return cap && (
            <div className="note capo-tip">
              <strong>Easier with a capo:</strong> put a capo on <strong>fret {cap.capo}</strong> and these barre chords become open shapes: {cap.shapes.map((x, i) => <span key={x.from}>{i ? ', ' : ''}{chordSymbol(x.from)} → <a href={`#chords/${x.to}`}>{chordSymbol(x.to)} shape</a></span>)}.
              <span className="small muted"> Good for playing for fun or along with a recording. The scored play-along here listens for the standard shapes above, so use those when you're being checked.</span>
            </div>
          );
        })()}
        {open.pattern && <Card title="Strumming pattern"><StrumPattern pattern={open.pattern} bpm={open.startBpm ?? open.bpm} chords={open.bars.slice(0, 4).map(b => b.split(' ')[0])} beatsPerBar={open.beatsPerBar} /></Card>}
        {unlocked
          ? <Card title="Play along"><SongPractice song={open} /></Card>
          : <Card><p><strong>Locked.</strong> You'll unlock this when you've learned: {songChords(open).filter(c => !knownChords(d).includes(c)).join(', ')}.</p><p className="small muted">You can still listen to the pattern above and look at the chords.</p></Card>}
        <AskClaude context={`Working on the play-along "${open.title}" (chords ${songChords(open).join(', ')}, target ${open.bpm} bpm).`} />
      </div>
    );
  }
  const groups: ('practice' | 'traditional' | 'goal')[] = ['practice', 'traditional', 'goal'];
  return (
    <div className="stack">
      <PageHead ghost="Songs" eyebrow={`${SONGS.filter(s => songUnlocked(d, s)).length} of ${SONGS.length} unlocked`} title="Songs" lead="Play-alongs unlock as soon as you know their chords. Every one starts slow and speeds up 5 beats per minute after two clean takes in a row (the bar on each song shows how close you are to full speed). Chord progressions only: no lyrics or melodies." />
      {groups.map(g => (
        <section key={g}>
          <h2 className="group-title">{KIND_LABEL[g]}</h2>
          <div className="song-grid stagger">
            {SONGS.filter(s => (s.kind ?? 'practice') === g).map(s => {
              const un = songUnlocked(d, s);
              const it = d.items[`song:${s.id}`];
              return (
                <a key={s.id} href={`#songs/${s.id}`} className={`song-card ${un ? '' : 'locked'}`}>
                  <span className="song-title">{un ? '' : <><LockIcon />{' '}</>}{s.title}</span>
                  <span className="small muted">{songChords(s).map(chordSymbol).join(' · ')}</span>
                  <span className="small muted">{s.credit}</span>
                  {un && (() => {
                    // tempo ladder: where you are between the starting speed and the target
                    const l = ladderFor(s), lo = s.startBpm ?? Math.max(40, s.bpm - 20);
                    const pct = Math.round(((l.bpm - lo) / Math.max(1, s.bpm - lo)) * 100);
                    return <span className="song-tempo small"><span className="strength"><span style={{ width: `${Math.max(4, pct)}%` }} /></span> <abbr title="beats per minute">{l.bpm} / {s.bpm} bpm</abbr>{l.bpm >= s.bpm ? ' ✓' : ''}</span>;
                  })()}
                  {it && !un && <span className="strength"><span style={{ width: `${Math.round(it.strength * 100)}%` }} /></span>}
                </a>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** A song's last full takes (not fix-it loops) as a score history: share of bars solid, best so far. */
export function songTrend(takes: TakeSummary[], songId: string): CheckState | undefined {
  const mine = takes.filter(t => t.song === songId && t.statuses.length > 0);
  if (!mine.length) return undefined;
  const moveOn = (THRESHOLDS.mastery as { moveOn?: { song?: { minGreen?: number } } }).moveOn?.song?.minGreen ?? 0.6;
  const mastered = THRESHOLDS.mastery.song.minGreen;
  const scored = mine.map(t => {
    const g = t.statuses.filter(x => x === 'green').length, score = g / t.statuses.length;
    return { t: t.t, score, level: score >= mastered ? 'mastered' as const : score >= moveOn ? 'moveOn' as const : 'none' as const, text: `${g} of ${t.statuses.length} bars solid${t.bpm ? ` at ${t.bpm} bpm` : ''}` };
  });
  const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
  return { recent: scored.slice(-12), best: best.score, bestText: best.text };
}

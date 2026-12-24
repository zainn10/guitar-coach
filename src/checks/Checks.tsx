// Mastery checks: each lesson ends with measurable checks. Each check has two levels:
// "good enough to move on" (unlocks the next lesson) and "mastered" (the long-term goal).
// Anything short of mastered goes on the polishing list and comes back in daily practice.
// When a check falls short, we say exactly what, link the right help topic, and the weak item
// comes back in your sessions. After three honest tries, ordinary checks offer "Move on anyway".
import { checkLevels, levelFor, markText, SKIP_AFTER_FAILS, type CheckLevels, type Level } from '../engine/passMarks';
import { useEffect, useRef, useState } from 'react';
import { Check, Lesson, songById, lessonById, THRESHOLDS } from '../content';
import { lessonAfter } from '../engine/course';
import { checkCounts, checkName, lessonMastered, onPolishingList, tempoLadder, type ResultSource } from '../engine/polish';
import { engine } from '../audio/engine';
import { detectPitch, tunerReading, TunerTracker } from '../audio/tuner';
import { useStrums } from '../audio/useStrums';
import { analyseNoteSequence } from '../audio/stringCheck';
import { OPEN_STRING_MIDI, STRING_SHORT, STRING_LABEL, noteName, ordinal } from '../audio/notes';
import { Song } from '../audio/performance';
import { parsePicking } from '../visuals/PickingPattern';
import { StrumPattern } from '../visuals/StrumPattern';
import { ChordCheckBody } from '../screens/ChordCheck';
import { ChangeDrill } from './ChangeDrill';
import { TakeRunner, Take } from './TakeRunner';
import { BarResults } from '../visuals/SongMap';
import { CheckRef, ScoreTrend, scoreMarks, useCheckState } from './ScoreTrend';
import { TakeView } from '../visuals/TakeView';
import { chordText } from '../visuals/ChordDiagram';
import { recordTake } from '../engine/progress';
import { store } from '../storage/store';
import { TroubleLink } from '../screens/Help';
import { startMic, stopMic, micErrorText, useStore, StopListening, useEngineState, Labels, Spinner } from '../ui';
import { celebrate, celebrationSize, flyTick } from '../motion';
import { playNote } from '../audio/sounds';

/** What one try reached: mastered, good enough to move on, or neither. */
export interface Outcome { level: Level; score: number; shortfall: string[]; troubles?: string[]; summary?: string }
type Done = (o: Outcome) => void;

type Q = Extract<Check, { type: 'quiz' }>;
function QuizCheck({ levels, onDone }: { levels: CheckLevels; onDone: Done }) {
  const check = levels.mastered as Q;
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const total = check.questions.length;
  const correct = check.questions.filter((q, i) => answers[i] === q.answer).length;
  const level = levelFor(levels, correct / total);
  return (
    <div className="quiz">
      {check.questions.map((q, i) => (
        <fieldset key={i} className="quiz-q">
          <legend>{i + 1}. {q.q}</legend>
          {q.options.map((o, k) => {
            const state = submitted ? (k === q.answer ? 'right' : answers[i] === k ? 'wrong' : '') : '';
            return (
              <label key={k} className={`quiz-opt ${answers[i] === k ? 'picked' : ''} ${state}`}>
                <input type="radio" name={`q${i}`} checked={answers[i] === k} disabled={submitted} onChange={() => setAnswers({ ...answers, [i]: k })} /> {o}
              </label>
            );
          })}
          {submitted && answers[i] !== q.answer && q.explain && <p className="small explain">{q.explain}</p>}
        </fieldset>
      ))}
      {!submitted
        ? <button className="btn primary" disabled={Object.keys(answers).length < total} onClick={() => {
          setSubmitted(true);
          store.addQuiz('lesson', correct, total);
          onDone({ level, score: correct / total, summary: `${correct} of ${total} answers right`, shortfall: check.questions.filter((q, i) => answers[i] !== q.answer).map(q => `Quiz: ${q.q}`) });
        }}>Check my answers</button>
        : <div className="row wrap"><strong>{correct} / {total} correct.</strong>{level !== 'mastered' && <button className="btn" onClick={() => { setAnswers({}); setSubmitted(false); }}>Try again</button>}</div>}
    </div>
  );
}

function SelfCheck({ check, onDone }: { check: Extract<Check, { type: 'self' }>; onDone: Done }) {
  const [ticked, setTicked] = useState<boolean[]>(check.items.map(() => false));
  return (
    <div className="selfcheck">
      <p className="small muted">Be honest: tick each one only when you can do it without thinking hard.</p>
      {check.items.map((it, i) => (
        <label key={i} className="self-item"><input type="checkbox" checked={ticked[i]} onChange={e => { const t = [...ticked]; t[i] = e.target.checked; setTicked(t); }} /> {it}</label>
      ))}
      <button className="btn primary" disabled={!ticked.every(Boolean)} onClick={() => onDone({ level: 'mastered', score: 1, shortfall: [] })}>I can do all of these</button>
    </div>
  );
}

function TuningCheck({ onDone }: { onDone: Done }) {
  const [inTune, setInTune] = useState<Record<number, boolean>>({});
  const [reading, setReading] = useState<{ s: number; c: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const streak = useRef<{ s: number; n: number }>({ s: 0, n: 0 });
  const tracker = useRef(new TunerTracker());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (!engine.running) { setRunning(false); return; }
      const p = tracker.current.push(engine.latest(8192), engine.sampleRate, performance.now());
      if (!p) return;
      const r = tunerReading(p.freq, p.clarity);
      setReading({ s: r.string, c: r.cents });
      if (Math.abs(r.cents) <= THRESHOLDS.tuner.inTuneCents) {
        streak.current = streak.current.s === r.string ? { s: r.string, n: streak.current.n + 1 } : { s: r.string, n: 1 };
        if (streak.current.n >= THRESHOLDS.tuner.holdReadings) setInTune(t => ({ ...t, [r.string]: true }));
      } else streak.current = { s: r.string, n: 0 };
    }, 60);
    return () => clearInterval(id);
  }, [running]);
  const done = [6, 5, 4, 3, 2, 1].every(s => inTune[s]);
  useEffect(() => { if (done) { stopMic(); setRunning(false); onDone({ level: 'mastered', score: 1, shortfall: [] }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="tuning-check">
      <p>Tune each string until it turns green (hold the note steady for a moment). Use the <a href="#tuner">Tuner</a> page if you want the big needle.</p>
      <div className="string-buttons">
        {[6, 5, 4, 3, 2, 1].map(s => <span key={s} className={`chip ${inTune[s] ? 'good' : ''} ${reading?.s === s ? 'on' : ''}`}>{STRING_SHORT[s]}<small>{inTune[s] ? '✓' : reading?.s === s ? `${reading.c > 0 ? '+' : ''}${Math.round(reading.c)}` : ordinal(s)}</small></span>)}
      </div>
      {!running && !done && <button data-pedal="go" data-pedal-prio="2" className="btn primary" onClick={async () => { setErr(null); try { await startMic(); setRunning(true); } catch (e) { setErr(micErrorText(e)); } }}>Start listening</button>}
      {running && <StopListening />}
      {err && <p className="error">{err}</p>}
    </div>
  );
}

type ChordC = Extract<Check, { type: 'chord' }>;
function ChordMastery({ levels, onDone }: { levels: CheckLevels; onDone: Done }) {
  const c = levels.mastered as ChordC;
  const outOf = c.outOf ?? THRESHOLDS.mastery.cleanChord.outOf;
  const { attempts } = useStore();
  // Only strums made during THIS check count, never older ones from practice or earlier tries;
  // otherwise opening the check could pass (or fail) you before you've played anything.
  // Every full row of strums is one try: mastered, good enough to move on, or neither.
  const seen = useRef(Date.now());
  const row = useRef<{ verdict: string; issues: string[] }[]>([]);
  const list = attempts[c.chord];
  useEffect(() => {
    const fresh = (list ?? []).filter(a => a.t > seen.current);
    if (!fresh.length) return;
    seen.current = Math.max(...fresh.map(a => a.t));
    row.current.push(...fresh);
    if (row.current.length < outOf) return;
    const done = row.current.slice(0, outOf);
    row.current = [];
    const n = done.filter(a => a.verdict === 'clean').length;
    const level = levelFor(levels, n);
    const summary = `${n} of ${outOf} clean strums`;
    if (level !== 'none') { stopMic(); onDone({ level, score: n / outOf, shortfall: [], summary }); return; }
    const issues = done.flatMap(a => a.issues);
    const common = [...new Set(issues)].slice(0, 3);
    onDone({ level, score: n / outOf, summary, shortfall: common.length ? common : ['Not enough clean strums yet'], troubles: issues.some(i => /isn't ringing|dies away/.test(i)) ? ['muted-strings', 'buzzing'] : ['buzzing'] });
  }, [list]); // eslint-disable-line react-hooks/exhaustive-deps
  return <ChordCheckBody chordId={c.chord} goal={{ outOf, clean: c.clean ?? outOf, moveOn: (levels.moveOn as ChordC).clean ?? outOf }} />;
}

function songFrom(id: string, bars: string[], bpm: number, pattern: string, checkChords = true, beatsPerBar = 4): Song {
  return { id, title: id, bpm, beatsPerBar, countInBars: 1, pattern, bars, checkChords };
}

/** A timed take judged on timing (accuracy: strum/pick checks) or on solid bars (green: play-alongs). */
function TimedTakeCheck({ song, bpm, levels, by, onDone, recordAs }: { song: Song; bpm: number; levels: CheckLevels; by: 'accuracy' | 'green'; onDone: Done; recordAs?: string }) {
  const [take, setTake] = useState<Take | null>(null);
  const [last, setLast] = useState<{ level: Level; summary: string } | null>(null);
  const st = useCheckState();
  // in Big screen the result, your best and your progress show right there, with Try again beside them
  const bigSummary = take && last ? (
    <div className={`take-big-summary lvl-${last.level}`}>
      <p className="tbs-level">{last.level === 'mastered' ? '★ Mastered' : last.level === 'moveOn' ? '✓ Good enough to move on' : 'Not yet: keep going'}</p>
      <p className="tbs-score">{last.summary}</p>
      <BarResults key={take.downbeats[0] + take.result.headline} bars={take.result.bars} beatMs={60000 / take.bpm} />
      <ScoreTrend state={st} big marks={scoreMarks(levels)} />
    </div>
  ) : null;
  return (
    <div>
      <TakeRunner song={song} bpm={bpm} compact bigSummary={bigSummary} startLabel={take ? 'Try again' : 'Start'} onStart={() => { setTake(null); setLast(null); }} onResult={t => {
        setTake(t);
        if (recordAs) recordTake(recordAs, t, songById(recordAs)?.bpm ?? song.bpm);
        const bars = t.result.bars;
        const matched = bars.reduce((a, b) => a + (b.matched ?? 0), 0);
        const loose = bars.reduce((a, b) => a + (b.looseMatched ?? b.matched ?? 0), 0);
        const expected = bars.reduce((a, b) => a + (b.expected ?? 1), 0);
        const acc = matched / Math.max(1, expected);           // strums right on the beat (mastered)
        const accLoose = loose / Math.max(1, expected);        // the pattern played, early/late forgiven (move on)
        const green = t.result.greenCount / bars.length;       // clean AND on time (mastered)
        const solid = t.result.chordSolidCount / bars.length;  // clean chords, timing aside (move on)
        // "Good enough to move on" is about playing the chords cleanly / the pattern; tight timing only counts towards "mastered"
        const strict = by === 'accuracy' ? acc : green, lenient = by === 'accuracy' ? accLoose : solid;
        const level: Level = levelFor(levels, strict) === 'mastered' ? 'mastered' : levelFor(levels, lenient) !== 'none' ? 'moveOn' : 'none';
        const mo = levels.moveOn as { accuracy?: number; minGreen?: number };
        const need = Math.min(bars.length, Math.ceil((mo.minGreen ?? 0) * bars.length - 1e-9));
        const shortfall = level !== 'none' ? [] : by === 'accuracy'
          ? [`${Math.round(accLoose * 100)}% of the pattern played (good enough to move on: ${Math.round((mo.accuracy ?? 0) * 100)}%)`]
          : [`${t.result.chordSolidCount} of ${bars.length} bars with clean chords (good enough to move on: ${need})`, ...t.result.trouble.filter(x => x.kind === 'chord' || x.problem === 'missed').slice(0, 3).map(x => x.kind === 'change' ? `${x.from}→${x.to} change ${x.problem}` : `${x.to}: ${x.problem}`)];
        const summary = by === 'accuracy'
          ? `${Math.round(accLoose * 100)}% of the pattern played · ${Math.round(acc * 100)}% right on the beat`
          : `${t.result.chordSolidCount} of ${bars.length} bars with clean chords · ${t.result.greenCount} also on time (${t.bpm} bpm)`;
        setLast({ level, summary });
        onDone({ level, score: lenient, summary, shortfall: shortfall.map(chordText), troubles: level !== 'none' ? [] : by === 'accuracy' ? ['losing-beat', 'stiff-strumming'] : ['slow-changes', 'stopping-at-changes'] });
      }} />
      {take && <TakeView take={take} showSave={false} />}
    </div>
  );
}

type NotesC = Extract<Check, { type: 'notes' }>;
function NotesCheck({ levels, onDone }: { levels: CheckLevels; onDone: Done }) {
  const check = levels.mastered as NotesC;
  const expected = check.notes.map(n => OPEN_STRING_MIDI[n.string] + n.fret);
  const [frames, setFrames] = useState<number[]>([]);
  const [result, setResult] = useState<ReturnType<typeof analyseNoteSequence> | null>(null);
  const [listening, setListening] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ignored, setIgnored] = useState(0);
  const [checking, setChecking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frameRef = useRef<number[]>([]);
  const finish = async (f: number[]) => {
    if (!f.length) return;
    const sr = engine.sampleRate;
    setChecking(true); // say so at once: the last note needs a moment to ring before it can be checked
    try { await engine.waitForFrame(f[f.length - 1] + Math.round(0.3 * sr)); } catch { setChecking(false); return; }
    setChecking(false);
    const from = f[0] - Math.round(0.4 * sr);
    const sig = engine.getRange(from, f[f.length - 1] + Math.round(0.3 * sr));
    stopMic(); setListening(false);
    const r = analyseNoteSequence(sig, sr, f.map(x => x - from), expected);
    setResult(r);
    const ok = r.filter(x => x.ok).length;
    const level = levelFor(levels, ok);
    onDone({ level, score: ok / r.length, summary: `${ok} of ${r.length} notes right`, shortfall: r.map((x, i) => x.ok ? null : x.unsure ? `Note ${i + 1} (${noteName(x.expected)}): ? didn't hear it clearly` : `Note ${i + 1}: expected ${noteName(x.expected)}, heard ${noteName(x.heard!)}`).filter(Boolean) as string[], troubles: level !== 'none' ? [] : ['buzzing', 'muted-strings'] });
  };
  useStrums(f => {
    const next = [...frameRef.current, f];
    frameRef.current = next; setFrames(next);
    if (timer.current) clearTimeout(timer.current);
    if (next.length >= expected.length + 1) finish(next);
    else timer.current = setTimeout(() => finish(next), 4000);
  }, listening, () => setIgnored(n => n + 1), 'pluck');
  const notesText = check.notes.map(n => `${STRING_SHORT[n.string]}${n.fret}`).join(' ');
  return (
    <div className="notes-check">
      <p>{check.label ?? 'Play these notes one at a time, evenly:'} <strong className="mono">{notesText}</strong></p>
      <div className={`note-seq ${result ? 'stagger' : ''}`}>
        {check.notes.map((n, i) => {
          const r = result?.[i];
          return <span key={i} className={`ns ${r ? (r.ok ? 'good' : r.unsure ? 'unsure' : 'bad') : i < frames.length && listening ? 'heard' : ''}`} title={`${STRING_LABEL[n.string]} string, fret ${n.fret}`}><small>{STRING_SHORT[n.string]}</small>{n.fret}</span>;
        })}
      </div>
      <div className="row wrap">
        <button className="btn small" onClick={() => expected.forEach((m, i) => setTimeout(() => playNote(m, undefined, 0.3, 0.6), i * 450))}>▶ Hear it</button>
        {!listening
          ? <button data-pedal="go" data-pedal-prio="2" className="btn primary" onClick={async () => { setErr(null); setResult(null); setIgnored(0); frameRef.current = []; setFrames([]); try { await startMic(); setListening(true); } catch (e) { setErr(micErrorText(e)); } }}>{result ? 'Try again' : 'Start listening'}</button>
          : <button className="btn stop" aria-busy={checking} disabled={checking} onClick={() => { finish(frameRef.current); }}><Labels cur={checking ? 'busy' : 'idle'} items={{ idle: "I've finished", busy: <><Spinner /> Checking…</> }} /></button>}
      </div>
      {listening && <p className="small muted">Listening: {frames.length} of {expected.length} notes heard.{ignored > 0 && ` Ignored ${ignored} small noise${ignored > 1 ? 's' : ''} (taps and knocks don't count, only clear notes).`}</p>}
      {err && <p className="error">{err}</p>}
    </div>
  );
}

type PickC = Extract<Check, { type: 'pick' }>;
function PickCheck({ levels, onDone }: { levels: CheckLevels; onDone: Done }) {
  const check = levels.mastered as PickC;
  // Picking patterns run continuously in eighth notes: one pluck on every half-beat.
  const steps = parsePicking(check.pattern, check.chord);
  const song = songFrom('pick', Array(check.bars ?? 4).fill(check.chord), check.bpm, 'D'.repeat((check.beats ?? 4) * (check.per ?? 2)), false, check.beats ?? 4);
  return (
    <div>
      <p className="mono">{steps.map(st => st.map(n => n.finger).join('+')).join(' ')}</p>
      <p>Play the pattern along with the clicks, {check.bars ?? 4} bars. The app checks your timing (single plucked notes are too quiet to check every finger).</p>
      <TimedTakeCheck song={song} bpm={check.bpm} levels={levels} by="accuracy" onDone={onDone} />
    </div>
  );
}

function BendCheck({ check, onDone }: { check: Extract<Check, { type: 'bend' }>; onDone: Done }) {
  const start = OPEN_STRING_MIDI[check.string] + check.fret;
  const target = start + check.semitones;
  const need = check.times ?? 3;
  const [cents, setCents] = useState<number | null>(null);
  const [hits, setHits] = useState(0);
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const hold = useRef(0);
  const armed = useRef(true);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (!engine.running) { setRunning(false); return; }
      const p = detectPitch(engine.latest(2048), engine.sampleRate, 0.85);
      if (!p) { armed.current = true; hold.current = 0; return; }
      const midi = 69 + 12 * Math.log2(p.freq / 440);
      const c = (midi - start) * 100;
      setCents(c);
      if (c < 40) armed.current = true; // back at (or near) the starting note: ready to count the next bend
      if (armed.current && Math.abs(midi - target) * 100 <= 25) {
        hold.current++;
        if (hold.current >= 3) { armed.current = false; hold.current = 0; setHits(h => h + 1); }
      } else hold.current = 0;
    }, 50);
    return () => clearInterval(id);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (hits >= need) { stopMic(); setRunning(false); onDone({ level: 'mastered', score: 1, shortfall: [], summary: `${need} bends on pitch` }); } }, [hits]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = cents === null ? 0 : Math.max(0, Math.min(1.25, cents / (check.semitones * 100)));
  return (
    <div className="bend-check">
      <p>Play the {STRING_LABEL[check.string]} string at fret {check.fret} ({noteName(start)}) and bend it up {check.semitones === 2 ? 'a whole step' : 'a half step'} to {noteName(target)}. Do it {need} times; each one counts when you hold the target pitch.</p>
      <button className="btn small" onClick={() => { playNote(start, undefined, 0.3, 0.6); setTimeout(() => playNote(target, undefined, 0.3, 0.6), 700); }}>▶ Hear start and target</button>
      <div className="bend-meter" aria-label="Pitch of your bend">
        <span className="bm-target" style={{ left: '80%' }}>target</span>
        <span className="bm-fill" style={{ width: `${Math.min(100, pct * 80)}%`, background: cents !== null && Math.abs(cents - check.semitones * 100) <= 25 ? 'var(--ok)' : 'var(--f1)' }} />
      </div>
      <p className="small">{cents === null ? 'Waiting for a note…' : cents < check.semitones * 100 - 25 ? 'Push a little further' : cents > check.semitones * 100 + 25 ? 'Too far: ease off' : 'On target!'} · Bends hit: <strong>{hits}/{need}</strong></p>
      {!running ? <button data-pedal="go" data-pedal-prio="2" className="btn primary" onClick={async () => { setErr(null); try { await startMic(); setRunning(true); } catch (e) { setErr(micErrorText(e)); } }}>Start listening</button> : <StopListening />}
      {err && <p className="error">{err}</p>}
    </div>
  );
}

/** One check, judged at both levels (`levels` from checkLevels or a refresh's shorter version). */
export function CheckView({ levels, onDone }: { levels: CheckLevels; onDone: Done }) {
  const check = levels.mastered;
  switch (check.type) {
    case 'quiz': return <QuizCheck levels={levels} onDone={onDone} />;
    case 'self': return <SelfCheck check={check} onDone={onDone} />;
    case 'tuning': return <TuningCheck onDone={onDone} />;
    case 'chord': return <ChordMastery levels={levels} onDone={onDone} />;
    case 'change': {
      const target = check.target ?? 30;
      const moveOn = (levels.moveOn as typeof check).target;
      return <ChangeDrill from={check.from} to={check.to} target={target} moveOnTarget={levels.single ? undefined : moveOn} seconds={check.seconds ?? 60} onFinish={(r, _passed, problems) => {
        const perMin = (r.clean * 60) / r.seconds;
        const level = levelFor(levels, perMin);
        const ok = level !== 'none';
        onDone({ level, score: Math.min(1, perMin / target), summary: `${Math.round(perMin)} clean changes a minute`, shortfall: ok ? [] : [`${Math.round(perMin)} clean changes per minute`, ...problems], troubles: ok ? [] : ['slow-changes', 'looking', ...(problems.some(p => /mut|dead|ring/i.test(p)) ? ['muted-strings'] : []), ...(problems.some(p => /buzz/i.test(p)) ? ['buzzing'] : [])] });
      }} />;
    }
    case 'strum': {
      const song = songFrom('strum', Array(check.bars ?? 4).fill(0).map((_, i) => (check.chords ?? ['G'])[i % (check.chords ?? ['G']).length]), check.bpm, check.pattern, false, check.beats ?? 4);
      return <div><StrumPattern pattern={check.pattern} bpm={check.bpm} chords={check.chords} beatsPerBar={check.beats ?? 4} start={check.start ?? 1} /><TimedTakeCheck song={song} bpm={check.bpm} levels={levels} by="accuracy" onDone={onDone} /></div>;
    }
    case 'song': {
      const full = songById(check.song)!;
      const s = check.bars ? { ...full, bars: full.bars.slice(0, check.bars) } : full;
      const bpm = check.bpm ?? full.bpm;
      return <div><p>Play <strong>{full.title}</strong>{check.bars ? ` (the first ${s.bars.length} bars)` : ''} along with the clicks at {bpm} bpm without stopping.</p><TimedTakeCheck song={s} bpm={bpm} levels={levels} by="green" onDone={onDone} recordAs={full.id} /></div>;
    }
    case 'notes': return <NotesCheck levels={levels} onDone={onDone} />;
    case 'pick': return <PickCheck levels={levels} onDone={onDone} />;
    case 'bend': return <BendCheck check={check} onDone={onDone} />;
  }
}

/** The two levels in words, quietly, above a check. Nothing for one-level checks. */
export function Marks({ levels }: { levels: CheckLevels }) {
  if (levels.single || !markText(levels.mastered)) return null;
  return (
    <p className="marks small">
      <span><span className="mk-sym" aria-hidden>✓</span> Good enough to move on: <strong>{markText(levels.moveOn, 'moveOn')}</strong></span>
      <span><span className="mk-sym" aria-hidden>★</span> Mastered: <strong>{markText(levels.mastered)}</strong></span>
    </p>
  );
}

/** What one try reached, said calmly. Mastered pops; move-on is encouraging; "not yet" is amber, never red. */
export function LevelFeedback({ o, levels, note }: { o: Outcome; levels: CheckLevels; note?: string }) {
  if (o.level === 'mastered') return <p className="note ok check-passed lf-mastered pop-in"><strong>★ Mastered!</strong>{o.summary && <> {o.summary}.</>}</p>;
  if (o.level === 'moveOn') return (
    <div className="note ok check-passed lf-moveon pop-in">
      <p><strong>✓ Good enough to move on</strong>{o.summary && <> · {o.summary}</>}.</p>
      {!levels.single && <p className="small">{note ?? <>Mastered is {markText(levels.mastered)}. We'll keep polishing this in your daily practice, a few minutes at a time: no rush.</>}</p>}
    </div>
  );
  return (
    <div className="shortfall">
      <h3>Not yet. Here's what fell short</h3>
      <ul className="stagger">{o.shortfall.map((s, k) => <li key={k}>{s}</li>)}</ul>
      {!levels.single && markText(levels.moveOn) && <p className="small">Good enough to move on: {markText(levels.moveOn, 'moveOn')}.</p>}
      <p className="small">{note ?? 'This is now a priority in your next practice sessions (Today page).'}{o.troubles?.length ? ' These might help:' : ''}</p>
      {!!o.troubles?.length && <div className="trouble-grid">{o.troubles.map(t => <TroubleLink key={t} id={t} />)}</div>}
    </div>
  );
}

const CHECK_TITLE: Record<Check['type'], string> = {
  quiz: 'Quick quiz', self: 'Self-check', tuning: 'Tune all six strings', chord: 'Clean chord check', change: 'One-minute change drill',
  strum: 'Strum in time', song: 'Play-along', notes: 'Play the notes', pick: 'Picking in time', bend: 'Bend to pitch',
};
const titleOf = (c: Check) => c.title ?? (c.type === 'chord' ? `Clean ${c.chord} chord` : c.type === 'change' ? `${c.from} ⇄ ${c.to} change drill` : CHECK_TITLE[c.type]);

export function LessonChecks({ lesson }: { lesson: Lesson }) {
  const d = useStore();
  const lp = d.lessons[lesson.id];
  const [open, setOpen] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<number, Outcome>>({});
  // motion: a passed check sends a tick up to its dot; passing the lesson or mastering a check gets a short celebration (bigger for checkpoints)
  const [justPassed, setJustPassed] = useState<{ i: number; lesson: boolean; mastered: boolean; n: number } | null>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    if (!justPassed) return;
    const card = cards.current[justPassed.i];
    const raf = requestAnimationFrame(() => {
      flyTick(card?.querySelector('.check-passed'), card?.querySelector('.check-dot'));
      if (justPassed.mastered || justPassed.lesson) setTimeout(() => celebrate(justPassed.lesson ? celebrationSize(lesson.id) : 'small', (justPassed.lesson && document.querySelector('.lesson-passed')) || card), 380);
    });
    return () => cancelAnimationFrame(raf);
  }, [justPassed]); // eslint-disable-line react-hooks/exhaustive-deps
  // a new attempt (the mic switching on) clears the last attempt's result box
  const { running: micOn } = useEngineState();
  useEffect(() => { if (micOn && open !== null) setFeedback(f => { const { [open]: _old, ...rest } = f; return rest; }); }, [micOn]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!lesson.checks.length) return null;
  const anyStrict = lesson.checks.some(c => checkLevels(lesson.id, c).strict);
  const many = lesson.checks.length > 1;
  return (
    <section className="lesson-checks" id="lesson-check" aria-label="Mastery checks">
      <h2>Mastery check</h2>
      <p className="small muted">Reach <strong>good enough to move on</strong> on {many ? 'each of these' : 'this'} to unlock the next lesson. <strong>Mastered</strong> is the long-term goal: anything short of it comes back in your daily practice until it's solid. You can always come back.{anyStrict && ' This is a checkpoint, so every check needs move-on level (no skipping): take as many days as you need.'}</p>
      {lesson.checks.map((raw, i) => {
        const levels = checkLevels(lesson.id, raw);
        const c = levels.mastered;
        const st = lp?.levels?.[i];
        const counted = checkCounts(lp, i, levels.strict);
        const mastered = !!st?.mastered;
        const passed = !!lp?.checks?.[i];
        const skipped = counted && !passed;
        const fb = feedback[i];
        const fails = st?.fails ?? 0;
        const cur = mastered ? 'm' : passed ? 'p' : skipped ? 'k' : open === i ? 'c' : 's';
        return (
          <div key={i} ref={el => { cards.current[i] = el; }} className={`check-card ${counted ? 'passed' : ''} ${mastered ? 'mastered' : ''} ${skipped ? 'moved' : ''}`}>
            <button className="check-head" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
              <span className={`check-dot ${mastered ? 'good star' : passed ? 'good' : skipped ? 'moved' : ''}`} aria-hidden>{mastered ? '★' : passed ? '✓' : skipped ? '↻' : i + 1}</span>
              <span className="check-title">{titleOf(c)}{st?.best !== undefined && !mastered && <span className="check-best small muted"> · best {Math.round(st.best * 100)}%</span>}</span>
              <span className="muted small"><Labels cur={open === i && cur !== 'm' && cur !== 'p' && cur !== 'k' ? 'c' : cur} items={{ s: 'Start', c: 'Close', p: 'Passed', m: 'Mastered', k: 'Moved on' }} /></span>
            </button>
            {open === i && (
              <div className="check-body unfold">
                <Marks levels={levels} />
                {passed && !mastered && !fb && <p className="small muted">Good enough to move on{st?.bestText ? ` (best so far: ${st.bestText})` : ''}. Have another go whenever you like: reaching mastered takes it off your polishing list.</p>}
                {skipped && <p className="small muted">You moved on from this one. It's on your polishing list and comes back in your daily practice; reaching move-on or mastered here counts too.</p>}
                <CheckRef.Provider value={{ lessonId: lesson.id, index: i }}>
                <CheckView levels={levels} onDone={o => {
                  const r = store.checkResult(lesson.id, i, o.level, o.score, o.shortfall, o.summary, 'lesson');
                  for (const sk of lesson.skills) store.record(sk, o.score, o.level !== 'none');
                  setFeedback(f => ({ ...f, [i]: o }));
                  if (o.level !== 'none') setJustPassed(j => ({ i, lesson: r.newlyPassed, mastered: r.newlyMastered, n: (j?.n ?? 0) + 1 }));
                  if (r.newlyPassed && o.level === 'mastered') setTimeout(() => setOpen(null), 1500);
                }} />
                </CheckRef.Provider>
                {fb && <LevelFeedback o={fb} levels={levels} />}
                <ScoreTrend state={st} marks={scoreMarks(levels)} />
                {!counted && fails >= SKIP_AFTER_FAILS && (levels.strict
                  ? <p className="note small skip-note">Checkpoints need <strong>good enough to move on</strong> on every check, so there's no skipping here. A few days of short daily practice on the weak spots usually gets you there.</p>
                  : <div className="move-anyway">
                    <p className="small">You've given this {fails} honest tries. You can move on now: it goes on your polishing list and comes back in your daily practice until it's solid.</p>
                    <button className="btn" onClick={() => { store.skipCheck(lesson.id, i); setFeedback(f => { const { [i]: _old, ...rest } = f; return rest; }); }}>Move on anyway (keep practising this)</button>
                  </div>)}
              </div>
            )}
          </div>
        );
      })}
      {lp && lessonPassedHere(lesson, lp) && <NextUp lessonId={lesson.id} fresh={!!justPassed?.lesson} />}
    </section>
  );
}

const lessonPassedHere = (lesson: Lesson, lp: NonNullable<ReturnType<typeof store.get>['lessons'][string]>) =>
  lp.status === 'passed' || lesson.checks.every((c, i) => checkCounts(lp, i, checkLevels(lesson.id, c).strict));

/** Shown once a lesson is passed: straight on to the next one. */
function NextUp({ lessonId, fresh }: { lessonId: string; fresh: boolean }) {
  const d = useStore();
  const next = lessonAfter(d, lessonId);
  const all = lessonMastered(d, lessonId);
  return (
    <div className={`note ok lesson-passed ${fresh ? 'pop-in' : ''}`}>
      <p><strong>{all ? 'Lesson mastered!' : 'Lesson passed!'}</strong> {next ? 'The next lesson is unlocked.' : 'That was the last lesson of the course.'}{!all && ' Anything not mastered yet is on your polishing list and comes back in your daily practice.'}</p>
      <div className="row wrap">
        {next && <a className="btn primary" href={`#lesson/${next.id}`}>Next lesson: {next.title} →</a>}
        <a className="btn" href="#today">Practise on the Today page</a>
      </div>
    </div>
  );
}

/** A polishing item from the list (Today block, Practice or Progress): the lesson's own check again,
 *  with a tempo ladder for songs. Reaching mastered takes it off the list. */
export function PolishCheck({ lessonId, index, source = 'polish' }: { lessonId: string; index: number; source?: ResultSource }) {
  const d = useStore();
  const lesson = lessonById(lessonId);
  const raw = lesson?.checks[index];
  const [fb, setFb] = useState<{ o: Outcome; note?: string } | null>(null);
  const levels = raw ? checkLevels(lessonId, raw) : null;
  const song = levels?.mastered.type === 'song' ? levels.mastered : null;
  const target = song ? song.bpm ?? songById(song.song)?.bpm ?? 80 : 0;
  const ladder = song ? tempoLadder(d.takes, song.song, target, (levels!.moveOn as typeof song).minGreen ?? 0.6) : [];
  const [bpm, setBpm] = useState<number>(ladder[0] ?? 0);
  if (!lesson || !raw || !levels) return <p className="muted">This item isn't in the course any more.</p>;
  const lp = d.lessons[lessonId];
  const st = lp?.levels?.[index];
  const below = !!song && bpm < target;
  const play: CheckLevels = song ? { ...levels, mastered: { ...levels.mastered, bpm } as Check, moveOn: { ...levels.moveOn, bpm } as Check } : levels;
  const listed = onPolishingList(lp, index, levels.strict);
  const nextRung = ladder.find(b => b > bpm);
  return (
    <div className="polish-check stack">
      <p className="small muted">From the lesson <a href={`#lesson/${lessonId}`}>{lesson.title}</a>{st?.bestText ? <> · best so far: <strong>{st.bestText}</strong></> : ''}{!listed && st?.mastered ? ' · ★ mastered' : ''}</p>
      <Marks levels={levels} />
      {song && ladder.length > 1 && (
        <div className="tempo-ladder" role="radiogroup" aria-label="Tempo ladder">
          <span className="small muted">Tempo ladder:</span>
          {ladder.map(b => <button key={b} role="radio" aria-checked={b === bpm} className={`chip ${b === bpm ? 'on' : ''}`} onClick={() => { setBpm(b); setFb(null); }}>{b}{b === target ? ' ★' : ''}</button>)}
          <span className="small muted">Climb a rung after a solid take. Only a take at {target} bpm can count as mastered.</span>
        </div>
      )}
      <CheckRef.Provider value={{ lessonId, index }}>
      <CheckView key={`${bpm}`} levels={play} onDone={o => {
        let level = o.level;
        let note: string | undefined;
        if (below && level === 'mastered') { level = 'moveOn'; note = nextRung ? `Solid at ${bpm} bpm. Next rung: ${nextRung} bpm.` : undefined; }
        else if (below && level === 'moveOn') note = `Good at ${bpm} bpm. One more solid take here, then climb to ${nextRung ?? target} bpm.`;
        const r = store.checkResult(lessonId, index, level, o.score, o.shortfall, o.summary, source);
        for (const sk of lesson.skills) store.record(sk, o.score, level !== 'none');
        setFb({ o: { ...o, level }, note });
        if (r.newlyMastered) setTimeout(() => celebrate('small', document.querySelector('.polish-check .check-passed')), 300);
      }} />
      </CheckRef.Provider>
      {fb && <LevelFeedback o={fb.o} levels={levels} note={fb.note ?? (fb.o.level === 'none' ? 'No problem: it comes back sooner in your daily practice.' : undefined)} />}
      <ScoreTrend state={st} marks={scoreMarks(levels)} />
      {fb?.o.level === 'mastered' && <p className="small muted">That's it off your polishing list. ★</p>}
      {fb && below && fb.o.level !== 'none' && nextRung && <button className="btn" onClick={() => { setBpm(nextRung); setFb(null); }}>Climb to {nextRung} bpm →</button>}
    </div>
  );
}

export { checkName };

import { useEffect, useMemo, useState } from 'react';
import { engine } from '../audio/engine';
import { addStrum } from '../audio/synth';
import { chordSymbol } from '../visuals/ChordDiagram';
import { makeQuiz, QuizQ } from '../engine/quiz';
import { chordsSoFar } from '../engine/course';
import { ChordDiagram } from '../visuals/ChordDiagram';
import { Fretboard, noteNameAt } from '../visuals/Fretboard';
import { playChord } from '../audio/sounds';
import { chordById } from '../content';
import { store } from '../storage/store';
import { useStore } from '../ui';
import { ordinal, STRING_LABEL } from '../audio/notes';

export function QuickQuiz({ kinds, onDone, onAgain, seconds = 30 }: { kinds?: QuizQ['kind'][]; onDone?: (correct: number, total: number) => void; onAgain?: () => void; seconds?: number }) {
  const d = useStore();
  const qs = useMemo(() => makeQuiz(chordsSoFar(d), 3, kinds), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null); // the option you tapped: it shakes if wrong, pops if right
  const [left, setLeft] = useState(seconds);
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (over) return;
    const id = setInterval(() => setLeft(l => { if (l <= 1) { clearInterval(id); return 0; } return l - 1; }), 1000);
    return () => clearInterval(id);
  }, [over]);
  useEffect(() => { if (left === 0 && !over) finish(correct); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  const finish = (c: number) => {
    setOver(true);
    store.addQuiz(kinds?.join('+') ?? 'mixed', c, qs.length);
    store.record('skill:recall', c / qs.length, c / qs.length >= 0.67);
    onDone?.(c, qs.length);
  };
  const answer = (ok: boolean, explain: string) => {
    const c = correct + (ok ? 1 : 0);
    setCorrect(c);
    setFeedback(ok ? '✓ Right!' : `✕ ${explain}`);
    setTimeout(() => {
      setFeedback(null); setPicked(null);
      if (i + 1 >= qs.length) finish(c); else setI(i + 1);
    }, ok ? 700 : 1800);
  };
  if (over) return (
    <div className="quick-quiz done">
      <div className={`drill-big ${correct === qs.length ? 'pop-in' : 'fade-in'}`}>{correct}/{qs.length}</div>
      <p>{correct === qs.length ? 'Perfect recall!' : correct > 0 ? 'Good. The ones you missed will come back.' : "Time's up. These will come back soon."}</p>
      {onAgain && <button className="btn primary" onClick={onAgain}>Another round</button>}
    </div>
  );
  const q = qs[i];
  return (
    <div className="quick-quiz">
      <div className="row spread"><span className="small muted">Question {i + 1} of {qs.length}</span><span className={`timer ${left < 10 ? 'low' : ''}`}>{left}s</span></div>
      <QuestionView key={i} q={q} onAnswer={answer} disabled={!!feedback} picked={picked} onPick={setPicked} />
      {feedback && <p className={`qq-feedback ${feedback.startsWith('✓') ? 'good' : 'bad'}`} aria-live="assertive">{feedback}</p>}
    </div>
  );
}

/** Answer buttons: the one you picked shakes briefly when it's wrong and pops when it's right
 *  (only that option moves, never the whole quiz). */
function Options({ options, answer, disabled, picked, onPick }: { options: string[]; answer: string; disabled: boolean; picked: string | null; onPick: (o: string) => void }) {
  return <div className="qq-options">{options.map(o => <button key={o} className={`btn ${picked === o ? (o === answer ? 'pop-in' : 'shake') : ''}`} disabled={disabled} onClick={() => onPick(o)}>{o}</button>)}</div>;
}

function QuestionView({ q, onAnswer, disabled, picked, onPick }: { q: QuizQ; onAnswer: (ok: boolean, explain: string) => void; disabled: boolean; picked: string | null; onPick: (o: string) => void }) {
  const { settings } = useStore();
  const pick = (o: string, answer: string, explain: string) => { onPick(o); onAnswer(o === answer, explain); };
  if (q.kind === 'name') return (
    <div className="qq">
      <p className="qq-prompt">Which chord is this?</p>
      <ChordDiagram chord={q.chord} view={settings.diagramView} width={200} title={false} />
      <Options options={q.options} answer={q.answer} disabled={disabled} picked={picked} onPick={o => pick(o, q.answer, `It's ${q.answer} (${chordById(q.answer).name}).`)} />
    </div>
  );
  if (q.kind === 'find') return (
    <div className="qq">
      <p className="qq-prompt">Tap where <strong>{q.note}</strong> is on the <strong>{STRING_LABEL[q.string]}</strong> string.</p>
      <Fretboard from={0} to={5} strings={[q.string]} onPick={(s, f) => { if (s !== q.string || disabled) return; onAnswer(noteNameAt(s, f) === q.note, `${q.note} on the ${ordinal(q.string)} string is at fret ${[0, 1, 2, 3, 4, 5].find(x => noteNameAt(q.string, x) === q.note)}.`); }} />
    </div>
  );
  if (q.kind === 'mistake') return (
    <div className="qq">
      <p className="qq-prompt">This is meant to be <strong>{q.chord.id}</strong>, but one finger is in the wrong place. Which string?</p>
      <ChordDiagram chord={q.wrong} view={settings.diagramView} width={200} title={false} />
      <Options options={q.options} answer={q.answer} disabled={disabled} picked={picked} onPick={o => pick(o, q.answer, `It's the ${q.answer}.`)} />
    </div>
  );
  if (q.kind === 'problem') return <ProblemQuestion q={q} onAnswer={onAnswer} disabled={disabled} picked={picked} onPick={onPick} />;
  return (
    <div className="qq">
      <p className="qq-prompt">Listen. Is this chord major or minor?</p>
      <button className="btn" onClick={() => playChord(chordById(q.play))}>▶ Play again</button>
      <PlayOnce chord={q.play} />
      <Options options={q.options} answer={q.answer} disabled={disabled} picked={picked} onPick={o => pick(o, q.answer, `It was ${q.play}: ${q.answer.toLowerCase()}.`)} />
    </div>
  );
}

function PlayOnce({ chord }: { chord: string }) {
  useEffect(() => { playChord(chordById(chord)); }, [chord]);
  return null;
}

/** Plays a chord twice: once clean, once with one string muted (touched by a finger). */
function ProblemQuestion({ q, onAnswer, disabled, picked, onPick }: { q: Extract<QuizQ, { kind: 'problem' }>; onAnswer: (ok: boolean, explain: string) => void; disabled: boolean; picked: string | null; onPick: (o: string) => void }) {
  const play = async () => {
    const ctx = await engine.ensureContext();
    const sr = ctx.sampleRate;
    const one = Math.round(1.6 * sr);
    const buf = new Float32Array(one * 2 + sr);
    const chord = chordById(q.chord);
    addStrum(buf, sr, Math.round(0.1 * sr), chord, { gain: 0.3, spreadMs: 22, damped: q.cleanFirst ? [] : [q.mutedString] });
    addStrum(buf, sr, Math.round(0.1 * sr) + one, chord, { gain: 0.3, spreadMs: 22, damped: q.cleanFirst ? [q.mutedString] : [] });
    engine.play(buf);
  };
  useEffect(() => { play(); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="qq">
      <p className="qq-prompt">Two strums of <strong>{chordSymbol(q.chord)}</strong>. In one, a string is muted. Which one was <strong>clean</strong>?</p>
      <button className="btn" onClick={play}>▶ Play both again</button>
      <Options options={q.options} answer={q.answer} disabled={disabled} picked={picked} onPick={o => { onPick(o); onAnswer(o === q.answer, `${q.answer} was clean. In the other, the ${ordinal(q.mutedString)} string was muted: listen for the note that stops short.`); }} />
    </div>
  );
}

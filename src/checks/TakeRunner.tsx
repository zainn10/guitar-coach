// Runs one "take": count-in, metronome, chord prompts, recording, then scoring.
// Used by play-alongs, strumming checks, picking checks and fix-it loops.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { engine } from '../audio/engine';
import { scheduleClicks } from '../audio/metronome';
import { scheduleStrums } from '../audio/sounds';
import { analyseTake, Song, TakeResult, barStrums, BarResult, barLook } from '../audio/performance';
import { useStrums } from '../audio/useStrums';
import { ChordDiagram, chordText } from '../visuals/ChordDiagram';
import { CHORDS, chordById, THRESHOLDS } from '../content';
import { effectiveLatency, store } from '../storage/store';
import { useStore, startMic, stopMic, micErrorText, MicIcon, Swap, Labels, Spinner } from '../ui';

export interface Take { signal: Float32Array; sr: number; downbeats: number[]; result: TakeResult; bpm: number; song: Song }

/** The chord itself was fine, but strums of the pattern weren't heard. */
export const hasGaps = (b: BarResult) => (!b.chordResult || b.chordResult.verdict === 'clean') && (b.expected ?? 1) > 1 && (b.matched ?? 0) < (b.expected ?? 1);

/** A short verdict for one bar, shown the moment it's been played. */
export function barVerdict(b: BarResult): { word: string; detail: string } {
  if (b.status === 'green') return { word: 'Solid', detail: 'On time and clean.' };
  if (b.onsetFrame === null) return { word: 'Missed', detail: 'No strum heard on the change. Keep strumming, even if the chord isn\'t ready.' };
  // chord problems come first: they matter more than timing
  const r = b.chordResult;
  if (r && (r.verdict === 'wrong-chord' || r.verdict === 'too-quiet')) return { word: 'Struggling', detail: r.summary };
  const issue = r?.verdict === 'issues' ? r.issues.find(x => x.certain) : undefined;
  if (issue) return { word: 'Messy', detail: chordText(`${issue.message} ${issue.fix}`) };
  // the chord was fine: timing is only ever a tip
  const off = b.offsetMs ?? 0;
  if (barLook(b) === 'timing') {
    const way = off > 0 ? 'late' : 'early';
    return { word: r ? `Clean, a bit ${way}` : `A bit ${way}`, detail: `${r ? 'The chord was good. ' : ''}Timing tightens up with practice.` };
  }
  if (hasGaps(b)) return { word: b.status === 'red' ? 'Most strums missing' : 'Some strums missing', detail: `${r ? 'The chord was good. ' : ''}I heard ${b.matched} of the ${b.expected} strums in the pattern. Keep your hand moving, even if some miss.` };
  const other = b.messages.find(m => !/ (late|early)\.$/.test(m)) ?? b.messages[0];
  return { word: 'Messy', detail: chordText(other?.replace(/^Bar \d+( \([^)]*\))?:\s*/, '') ?? 'Some strings or strums were not clean.') };
}

export function TakeRunner({ song, bpm, barRange, loops = 1, onResult, onStart, startLabel = 'Start', compact = false, bigSummary, repeat = false, autoStart = 0, loopNote, onLoopEnd }: {
  song: Song; bpm: number; barRange?: [number, number]; loops?: number;
  /** return 'stop' to end a repeating loop */
  onResult: (take: Take) => void | 'stop'; onStart?: () => void; startLabel?: string; compact?: boolean;
  /** shown inside Big screen after a take (result, best, progress), so there's no need to leave it */
  bigSummary?: ReactNode;
  /** loop practice: start the next round by itself (count-in first) until Stop is pressed */
  repeat?: boolean;
  /** change this number to start straight away (the learner pressed "Start loop") */
  autoStart?: number;
  /** what's happening in the loop: shown in the runner, so it's there in Big screen too */
  loopNote?: ReactNode;
  onLoopEnd?: () => void;
}) {
  const { settings } = useStore();
  const [phase, setPhase] = useState<'idle' | 'starting' | 'running' | 'analysing' | 'demo'>('idle');
  const stopDemo = useRef<() => void>(() => {});
  // Big screen: the play-along fills the screen, readable from across the room
  const box = useRef<HTMLDivElement>(null);
  const [big, setBig] = useState(false);
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setBig(false); };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const toggleBig = async () => {
    if (big) { setBig(false); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); return; }
    setBig(true);
    await box.current?.requestFullscreen?.().catch(() => {});
  };
  const stopGuide = useRef<() => void>(() => {});
  const [pos, setPos] = useState<{ bar: number; beat: number } | null>(null);
  const [flash, setFlash] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  // verdicts for bars already played in this take (index in `sequence`)
  const [live, setLive] = useState<Record<number, BarResult>>({});
  const [lastLive, setLastLive] = useState<number | null>(null);
  const cancel = useRef<() => void>(() => {});
  const lat = effectiveLatency(settings);
  const [b0, b1] = barRange ?? [1, song.bars.length];
  // bars actually played, in order (a fix-it loop repeats its section)
  const sequence: number[] = [];
  for (let l = 0; l < loops; l++) for (let b = b0; b <= b1; b++) sequence.push(b - 1);
  useStrums(() => setFlash(f => f + 1), phase === 'running');
  // `runId` changes whenever a take is stopped, so a take that was still starting up knows not to carry on
  const runId = useRef(0);
  const busy = useRef(false);
  const again = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [looping, setLooping] = useState(false);
  const loopRef = useRef(false);
  const startRef = useRef<() => void>(() => {});
  const setLoop = (on: boolean) => { loopRef.current = on; setLooping(on); };
  const halt = () => {
    runId.current++; busy.current = false;
    if (again.current) clearTimeout(again.current);
    cancel.current(); cancel.current = () => {}; stopGuide.current(); stopMic();
  };
  const stopAll = () => { const was = loopRef.current; halt(); setPos(null); setPhase('idle'); setLoop(false); if (was) onLoopEnd?.(); };
  useEffect(() => () => { if (busy.current || loopRef.current) halt(); stopDemo.current(); stopGuide.current(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // a different tempo or section stops what's playing, except the loop's own step up between rounds
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    stopDemo.current();
    if (loopRef.current ? !repeat : busy.current) stopAll();
  }, [bpm, b0, b1, repeat]); // eslint-disable-line react-hooks/exhaustive-deps
  // Esc turns the mic off; in a loop that also means "stop going round", even in the breath between rounds
  useEffect(() => {
    if (!looping) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') stopAll(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [looping]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!autoStart) return;
    box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    startRef.current();
  }, [autoStart]);

  /** The strums of the bars in `seq`, as times: bar k starts at `firstBar + k * barDur`. */
  const strumTimes = (seq: number[], firstBar: number, beatDur: number) => {
    const barDur = beatDur * song.beatsPerBar;
    return seq.flatMap((bi, k) => barStrums(song, bi).strums.map(st => ({ at: firstBar + k * barDur + st.beat * beatDur, chord: chordById(st.chord), dir: st.dir === 'U' ? 'up' as const : 'down' as const })));
  };

  // "Hear how it should sound": count-in, then the first few bars played properly, with the click.
  const demo = async () => {
    if (phase === 'demo') { stopDemo.current(); return; }
    const ctx = await engine.ensureContext();
    const beatDur = 60 / bpm, bpb = song.beatsPerBar, barDur = beatDur * bpb;
    const seq = sequence.slice(0, 8);
    const t0 = ctx.currentTime + 0.4;
    const clicks = scheduleClicks(ctx, t0, (song.countInBars + seq.length) * bpb, beatDur, bpb, settings.headphones ? 0.5 : 0.35);
    const stopStrums = await scheduleStrums(strumTimes(seq, t0 + song.countInBars * barDur, beatDur));
    setPhase('demo');
    const timer = setInterval(() => {
      const b = Math.floor((ctx.currentTime - t0) / beatDur);
      if (b < 0) return setPos({ bar: -1, beat: -1 });
      if (b >= (song.countInBars + seq.length) * bpb + 2) { stopDemo.current(); return; }
      setPos({ bar: Math.floor(b / bpb) - song.countInBars, beat: b % bpb });
    }, 25);
    stopDemo.current = () => { clicks.cancel(); stopStrums(); clearInterval(timer); setPos(null); setPhase('idle'); stopDemo.current = () => {}; };
  };

  const start = async () => {
    if (busy.current) halt();
    const id = ++runId.current;
    busy.current = true;
    setLoop(repeat);
    setErr(null); setLive({}); setLastLive(null);
    stopDemo.current();
    onStart?.();
    setPhase('starting'); // answered at once: the mic can take a moment to start
    try { await startMic(); } catch (e) { if (id === runId.current) { stopAll(); setErr(micErrorText(e)); } return; }
    if (id !== runId.current) { if (!busy.current) stopMic(); return; } // stopped while the mic was starting
    const ctx = engine.ctx!;
    const sr = engine.sampleRate;
    const s = { ...song, bpm };
    const beatDur = 60 / bpm;
    const bpb = song.beatsPerBar;
    const barDur = beatDur * bpb;
    const totalBeats = (song.countInBars + sequence.length) * bpb;
    const t0 = ctx.currentTime + 0.6;
    const clicks = scheduleClicks(ctx, t0, totalBeats, beatDur, bpb, settings.headphones ? 0.5 : 0.35);
    const end = t0 + totalBeats * beatDur;
    // faint guide guitar (headphones only: through speakers the mic would hear it as your playing)
    if (settings.guideGuitar && settings.headphones) scheduleStrums(strumTimes(sequence, t0 + song.countInBars * barDur, beatDur), 0.14).then(s => { stopGuide.current = s; });
    setPhase('running');
    let stopped = false;
    const L0 = Math.round((lat.ms / 1000) * sr);
    const recStart = Math.round(t0 * sr) - Math.round(0.3 * sr);
    const playedSong: Song = { ...s, bars: sequence.map(i => song.bars[i]) };
    const dbs = sequence.map((_, k) => Math.round((t0 + (song.countInBars + k) * barDur) * sr) + L0 - recStart);
    let scored = 0; // bars already given a live verdict
    const timer = setInterval(() => {
      const b = Math.floor((ctx.currentTime - t0) / beatDur);
      if (b < 0) return setPos({ bar: -1, beat: -1 });
      setPos({ bar: Math.floor(b / bpb) - song.countInBars, beat: b % bpb });
      // Live verdict: once a bar is over (plus the mic delay and a moment for late strums), score just that bar.
      if (scored < sequence.length) {
        const barEnd = t0 + (song.countInBars + scored + 1) * barDur + lat.ms / 1000 + 0.35;
        if (ctx.currentTime >= barEnd) {
          const k = scored++;
          try {
            // only this bar (and a second before it), so it stays quick however long the song is
            const from = Math.max(0, dbs[k] - sr);
            const sig = engine.getRange(recStart + from, Math.round(ctx.currentTime * sr) - 64);
            const r = analyseTake({ signal: sig, sampleRate: sr, song: playedSong, downbeatFrames: dbs.map(d => d - from), library: CHORDS, timing: THRESHOLDS.timing, chordSettings: THRESHOLDS.chordCheck, sensitivity: settings.sensitivity, barRange: [k + 1, k + 1] });
            const br = r.bars[0];
            if (br) { setLive(m => ({ ...m, [k]: br })); setLastLive(k); }
          } catch { /* the full check at the end still runs */ }
        }
      }
    }, 25);
    cancel.current = () => { stopped = true; clicks.cancel(); stopGuide.current(); clearInterval(timer); };
    const L = Math.round((lat.ms / 1000) * sr);
    const recFrom = Math.round(t0 * sr) - Math.round(0.3 * sr);
    const recTo = Math.round(end * sr) + L + Math.round(0.3 * sr);
    try { await engine.waitForFrame(recTo, (end - ctx.currentTime) * 1000 + 5000); }
    catch { if (!stopped) stopAll(); return; }
    if (stopped) return;
    clearInterval(timer); setPos(null); setPhase('analysing');
    const signal = engine.getRange(recFrom, recTo);
    stopMic();
    await new Promise(r => setTimeout(r, 30));
    if (id !== runId.current) return;
    // Build a song made of exactly the bars played, so scoring lines up with the take.
    const played: Song = { ...s, bars: sequence.map(i => song.bars[i]) };
    const downbeats = sequence.map((_, k) => Math.round((t0 + (song.countInBars + k) * barDur) * sr) + L - recFrom);
    const result = analyseTake({ signal, sampleRate: sr, song: played, downbeatFrames: downbeats, library: CHORDS, timing: THRESHOLDS.timing, chordSettings: THRESHOLDS.chordCheck, sensitivity: settings.sensitivity });
    // number bars as in the original song
    result.bars.forEach((b, k) => { b.bar = sequence[k] + 1; b.messages = b.messages.map(m => m.replace(/^Bar \d+/, `Bar ${sequence[k] + 1}`)); });
    result.trouble.forEach(t => { t.bar = sequence[t.bar - 1] + 1; });
    busy.current = false; cancel.current = () => {};
    const verdict = onResult({ signal, sr, downbeats, result, bpm, song: played });
    if (loopRef.current && verdict !== 'stop') {
      // next round: a short breath (this round's bar colours stay up), then the count-in again
      setPhase('starting');
      again.current = setTimeout(() => { if (loopRef.current) startRef.current(); }, 1200);
      return;
    }
    setPhase('idle');
    setLive({}); setLastLive(null);
    if (loopRef.current) { setLoop(false); onLoopEnd?.(); }
  };
  startRef.current = start;

  const running = phase === 'running' || phase === 'demo';
  const demoing = phase === 'demo';
  const stoppable = phase === 'running' || looping; // a loop can be stopped at any moment, also between rounds
  const k = pos && pos.bar >= 0 ? Math.min(pos.bar, sequence.length - 1) : 0;
  const counting = running && (!pos || pos.bar < 0);
  const curBar = sequence[k];
  const curChords = song.bars[curBar].split(/\s+/);
  const curChord = curChords.length > 1 && pos && pos.beat >= song.beatsPerBar / 2 ? curChords[1] : curChords[0];
  const nextBar = sequence[k + 1];
  const next = nextBar !== undefined ? song.bars[nextBar].split(/\s+/)[0] : null;
  const nextPreview = sequence.length > 1 ? (next ?? song.bars[sequence[1]].split(/\s+/)[0]) : null;
  const strums = barStrums(song, curBar).strums;

  return (
    <div ref={box} className={`take-runner ${compact ? 'compact' : ''} ${big ? 'stage-mode' : ''} ${big && bigSummary && phase === 'idle' ? 'has-result' : ''}`}>
      {/* Big screen: the last result, your best and your progress at the top; the buttons stay put at the bottom */}
      {big && bigSummary && phase === 'idle' && bigSummary}
      {loopNote && <div className="loop-note" aria-live="polite">{loopNote}</div>}
      <ol className="bar-strip" aria-label="Bars">
        {sequence.slice(0, 16).map((bi, i) => (
          <li key={i} className={`${running && !counting && i === k ? 'now' : ''} ${live[i] ? `s-${barLook(live[i])}` : ''}`} title={live[i] ? barVerdict(live[i]).word : undefined}><span className="bar-no">{bi + 1}</span>{chordText(song.bars[bi])}
            {/* secondary action: the current bar ticks with the beat */}
            {running && !counting && i === k && pos && <i key={`${pos.bar}-${pos.beat}`} className="beat-tick" aria-hidden />}
          </li>
        ))}
      </ol>
      {(
        <div className="stage">
          <div className="stage-main">
            <p className="stage-label">{demoing ? (counting ? 'Example: count-in' : 'Example: listen') : counting ? 'Get ready' : running ? 'Now' : 'First chord'}</p>
            <ChordDiagram chord={chordById(curChord)} view={settings.diagramView} width={big ? 400 : compact ? 190 : 230} />
          </div>
          <div className="stage-side">
            <div className={`beats ${counting ? 'countin' : ''}`}>
              {Array.from({ length: song.beatsPerBar }, (_, i) => {
                const hasStrum = strums.some(s => Math.floor(s.beat) === i);
                // anticipation: during the count-in the beats light up one by one and stay lit, building towards the start
                const built = counting && pos !== null && pos.beat >= 0 && i <= pos.beat;
                return <span key={i} className={`beat ${pos && pos.beat === i ? 'on' : ''} ${built ? 'built' : ''} ${hasStrum && !counting ? 'strum' : ''}`}>{i + 1}</span>;
              })}
            </div>
            {song.pattern && <p className="pattern-line" aria-label="Strumming pattern">{song.pattern.split('').map((c, i) => <span key={i} className={c === '-' ? 'ghost' : ''}>{c === 'D' ? '↓' : c === 'U' ? '↑' : '·'}</span>)}</p>}
            <p className="small muted">{counting ? `Count-in: ${song.countInBars} bar of clicks, then start.` : running ? 'Keep going, even if a chord is not ready.' : <>{sequence.length} bars at {bpm} <abbr className="term" title="beats per minute: how fast the music goes">bpm</abbr></>}</p>
            <div className={`heard ${flash ? 'f' + (flash % 2) : ''}`} aria-hidden>{running && !demoing ? 'heard' : ''}</div>
            {/* the verdict for the bar you just played; fixed height so nothing jumps */}
            <div className="live-verdict" aria-live="polite">
              {running && lastLive !== null && live[lastLive] && (() => {
                const v = barVerdict(live[lastLive]);
                return <><span className={`lv-word s-${barLook(live[lastLive])}`}>Bar {sequence[lastLive] + 1}: {v.word}</span><span className="lv-detail small">{v.detail}</span></>;
              })()}
            </div>
            {/* the "Next" chord is shown from the start (as "Then"), so its space is never an empty gap and the buttons below never move */}
            {nextPreview && <div className="next"><p className="stage-label">{next && running && !counting && !demoing ? 'Next' : 'Then'}</p><ChordDiagram chord={chordById(next ?? nextPreview)} view={settings.diagramView} width={big ? 220 : 130} /></div>}
          </div>
        </div>
      )}
      <div className="row wrap take-buttons">
        {/* one button that never changes size: Start → Starting… → Stop (mic off) → Checking… */}
        <button data-pedal="go" data-pedal-prio="2" className={`btn big take-go ${stoppable ? 'stop' : 'primary'}`}
          onClick={stoppable ? stopAll : start} disabled={!stoppable && (phase === 'analysing' || phase === 'starting')} aria-busy={phase === 'analysing' || phase === 'starting'}>
          <Labels cur={stoppable ? 'run' : phase === 'starting' ? 'start' : phase === 'analysing' ? 'check' : 'idle'}
            items={{ idle: startLabel, start: <><Spinner /> Starting…</>, run: repeat ? 'Stop loop' : 'Stop (mic off)', check: <><Spinner /> Checking…</> }} />
        </button>
        <button className="btn" onClick={toggleBig} title="Fill the screen so you can read it from further away">{big ? '⤡ Normal size' : '⛶ Big screen'}</button>
        {/* hidden, not removed, during a take: its space stays, so the other buttons don't move */}
        <button className="btn big fixed-w-demo" style={stoppable ? { visibility: 'hidden' } : undefined} onClick={demo} disabled={phase === 'analysing' || phase === 'starting'}><Swap on={demoing} a="■ Stop example" b="▶ Hear how it should sound" /></button>
        <span className="small muted mic-line"><MicIcon on={phase === 'running'} /> {looping ? 'Microphone on until you stop the loop.' : phase === 'running' ? 'Microphone on for this take.' : 'Mic switches on for the take only.'}</span>
      </div>
      {!stoppable && (
        <label className={`small guide-toggle ${settings.headphones ? '' : 'muted'}`}>
          <input type="checkbox" checked={!!settings.guideGuitar && settings.headphones} disabled={!settings.headphones} onChange={e => store.setSettings({ guideGuitar: e.target.checked })} />
          {' '}Faint guide guitar while I play{settings.headphones ? ' (so you can join in at the same pace)' : ': needs headphones, or the microphone would hear it as your playing. Switch to headphones in Settings.'}
        </label>
      )}
      {err && <p className="error" role="alert">{err}</p>}
    </div>
  );
}

// Shared hooks and small UI pieces.
import { useEffect, useRef, useState, useSyncExternalStore, ReactNode } from 'react';
import { engine } from './audio/engine';
import { store } from './storage/store';

export const useStore = () => useSyncExternalStore(store.subscribe, store.get);

let engineVersion = 0;
const engineSubs = new Set<() => void>();
export const bumpEngine = () => { engineVersion++; engineSubs.forEach(s => s()); };
export const useEngineState = () => {
  useSyncExternalStore(fn => { engineSubs.add(fn); return () => { engineSubs.delete(fn); }; }, () => engineVersion);
  return { running: engine.running, starting: micStarting, sampleRate: engine.sampleRate, processing: engine.processing, label: engine.deviceLabel };
};

// Doherty threshold: the microphone can take a second to start, so say so straight away
// (the top bar shows "Starting microphone…" the moment any Start button is pressed).
let micStarting = false;
export async function startMic(deviceId?: string) {
  if (!engine.running) { micStarting = true; bumpEngine(); }
  try { await engine.start(deviceId ?? store.get().settings.deviceId); }
  finally { micStarting = false; bumpEngine(); }
}

export function stopMic() {
  if (!engine.running) return;
  engine.stop();
  bumpEngine();
}

/** Switches the mic off after `ms` without any activity (call `poke()` on activity). */
export function useAutoOff(ms: number, onOff?: () => void) {
  const { running } = useEngineState();
  const last = useRef(Date.now());
  const cb = useRef(onOff);
  cb.current = onOff;
  useEffect(() => {
    if (!running) return;
    last.current = Date.now();
    const id = setInterval(() => {
      if (Date.now() - last.current > ms) { stopMic(); cb.current?.(); }
    }, 1000);
    return () => clearInterval(id);
  }, [running, ms]);
  return () => { last.current = Date.now(); };
}

export function useLevel(active = true) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = () => { setLevel(engine.level); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return level;
}

export function LevelMeter({ compact = false }: { compact?: boolean }) {
  const level = useLevel();
  const db = 20 * Math.log10(level + 1e-9);
  const pct = Math.max(0, Math.min(100, ((db + 70) / 70) * 100));
  return (
    <div className={`meter ${compact ? 'compact' : ''}`} role="meter" aria-valuemin={-70} aria-valuemax={0} aria-valuenow={Math.round(db)} aria-label="Microphone level">
      <div className="meter-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Shows a "Start listening" prompt until the mic is running. */
export function MicGate({ children, why, note }: { children: ReactNode; why: string; note?: ReactNode }) {
  const { running } = useEngineState();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (running) return <>{children}</>;
  return (
    <div className="card mic-gate">
      <h2><MicIcon /> Microphone is off</h2>
      <p>{why} It only listens while this exercise is running, and you can switch it off at any moment.</p>
      {note}
      <button data-pedal="go" data-pedal-prio="2" className="btn primary anticipate" aria-busy={busy} disabled={busy} onClick={async () => {
        setBusy(true); setErr(null);
        try { await startMic(); } catch (e) { setErr(micErrorText(e)); }
        setBusy(false);
      }}><Labels cur={busy ? 'busy' : 'idle'} items={{ idle: 'Start listening', busy: <><Spinner /> Starting microphone…</> }} /></button>
      {err && <p className="error" role="alert">{err}</p>}
    </div>
  );
}

export function micErrorText(e: unknown): string {
  const name = (e as { name?: string })?.name;
  if (name === 'NotAllowedError') return 'The browser blocked the microphone. Click the microphone or lock icon in the address bar, allow the microphone, then try again.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No microphone was found. Plug one in, or pick another one on the Setup page.';
  return `The microphone couldn't start (${name ?? String(e)}). Try reloading the page.`;
}

export function Card({ title, children, className = '' }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{title && <h2>{title}</h2>}{children}</section>;
}

export function MicIcon({ on = false }: { on?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden className={`mic-icon ${on ? 'on' : ''}`}>
      <rect x="9" y="3" width="6" height="11" rx="3" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      {!on && <line x1="4" y1="4" x2="20" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

/** The mic icon in the top bar, breathing gently with the input level while it listens (secondary action). */
export function LevelMicIcon() {
  const level = useLevel();
  const db = 20 * Math.log10(level + 1e-9);
  const v = Math.max(0, Math.min(1, (db + 60) / 50));
  return <span className="mic-live" style={{ ['--lvl' as string]: v.toFixed(3) }}><MicIcon on /></span>;
}

/** A small spinner for actions that take a moment (it stands still with reduced motion; the words carry the meaning). */
export function Spinner() {
  return <span className="spinner" aria-hidden />;
}

/** A clearly visible "stop listening" button for inside exercises. */
export function StopListening({ label = 'Stop listening' }: { label?: string }) {
  const { running } = useEngineState();
  if (!running) return null;
  return <button className="btn stop" onClick={stopMic} title="Shortcut: Esc"><MicIcon on /> {label} <kbd className="kbd-in-btn">Esc</kbd></button>;
}

/** A layered page header: huge faint word at the back, the title in front.
 *  `quiet` keeps the title small, for pages whose one big thing is something else (a diagram, the tuner). */
export function PageHead({ ghost, eyebrow, title, lead, quiet = false, className = '', children }: { ghost?: ReactNode; eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode; quiet?: boolean; className?: string; children?: ReactNode }) {
  return (
    <header className={`page-head layered ${quiet ? 'quiet' : ''} ${className}`}>
      {ghost != null && <span className="ghost" aria-hidden data-noread>{ghost}</span>}
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </header>
  );
}

/** A button label that swaps between two states (▶ Play ⇄ ■ Stop) with a quick blur crossfade.
 *  Both labels are stacked in the same cell, so the button keeps the width of the longer one: it never moves. */
export function Swap({ on, a, b }: { on: boolean; a: ReactNode; b: ReactNode }) {
  return (
    <span className="swap">
      <span className={on ? 'swap-in' : 'swap-out'} aria-hidden={!on}>{a}</span>
      <span className={on ? 'swap-out' : 'swap-in'} aria-hidden={on}>{b}</span>
    </span>
  );
}

/** Like Swap, for more than two states: every label is stacked in one cell, only `cur` shows,
 *  so the button keeps the width of its longest label and never moves. */
export function Labels({ cur, items }: { cur: string; items: Record<string, ReactNode> }) {
  return (
    <span className="swap">
      {Object.entries(items).map(([k, v]) => <span key={k} className={k === cur ? 'swap-in' : 'swap-out'} aria-hidden={k !== cur}>{v}</span>)}
    </span>
  );
}

/** A line-drawn lock, the same weight as the text beside it (the 🔒 emoji is heavier and coloured). */
export function LockIcon() {
  return (
    <svg className="lock-icon" viewBox="0 0 16 16" width="0.95em" height="0.95em" aria-hidden>
      <rect x="3" y="7" width="10" height="7.5" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5.3 7V5a2.7 2.7 0 0 1 5.4 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

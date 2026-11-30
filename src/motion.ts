// Small motion helpers (no libraries). Every one of them respects "reduce motion" and never
// blocks input: celebrations draw on one canvas that ignores the pointer, and a tap or key skips it.
// Timings and curves mirror the CSS motion tokens in styles.css (--ease-*, --t-*).
import { RefObject, useEffect } from 'react';

export const EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)';
export const EASE_IN_OUT = 'cubic-bezier(.65, 0, .35, 1)';
export const EASE_SPRING = 'cubic-bezier(.34, 1.56, .64, 1)';

const media = (q: string) => typeof matchMedia !== 'undefined' && matchMedia(q).matches;
export const reducedMotion = () => media('(prefers-reduced-motion: reduce)');
export const finePointer = () => media('(hover: hover) and (pointer: fine)');

/** A short pop with a little overshoot (follow-through), e.g. a tick landing. */
export function pop(el: Element | null | undefined, scale = 1.22) {
  if (!el || reducedMotion() || !(el as HTMLElement).animate) return;
  (el as HTMLElement).animate([{ transform: 'scale(1)' }, { transform: `scale(${scale})` }, { transform: 'scale(1)' }], { duration: 320, easing: EASE_SPRING });
}

/** A tick that travels from where you passed to the progress it counts towards, along an arc
 *  (x and y move with different curves), then the target pops. */
export function flyTick(from: Element | null | undefined, to: Element | null | undefined) {
  if (!from || !to) return;
  if (reducedMotion() || !(to as HTMLElement).animate) { return; }
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const x0 = a.left + Math.min(28, a.width / 2), y0 = a.top + a.height / 2;
  const dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
  const outer = document.createElement('span');
  const inner = document.createElement('span');
  outer.className = 'fly-tick'; outer.setAttribute('aria-hidden', 'true');
  inner.textContent = '✓';
  outer.style.left = `${x0}px`; outer.style.top = `${y0}px`;
  outer.appendChild(inner); document.body.appendChild(outer);
  const dur = 460;
  outer.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: dur, easing: 'cubic-bezier(.5, 0, .75, 1)', fill: 'forwards' });
  const fly = inner.animate([{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: `translateY(${dy}px) scale(.7)`, opacity: .9 }], { duration: dur, easing: EASE_OUT, fill: 'forwards' });
  const done = () => { outer.remove(); pop(to, 1.25); };
  fly.onfinish = done; fly.oncancel = () => outer.remove();
}

type Size = 'small' | 'big' | 'huge';
let stopCurrent: (() => void) | null = null;

/** A brief confetti burst from `anchor` (≤ 1 s, one canvas, removed after). Bigger for checkpoints
 *  and graduations. Any tap or key skips it. Reduced motion: the anchor just glows for a moment.
 *  It never makes a sound. */
export function celebrate(size: Size = 'small', anchor?: Element | null) {
  stopCurrent?.();
  if (reducedMotion()) {
    if (anchor) { anchor.classList.add('celebrate-glow'); setTimeout(() => anchor.classList.remove('celebrate-glow'), 1400); }
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti'; canvas.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  document.body.appendChild(canvas);
  const g = canvas.getContext('2d');
  if (!g) { canvas.remove(); return; }
  g.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement);
  const col = (v: string, fb: string) => css.getPropertyValue(v).trim() || fb;
  const colours = [col('--ok', '#2a9d5c'), col('--gold', '#d9a520'), col('--fg', '#222'), col('--ok', '#2a9d5c'), col('--gold', '#d9a520')];
  const r = anchor?.getBoundingClientRect();
  const ox = r && r.width ? r.left + r.width / 2 : W / 2;
  const oy = r && r.height ? Math.min(H * 0.8, Math.max(40, r.top + 12)) : H * 0.35;
  const n = size === 'huge' ? 150 : size === 'big' ? 100 : 55;
  const spread = size === 'small' ? 0.9 : 1.25;
  const parts = Array.from({ length: n }, () => {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * spread;
    const v = (size === 'small' ? 5 : 7) + Math.random() * 6;
    return { x: ox + (Math.random() - 0.5) * (r?.width ?? 80) * 0.6, y: oy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, c: colours[Math.floor(Math.random() * colours.length)] };
  });
  const life = size === 'small' ? 850 : 1000;
  const t0 = performance.now();
  let raf = 0, last = t0;
  const end = () => {
    cancelAnimationFrame(raf); canvas.remove();
    removeEventListener('pointerdown', end, true); removeEventListener('keydown', end, true);
    if (stopCurrent === end) stopCurrent = null;
  };
  stopCurrent = end;
  // skippable: any tap or key clears it (and still does whatever it was meant to do)
  addEventListener('pointerdown', end, true); addEventListener('keydown', end, true);
  const frame = (now: number) => {
    const t = now - t0;
    if (t >= life || document.hidden) { end(); return; }
    const k = Math.min(3, (now - last) / 16.7); last = now;
    g.clearRect(0, 0, W, H);
    g.globalAlpha = t > life * 0.65 ? Math.max(0, 1 - (t - life * 0.65) / (life * 0.35)) : 1;
    for (const p of parts) {
      p.vy += 0.32 * k; p.vx *= Math.pow(0.985, k); p.vy *= Math.pow(0.99, k); // gravity and air: every piece flies on an arc
      p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

/** How big a lesson's celebration is: graduations > checkpoints > lessons. */
export const celebrationSize = (lessonId: string): Size => /graduation/i.test(lessonId) ? 'huge' : /checkpoint/i.test(lessonId) ? 'big' : 'small';

/** Solid drawing: the element (or `selector` inside it) tilts a few degrees towards the cursor.
 *  Fine pointers only, never with reduced motion; it settles back smoothly when the cursor leaves. */
export function useTilt(ref: RefObject<HTMLElement>, selector?: string, max = 6) {
  useEffect(() => {
    const root = ref.current;
    const el = (selector ? root?.querySelector<HTMLElement>(selector) : root) ?? null;
    if (!el || !finePointer() || reducedMotion()) return;
    el.classList.add('tiltable');
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
        const py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
        el.classList.add('tilting');
        el.style.setProperty('--tilt-y', `${(px * max).toFixed(2)}deg`);
        el.style.setProperty('--tilt-x', `${(-py * max).toFixed(2)}deg`);
      });
    };
    const leave = () => { cancelAnimationFrame(raf); el.classList.remove('tilting'); el.style.setProperty('--tilt-x', '0deg'); el.style.setProperty('--tilt-y', '0deg'); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); el.classList.remove('tiltable', 'tilting'); };
  }, [ref, selector, max]);
}

/** Anticipation: the pressed control dips for a moment before the action happens (pedal and
 *  keyboard presses included, which never get :active). Plain clicks on links only; the action
 *  still happens well inside 400 ms. */
export function dipThen(e: { currentTarget: Element; preventDefault(): void; button?: number; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean }, go: () => void) {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab etc.: leave it to the browser
  e.preventDefault();
  if (reducedMotion()) { go(); return; }
  const el = e.currentTarget as HTMLElement;
  el.classList.remove('dip'); void el.offsetWidth; el.classList.add('dip');
  setTimeout(() => { el.classList.remove('dip'); go(); }, 110);
}

type VTDoc = Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> } };

/** Origin awareness: open a chord page so its big diagram grows out of the tile you tapped
 *  (View Transitions API where available; otherwise it simply navigates). */
export function openFromTile(e: React.MouseEvent<HTMLAnchorElement>, waitFor: string) {
  const doc = document as VTDoc;
  if (!doc.startViewTransition || reducedMotion() || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const tile = e.currentTarget;
  const href = tile.getAttribute('href');
  if (!href) return;
  e.preventDefault();
  tile.style.setProperty('view-transition-name', 'chord-hero');
  let target: HTMLElement | null = null;
  const t = doc.startViewTransition(() => new Promise<void>(resolve => {
    tile.style.removeProperty('view-transition-name');
    location.hash = href;
    const t0 = performance.now();
    // rendering is paused during the swap, so poll with timers rather than animation frames
    const poll = () => {
      target = document.querySelector<HTMLElement>(waitFor);
      if (target) { target.style.setProperty('view-transition-name', 'chord-hero'); setTimeout(resolve, 16); }
      else if (performance.now() - t0 > 600) resolve();
      else setTimeout(poll, 16);
    };
    setTimeout(poll, 0);
  }));
  t.finished.finally(() => target?.style.removeProperty('view-transition-name'));
}

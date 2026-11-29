// Geometry helpers for drawing hands with real proportions.
// A finger (or thumb, or arm) is described by a "skeleton": joint positions with a width at each joint.
// limbPath() turns that into one smooth outline (a tapered tube with a rounded tip), so fingers have
// natural knuckles and tips instead of being stuck-together rectangles.

export interface Pt { x: number; y: number }
export interface Node extends Pt { w: number }

const f1 = (n: number) => Math.round(n * 10) / 10;

/** Catmull-Rom resampling of the skeleton so the outline bends smoothly at the joints. */
export function smooth(nodes: Node[], per = 8): Node[] {
  if (nodes.length < 3) {
    const out: Node[] = [];
    const [a, b] = nodes;
    for (let i = 0; i <= per; i++) { const t = i / per; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t }); }
    return out;
  }
  const out: Node[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const p0 = nodes[Math.max(0, i - 1)], p1 = nodes[i], p2 = nodes[i + 1], p3 = nodes[Math.min(nodes.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y), w: p1.w + (p2.w - p1.w) * t });
    }
  }
  out.push(nodes[nodes.length - 1]);
  return out;
}

const norm = (x: number, y: number) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };

/** Outline of a tapered tube along the skeleton. The end is rounded (a fingertip); the start is round or flat. */
export function limbPath(nodes: Node[], { startCap = 'flat' as 'flat' | 'round', endCap = 'round' as 'flat' | 'round' } = {}): string {
  const s = smooth(nodes);
  const L: Pt[] = [], R: Pt[] = [];
  s.forEach((p, i) => {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)];
    const d = norm(b.x - a.x, b.y - a.y);
    L.push({ x: p.x - d.y * p.w / 2, y: p.y + d.x * p.w / 2 });
    R.push({ x: p.x + d.y * p.w / 2, y: p.y - d.x * p.w / 2 });
  });
  const last = s[s.length - 1], first = s[0];
  let d = `M${f1(L[0].x)} ${f1(L[0].y)}`;
  for (let i = 1; i < L.length; i++) d += ` L${f1(L[i].x)} ${f1(L[i].y)}`;
  const re = R[R.length - 1];
  d += endCap === 'round' ? ` A${f1(last.w / 2)} ${f1(last.w / 2)} 0 0 0 ${f1(re.x)} ${f1(re.y)}` : ` L${f1(re.x)} ${f1(re.y)}`;
  for (let i = R.length - 2; i >= 0; i--) d += ` L${f1(R[i].x)} ${f1(R[i].y)}`;
  d += startCap === 'round' ? ` A${f1(first.w / 2)} ${f1(first.w / 2)} 0 0 0 ${f1(L[0].x)} ${f1(L[0].y)}` : '';
  return d + ' Z';
}

/** Direction (unit vector) of the skeleton at its end. */
export function endDir(nodes: Node[]) {
  const a = nodes[nodes.length - 2], b = nodes[nodes.length - 1];
  return norm(b.x - a.x, b.y - a.y);
}

/**
 * Fingernail on the last segment of a skeleton.
 * side 0 = seen from the back of the finger (nail in the middle); +1 / -1 = seen from the side
 * (nail along the left/right edge of the drawing, as a thin plate). extra = how far the nail grows past the tip.
 */
export function nailPath(nodes: Node[], side: 0 | 1 | -1 = 0, extra = 0): string {
  const tip = nodes[nodes.length - 1], prev = nodes[nodes.length - 2];
  const d = endDir(nodes);
  const n = { x: -d.y, y: d.x }; // left normal
  const segLen = Math.hypot(tip.x - prev.x, tip.y - prev.y);
  const w = tip.w;
  const at = (along: number, across: number) => ({ x: tip.x + d.x * along + n.x * across, y: tip.y + d.y * along + n.y * across });
  if (side === 0) {
    const hw = w * 0.33, base = -Math.min(segLen * 0.62, w * 0.95), top = w * 0.32 + extra;
    const p1 = at(base, hw), p2 = at(top - hw * 0.9, hw), p3 = at(top - hw * 0.9, -hw), p4 = at(base, -hw), c = at(base - w * 0.08, 0);
    const pt = at(top, 0);
    return `M${f1(p1.x)} ${f1(p1.y)} L${f1(p2.x)} ${f1(p2.y)} Q${f1(pt.x + n.x * hw)} ${f1(pt.y + n.y * hw)} ${f1(pt.x)} ${f1(pt.y)} Q${f1(pt.x - n.x * hw)} ${f1(pt.y - n.y * hw)} ${f1(p3.x)} ${f1(p3.y)} L${f1(p4.x)} ${f1(p4.y)} Q${f1(c.x)} ${f1(c.y)} ${f1(p1.x)} ${f1(p1.y)} Z`;
  }
  // side view: a thin curved plate on the back edge of the finger
  const s = side;
  const e = w / 2;
  const base = -Math.min(segLen * 0.6, w * 1.1);
  const a1 = at(base, s * (e - 0.5)), a2 = at(w * 0.15 + extra, s * (e * 0.62)), a3 = at(w * 0.12 + extra, s * (e * 0.3)), a4 = at(base * 0.92, s * (e * 0.62));
  const bulge = at(base * 0.4, s * (e + 1.2));
  return `M${f1(a1.x)} ${f1(a1.y)} Q${f1(bulge.x)} ${f1(bulge.y)} ${f1(a2.x)} ${f1(a2.y)} L${f1(a3.x)} ${f1(a3.y)} Q${f1(at(base * 0.4, s * e * 0.5).x)} ${f1(at(base * 0.4, s * e * 0.5).y)} ${f1(a4.x)} ${f1(a4.y)} Z`;
}

/** Short skin creases across the finger at skeleton node i (knuckle wrinkles). */
export function creasePath(nodes: Node[], i: number, count = 2, bow = 1): string {
  const p = nodes[i];
  const a = nodes[Math.max(0, i - 1)], b = nodes[Math.min(nodes.length - 1, i + 1)];
  const d = norm(b.x - a.x, b.y - a.y);
  const n = { x: -d.y, y: d.x };
  let out = '';
  for (let k = 0; k < count; k++) {
    const off = (k - (count - 1) / 2) * p.w * 0.16;
    const hw = p.w * (0.26 - Math.abs(k - (count - 1) / 2) * 0.05);
    const c = { x: p.x + d.x * off, y: p.y + d.y * off };
    const s = { x: c.x + n.x * hw, y: c.y + n.y * hw }, e = { x: c.x - n.x * hw, y: c.y - n.y * hw };
    const m = { x: c.x + d.x * p.w * 0.12 * bow, y: c.y + d.y * p.w * 0.12 * bow };
    out += `M${f1(s.x)} ${f1(s.y)} Q${f1(m.x)} ${f1(m.y)} ${f1(e.x)} ${f1(e.y)} `;
  }
  return out.trim();
}

/** Skeleton from a base point, a list of [angle, length] segments (angle 0 = up, 90 = right) and widths. */
export function chain(x: number, y: number, segs: [number, number][], widths: number[]): Node[] {
  const out: Node[] = [{ x, y, w: widths[0] }];
  segs.forEach(([a, len], i) => {
    const r = (a * Math.PI) / 180;
    const p = out[out.length - 1];
    out.push({ x: p.x + Math.sin(r) * len, y: p.y - Math.cos(r) * len, w: widths[i + 1] ?? widths[widths.length - 1] });
  });
  return out;
}

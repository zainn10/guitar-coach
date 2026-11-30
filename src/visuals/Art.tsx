// Shared drawing helper: a numbered/lettered badge (finger numbers 1-4, T, p-i-m-a-e).
// (The old hand-drawing helpers lived here; the realistic hands are now in ./art/.)
export function Badge({ x, y, color, label, r = 11 }: { x: number; y: number; color: string; label: string; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={color} stroke="var(--bg)" strokeWidth={2} />
      <text x={x} y={y + r * 0.38} textAnchor="middle" fontSize={r * 1.1} fontWeight={800} fill="#fff">{label}</text>
    </g>
  );
}

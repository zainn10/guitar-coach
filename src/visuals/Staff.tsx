// ::staff notation (full renderer being built; this version shows the notes as text)
import { parseStaff } from './staffParse';
export function StaffView({ text, time = '4/4', title }: { text: string; time?: string; keySig?: string; bpm?: number; title?: string }) {
  const r = parseStaff(text, time);
  return <figure className="staff"><figcaption>{title}</figcaption><pre>{r.voices.map((v, i) => `${i ? 'v2' : 'v1'}: ${v.bars.map(b => b.notes.map(n => n.rest ? 'rest' : `${n.letter}${n.acc}${n.octave}`).join(' ')).join(' | ')}`).join('\n')}</pre></figure>;
}

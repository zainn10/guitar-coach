// ::compas flamenco rhythm clock (full version being built)
export function Compas({ beats = 12, accents = [] as number[], title }: { beats?: number; accents?: number[]; start?: number; bpm?: number; title?: string }) {
  return <figure className="compas"><figcaption>{title}</figcaption><p>{Array.from({ length: beats }, (_, i) => accents.includes(i + 1) ? `[${i + 1}]` : `${i + 1}`).join(' ')}</p></figure>;
}

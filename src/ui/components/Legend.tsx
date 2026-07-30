import { ALL_KINDS, KIND_COLOR, KIND_SHAPE, hexToCss } from '../../core/encoding'

// The visual-language legend: each kind's color and shape name. Color is never
// the only signal (the shape name accompanies it).
export function Legend() {
  return (
    <ul className="flex flex-col gap-1.5">
      {ALL_KINDS.map((kind) => (
        <li key={kind} className="flex items-center gap-2 text-xs">
          <span
            className="inline-block h-3 w-3 rounded-sm"
            style={{ background: hexToCss(KIND_COLOR[kind]) }}
            aria-hidden
          />
          <span className="capitalize text-studio-ink">{kind}</span>
          <span className="text-studio-muted">· {KIND_SHAPE[kind]}</span>
        </li>
      ))}
    </ul>
  )
}

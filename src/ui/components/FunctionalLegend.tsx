import type { ReactElement } from 'react'
import type { FuncLevel } from '../../core/functional/types'
import {
  COVERAGE_COLOR,
  FUNC_GLYPH,
  FUNC_LEVEL_COLOR,
} from '../../core/functional/encoding'
import { hexToCss } from '../../core/encoding'

// Small 2D icons echoing the 3D glyph shapes, so level reads by shape.
function LevelIcon({ level, color }: { level: FuncLevel; color: string }): ReactElement {
  switch (level) {
    case 'persona':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <circle cx="7" cy="4" r="2.5" fill={color} />
          <rect x="3.5" y="7" width="7" height="5" rx="2" fill={color} />
        </svg>
      )
    case 'outcome':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <rect x="3.5" y="3.5" width="7" height="7" fill={color} transform="rotate(45 7 7)" />
        </svg>
      )
    case 'scenario':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <rect x="2" y="4" width="10" height="6" rx="1" fill={color} />
        </svg>
      )
    case 'step':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1" fill={color} />
        </svg>
      )
    case 'action':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <circle cx="7" cy="7" r="3" fill={color} />
        </svg>
      )
  }
}

const LEVELS: FuncLevel[] = ['persona', 'outcome', 'scenario', 'step', 'action']
const STATUSES: { key: keyof typeof COVERAGE_COLOR; label: string }[] = [
  { key: 'covered', label: 'covered' },
  { key: 'partial', label: 'partial' },
  { key: 'uncovered', label: 'uncovered' },
]

export function FunctionalLegend() {
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1.5">
        {LEVELS.map((level) => (
          <li key={level} className="flex items-center gap-2 text-xs">
            <LevelIcon level={level} color={hexToCss(FUNC_LEVEL_COLOR[level])} />
            <span className="capitalize text-studio-ink">{level}</span>
            <span className="text-studio-muted">· {FUNC_GLYPH[level]}</span>
          </li>
        ))}
      </ul>
      <div>
        <div className="mb-1 text-[10px] tracking-wide text-studio-muted uppercase">Coverage</div>
        <ul className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5 text-xs">
              <span
                className="inline-block h-3 w-3 rounded-sm"
                style={{ background: hexToCss(COVERAGE_COLOR[s.key]) }}
                aria-hidden
              />
              <span className="text-studio-muted">{s.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

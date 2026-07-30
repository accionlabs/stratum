import { useStore } from '../../state/store'
import { selectReport, selectResolved } from '../../state/selectors'
import { verdictFor } from '../../core/conformance'
import { layerOf } from '../../core/conformance'
import { KIND_COLOR, TIER_NAME, hexToCss } from '../../core/encoding'
import type { Layer } from '../../core/types'

const ROW_H = 62
const COL_W = 150
const TOP = 28
const LEFT = 110
const NODE_R = 7

// A flat SVG elevation of the same model: domains as columns, layers as rows.
// It draws the same services and the same call verdicts, brushed and linked with
// the 3D scene (a complete substitute for anything read in 3D).
export function Elevation2D() {
  const resolved = useStore(selectResolved)
  const report = useStore(selectReport)
  const selected = useStore((s) => s.selectedConnection)
  const onSelect = useStore((s) => s.selectConnection)
  if (!resolved || !report) return null

  const domains = [...new Set(resolved.services.map((s) => s.context))].sort()
  const rowY = (layer: Layer) => TOP + (3 - layer) * ROW_H

  // Position each service within its (domain, layer) cell.
  const pos: Record<string, { x: number; y: number }> = {}
  const cellCount: Record<string, number> = {}
  for (const s of resolved.services) {
    const key = `${s.context}|${layerOf(s.kind)}`
    cellCount[key] = (cellCount[key] ?? 0) + 1
  }
  const cellIndex: Record<string, number> = {}
  for (const s of resolved.services) {
    const layer = layerOf(s.kind)
    const key = `${s.context}|${layer}`
    const idx = cellIndex[key] ?? 0
    cellIndex[key] = idx + 1
    const n = cellCount[key]
    const colX = LEFT + domains.indexOf(s.context) * COL_W
    const spread = Math.min(COL_W - 30, n * 26)
    const x = colX + (COL_W - spread) / 2 + (n > 1 ? (idx / (n - 1)) * spread : spread / 2)
    pos[s.name] = { x, y: rowY(layer) }
  }

  const width = LEFT + domains.length * COL_W + 20
  const height = TOP + 4 * ROW_H + 20

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="2D elevation of the architecture model"
    >
      {/* tier rows */}
      {([3, 2, 1, 0] as Layer[]).map((L) => (
        <g key={L}>
          <line
            x1={0}
            x2={width}
            y1={rowY(L) + 22}
            y2={rowY(L) + 22}
            stroke="#232a35"
          />
          <text x={6} y={rowY(L) + 4} fontSize={9} fill="#8a94a6">
            {TIER_NAME[L]}
          </text>
        </g>
      ))}

      {/* domain column labels */}
      {domains.map((d, i) => (
        <text
          key={d}
          x={LEFT + i * COL_W + COL_W / 2}
          y={height - 6}
          fontSize={10}
          fill="#8a94a6"
          textAnchor="middle"
        >
          {d}
        </text>
      ))}

      {/* sync edges with verdict color */}
      {resolved.sync.map((c, i) => {
        const a = pos[c.from]
        const b = pos[c.to]
        if (!a || !b) return null
        const v = verdictFor(c, resolved.byName)
        const isSelected = selected === i
        const color = isSelected ? '#ffe08a' : v.ok ? '#5ad1c4' : '#ff5468'
        return (
          <line
            key={i}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={color}
            strokeWidth={v.ok ? 1.2 : 2.2}
            opacity={0.85}
            className="cursor-pointer"
            onClick={() => onSelect(isSelected ? null : i)}
          />
        )
      })}

      {/* service nodes */}
      {resolved.services.map((s) => {
        const p = pos[s.name]
        return (
          <g key={s.name}>
            <circle cx={p.x} cy={p.y} r={NODE_R} fill={hexToCss(KIND_COLOR[s.kind])} />
            <text x={p.x} y={p.y - NODE_R - 2} fontSize={8} fill="#c7cfdb" textAnchor="middle">
              {s.name}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

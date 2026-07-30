import type { ConformanceReport, LayoutResult, ResolvedModel } from '../core/types'
import { verdictFor } from '../core/conformance'
import { Tube } from './Connector'

const LEGAL = 0x5ad1c4
const VIOLATION = 0xff5468
const SELECTED = 0xffe08a

interface Props {
  resolved: ResolvedModel
  layout: LayoutResult
  report: ConformanceReport
  selected: number | null
  onSelect: (index: number | null) => void
}

// One tube + arrowhead per active sync call. Teal when the call is legal, red
// and thicker when it violates a rule. The selected connection (brushed from
// the conformance panel) is highlighted.
export function SyncConnectors({ resolved, layout, report, selected, onSelect }: Props) {
  void report // findings are derived per-connection below via verdictFor
  return (
    <>
      {resolved.sync.map((c, i) => {
        const from = layout.positions[c.from]
        const to = layout.positions[c.to]
        if (!from || !to) return null
        const verdict = verdictFor(c, resolved.byName)
        const isSelected = selected === i
        const color = isSelected ? SELECTED : verdict.ok ? LEGAL : VIOLATION
        const radius = verdict.ok ? 0.22 : 0.36
        return (
          <Tube
            key={`${c.from}->${c.to}-${i}`}
            from={from}
            to={to}
            color={color}
            radius={isSelected ? radius + 0.12 : radius}
            arrow
            onClick={() => onSelect(isSelected ? null : i)}
          />
        )
      })}
    </>
  )
}

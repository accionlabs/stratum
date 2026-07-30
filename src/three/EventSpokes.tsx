import type { LayoutResult, ResolvedModel } from '../core/types'
import { Tube } from './Connector'

const SPOKE = 0x2f7f78

interface Props {
  resolved: ResolvedModel
  layout: LayoutResult
}

// The event backbone: exactly one thin spoke from each participating service to
// the central axis, drawn at that service's height. Deliberately NOT one line
// per emitter/subscriber pair (a defect fixed here by construction).
export function EventSpokes({ resolved, layout }: Props) {
  return (
    <>
      {resolved.participants.map((name) => {
        const p = layout.positions[name]
        if (!p) return null
        return (
          <Tube
            key={name}
            from={p}
            to={{ x: 0, y: p.y, z: 0 }}
            color={SPOKE}
            radius={0.08}
            opacity={0.55}
          />
        )
      })}
    </>
  )
}

import type { FunctionalLayoutResult } from '../../core/functional/layout'
import { Tube } from '../Connector'

// Parent -> child connectors across the five levels. These hierarchical links
// are the only entity-to-entity relationships in the functional ontology, so
// they are the visual backbone: colored by persona (each district's tree reads
// as one structure), thick enough to see, and arrowed to show the top-down
// decomposition from persona down to action.
export function TreeEdges({ layout }: { layout: FunctionalLayoutResult }) {
  return (
    <>
      {layout.edges.map((e) => {
        const a = layout.positions[e.from]
        const b = layout.positions[e.to]
        if (!a || !b) return null
        // persona = the first path segment of either endpoint key
        const persona = e.from.split('/')[0]
        const color = layout.personaColor[persona] ?? 0x5ad1c4
        return (
          <Tube
            key={`${e.from}->${e.to}`}
            from={a}
            to={b}
            color={color}
            radius={0.16}
            arrow
          />
        )
      })}
    </>
  )
}

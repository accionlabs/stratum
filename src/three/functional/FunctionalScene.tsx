import { useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
import { useStore } from '../../state/store'
import { selectCoverage, selectFunctional } from '../../state/selectors'
import { functionalLayout } from '../../core/functional/layout'
import { COVERAGE_COLOR, FUNC_LEVEL_COLOR } from '../../core/functional/encoding'
import { FunctionalCameraRig } from './FunctionalCameraRig'
import { LevelPlanes } from './LevelPlanes'
import { PersonaVolumes } from './PersonaVolumes'
import { TreeEdges } from './TreeEdges'
import { FunctionalNode, type FuncNodeView } from './FunctionalNode'

// The functional ontology as a radial tree: personas as districts, the five
// levels as tiers, glyphs per entity type, and coverage-as-color.
export function FunctionalScene() {
  const doc = useStore(selectFunctional)
  const report = useStore(selectCoverage)
  const view = useStore((s) => s.funcView)
  const [hovered, setHovered] = useState<FuncNodeView | null>(null)

  const layout = useMemo(() => (doc ? functionalLayout(doc) : null), [doc])

  const nodes = useMemo<FuncNodeView[]>(() => {
    if (!layout) return []
    return Object.keys(layout.positions).map((k) => {
      const level = layout.levels[k]
      const status = report?.nodes[k]?.status
      const color =
        view.coverage && status ? COVERAGE_COLOR[status] : FUNC_LEVEL_COLOR[level]
      return {
        key: k,
        level,
        name: k.split('/').pop() ?? k,
        position: layout.positions[k],
        angle: layout.angles[k],
        color,
      }
    })
  }, [layout, report, view.coverage])

  if (!doc || !layout) return null

  const status = hovered ? report?.nodes[hovered.key]?.status : undefined

  return (
    <>
      <FunctionalCameraRig layout={layout} frameKey={doc.name} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[60, 120, 40]} intensity={1.1} />
      <directionalLight position={[-50, 80, -40]} intensity={0.5} />
      <gridHelper args={[layout.planeSize, 24, 0x2a3340, 0x171c25]} position={[0, -3, 0]} />

      {view.planes && <LevelPlanes layout={layout} />}
      {view.personas && <PersonaVolumes layout={layout} />}
      {view.edges && <TreeEdges layout={layout} />}

      {nodes.map((node) => (
        <FunctionalNode
          key={node.key}
          node={node}
          showShape={view.shapes}
          showLabel={view.labels}
          onHover={setHovered}
        />
      ))}

      {hovered && (
        <Html
          position={[hovered.position.x, hovered.position.y + 3, hovered.position.z]}
          center
          distanceFactor={70}
          pointerEvents="none"
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-md border border-studio-border bg-studio-panel/95 px-2 py-1 text-[11px] leading-tight shadow-lg select-none">
            <div className="font-semibold text-studio-ink">{hovered.name}</div>
            <div className="text-studio-muted">
              {hovered.level}
              {status ? ` · ${status}` : ''}
            </div>
          </div>
        </Html>
      )}
    </>
  )
}

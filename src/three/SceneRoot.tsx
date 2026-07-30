import { useState } from 'react'
import { Html } from '@react-three/drei'
import type { Service } from '../core/types'
import { useStore } from '../state/store'
import { selectLayout, selectReport, selectResolved } from '../state/selectors'
import { CameraRig } from './CameraRig'
import { LayerPlanes } from './LayerPlanes'
import { DomainVolumes } from './DomainVolumes'
import { Riser } from './Riser'
import { ServiceBuilding } from './ServiceBuilding'
import { SyncConnectors } from './SyncConnectors'
import { EventSpokes } from './EventSpokes'

// Assembles the parametric city from the memoized selectors. Nothing computes
// geometry in the render loop; the layout module does it once.
export function SceneRoot() {
  const resolved = useStore(selectResolved)
  const layout = useStore(selectLayout)
  const report = useStore(selectReport)
  const view = useStore((s) => s.view)
  const selected = useStore((s) => s.selectedConnection)
  const onSelect = useStore((s) => s.selectConnection)
  const [hovered, setHovered] = useState<Service | null>(null)

  if (!resolved || !layout || !report) return null

  const hoverPos = hovered ? layout.positions[hovered.name] : null

  return (
    <>
      <CameraRig layout={layout} frameKey={resolved.blueprint} />
      <ambientLight intensity={0.62} />
      <directionalLight position={[80, 120, 60]} intensity={1.1} />
      <directionalLight position={[-70, 90, -50]} intensity={0.6} />
      <gridHelper args={[400, 40, 0x2a3340, 0x171c25]} position={[0, -3, 0]} />

      {view.planes && <LayerPlanes layout={layout} />}
      {view.domains && <DomainVolumes resolved={resolved} layout={layout} />}
      {view.events && <Riser layout={layout} />}

      {resolved.services.map((svc) => (
        <ServiceBuilding
          key={svc.name}
          service={svc}
          position={layout.positions[svc.name]}
          angle={layout.angles[svc.name]}
          showShape={view.shapes}
          showLabel={view.labels}
          onHover={setHovered}
        />
      ))}

      <SyncConnectors
        resolved={resolved}
        layout={layout}
        report={report}
        selected={selected}
        onSelect={onSelect}
      />
      {view.events && <EventSpokes resolved={resolved} layout={layout} />}

      {hovered && hoverPos && (
        <Html
          position={[hoverPos.x, hoverPos.y + 5, hoverPos.z]}
          center
          distanceFactor={90}
          pointerEvents="none"
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-md border border-studio-border bg-studio-panel/95 px-2 py-1 text-[11px] leading-tight shadow-lg select-none">
            <div className="font-semibold text-studio-ink">{hovered.name}</div>
            <div className="text-studio-muted">
              {hovered.kind} · {hovered.context}
            </div>
          </div>
        </Html>
      )}
    </>
  )
}

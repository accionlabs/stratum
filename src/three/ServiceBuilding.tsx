import { Html } from '@react-three/drei'
import type { Service, Vec3 } from '../core/types'
import { kindRegistry } from './registry'

interface Props {
  service: Service
  position: Vec3
  angle: number
  showShape: boolean
  showLabel: boolean
  onHover: (svc: Service | null) => void
}

export function ServiceBuilding({
  service,
  position,
  angle,
  showShape,
  showLabel,
  onHover,
}: Props) {
  const def = kindRegistry[service.kind]
  const Glyph = def.Glyph
  return (
    <group
      position={[position.x, position.y, position.z]}
      rotation={[0, angle, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(service)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(null)
      }}
    >
      {showShape ? (
        <Glyph color={def.color} />
      ) : (
        <mesh>
          <boxGeometry args={[6, 4, 5]} />
          <meshStandardMaterial color={def.color} roughness={0.6} />
        </mesh>
      )}
      {showLabel && (
        <Html
          position={[0, 3.2, 0]}
          center
          distanceFactor={90}
          pointerEvents="none"
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white select-none">
            {service.name}
          </div>
        </Html>
      )}
    </group>
  )
}

import { Html } from '@react-three/drei'
import type { FunctionalLayoutResult } from '../../core/functional/layout'
import { hexToCss } from '../../core/encoding'

const PAD = 4

// A translucent volume per persona enclosing its subtree, with a persona label
// above it. Mirrors the architecture DomainVolumes ("districts").
export function PersonaVolumes({ layout }: { layout: FunctionalLayoutResult }) {
  return (
    <>
      {layout.personas.map((persona) => {
        const keys = Object.keys(layout.positions).filter(
          (k) => k === persona || k.startsWith(persona + '/'),
        )
        const pts = keys.map((k) => layout.positions[k])
        if (pts.length === 0) return null
        const xs = pts.map((p) => p.x)
        const ys = pts.map((p) => p.y)
        const zs = pts.map((p) => p.z)
        const minX = Math.min(...xs)
        const maxX = Math.max(...xs)
        const minY = Math.min(...ys)
        const maxY = Math.max(...ys)
        const minZ = Math.min(...zs)
        const maxZ = Math.max(...zs)
        const cx = (minX + maxX) / 2
        const cy = (minY + maxY) / 2
        const cz = (minZ + maxZ) / 2
        const w = maxX - minX + PAD * 2
        const h = maxY - minY + PAD * 2
        const d = maxZ - minZ + PAD * 2
        const color = layout.personaColor[persona]
        return (
          <group key={persona} position={[cx, cy, cz]}>
            <mesh>
              <boxGeometry args={[w, h, d]} />
              <meshBasicMaterial color={color} transparent opacity={0.05} depthWrite={false} />
            </mesh>
            <mesh>
              <boxGeometry args={[w, h, d]} />
              <meshBasicMaterial color={color} wireframe transparent opacity={0.25} depthWrite={false} />
            </mesh>
            <Html
              position={[0, h / 2 + 3, 0]}
              center
              distanceFactor={100}
              pointerEvents="none"
              style={{ pointerEvents: 'none' }}
            >
              <div
                className="whitespace-nowrap rounded px-1.5 py-0.5 text-[12px] font-semibold select-none"
                style={{ color: hexToCss(color) }}
              >
                {persona}
              </div>
            </Html>
          </group>
        )
      })}
    </>
  )
}

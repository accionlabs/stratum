import { Html } from '@react-three/drei'
import type { LayoutResult, ResolvedModel } from '../core/types'
import { hexToCss } from '../core/encoding'

const PAD = 5

interface Props {
  resolved: ResolvedModel
  layout: LayoutResult
}

// A transparent box per domain enclosing its services, with a domain label
// floating above.
export function DomainVolumes({ resolved, layout }: Props) {
  const byCtx: Record<string, string[]> = {}
  for (const s of resolved.services) (byCtx[s.context] ??= []).push(s.name)

  return (
    <>
      {layout.domains.map((domain) => {
        const names = byCtx[domain] ?? []
        const pts = names.map((n) => layout.positions[n]).filter(Boolean)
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
        const color = layout.domainColor[domain]
        return (
          <group key={domain} position={[cx, cy, cz]}>
            <mesh>
              <boxGeometry args={[w, h, d]} />
              <meshBasicMaterial color={color} transparent opacity={0.05} depthWrite={false} />
            </mesh>
            <mesh>
              <boxGeometry args={[w, h, d]} />
              <meshBasicMaterial color={color} wireframe transparent opacity={0.28} depthWrite={false} />
            </mesh>
            <Html
              position={[0, h / 2 + 3, 0]}
              center
              distanceFactor={130}
              pointerEvents="none"
              style={{ pointerEvents: 'none' }}
            >
              <div
                className="whitespace-nowrap rounded px-1.5 py-0.5 text-[12px] font-semibold select-none"
                style={{ color: hexToCss(color) }}
              >
                {domain}
              </div>
            </Html>
          </group>
        )
      })}
    </>
  )
}

import { Html } from '@react-three/drei'
import type { Layer, LayoutResult } from '../core/types'
import { TIER_NAME, TIER_TINT, hexToCss } from '../core/encoding'

// A semi-transparent slab per present tier, with a framed (wireframe) edge and a
// tier label resting on its left edge.
export function LayerPlanes({ layout }: { layout: LayoutResult }) {
  const half = layout.planeSize / 2
  return (
    <>
      {layout.presentLayers.map((L: Layer) => {
        const y = layout.tierY[L]
        const tint = TIER_TINT[L]
        return (
          <group key={L} position={[0, y, 0]}>
            <mesh>
              <boxGeometry args={[layout.planeSize, 0.25, layout.planeSize]} />
              <meshStandardMaterial color={tint} transparent opacity={0.1} depthWrite={false} />
            </mesh>
            <mesh>
              <boxGeometry args={[layout.planeSize, 0.26, layout.planeSize]} />
              <meshBasicMaterial color={tint} wireframe transparent opacity={0.22} depthWrite={false} />
            </mesh>
            <Html
              position={[-half + 6, 1.5, -half + 6]}
              distanceFactor={140}
              pointerEvents="none"
              style={{ pointerEvents: 'none' }}
            >
              <div
                className="whitespace-nowrap text-[11px] font-semibold tracking-wide select-none"
                style={{ color: hexToCss(tint) }}
              >
                {TIER_NAME[L]}
              </div>
            </Html>
          </group>
        )
      })}
    </>
  )
}

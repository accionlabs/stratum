import { Html } from '@react-three/drei'
import type { FunctionalLayoutResult } from '../../core/functional/layout'
import { FUNC_LEVEL_COLOR, FUNC_TIER_ORDER } from '../../core/functional/encoding'
import { hexToCss } from '../../core/encoding'

// A translucent slab per present level tier, with the level name on its edge.
// Mirrors the architecture LayerPlanes.
export function LevelPlanes({ layout }: { layout: FunctionalLayoutResult }) {
  const half = layout.planeSize / 2
  return (
    <>
      {layout.presentTiers.map((tier) => {
        const level = FUNC_TIER_ORDER[tier]
        const tint = FUNC_LEVEL_COLOR[level]
        const y = layout.tierY[tier]
        return (
          <group key={tier} position={[0, y, 0]}>
            <mesh>
              <boxGeometry args={[layout.planeSize, 0.2, layout.planeSize]} />
              <meshStandardMaterial color={tint} transparent opacity={0.08} depthWrite={false} />
            </mesh>
            <mesh>
              <boxGeometry args={[layout.planeSize, 0.22, layout.planeSize]} />
              <meshBasicMaterial color={tint} wireframe transparent opacity={0.18} depthWrite={false} />
            </mesh>
            <Html
              position={[-half + 4, 1.4, -half + 4]}
              distanceFactor={110}
              pointerEvents="none"
              style={{ pointerEvents: 'none' }}
            >
              <div
                className="whitespace-nowrap text-[11px] font-semibold tracking-wide select-none uppercase"
                style={{ color: hexToCss(tint) }}
              >
                {level}
              </div>
            </Html>
          </group>
        )
      })}
    </>
  )
}

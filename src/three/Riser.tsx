import type { LayoutResult } from '../core/types'

// The central event axis: a translucent vertical cylinder rising through all
// present tiers.
export function Riser({ layout }: { layout: LayoutResult }) {
  const top = layout.tierY[layout.presentLayers[layout.presentLayers.length - 1] ?? 0]
  const height = Math.max(top + 6, 6)
  return (
    <mesh position={[0, height / 2, 0]}>
      <cylinderGeometry args={[1.1, 1.1, height, 20]} />
      <meshStandardMaterial
        color={0x5ad1c4}
        transparent
        opacity={0.12}
        emissive={0x5ad1c4}
        emissiveIntensity={0.15}
        depthWrite={false}
      />
    </mesh>
  )
}

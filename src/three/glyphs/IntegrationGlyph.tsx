import type { GlyphProps } from './glyph'

// integration = a boundary gateway: two posts and a lintel, an outward gate.
export function IntegrationGlyph({ color }: GlyphProps) {
  const mat = <meshStandardMaterial color={color} roughness={0.55} metalness={0.15} />
  return (
    <group>
      <mesh position={[-1.9, 0, 0]}>
        <boxGeometry args={[0.7, 3.6, 0.7]} />
        {mat}
      </mesh>
      <mesh position={[1.9, 0, 0]}>
        <boxGeometry args={[0.7, 3.6, 0.7]} />
        {mat}
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <boxGeometry args={[4.5, 0.7, 0.7]} />
        {mat}
      </mesh>
    </group>
  )
}

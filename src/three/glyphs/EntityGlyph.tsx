import type { GlyphProps } from './glyph'

// entity = a data drum: a barrel cylinder with two disc caps.
export function EntityGlyph({ color }: GlyphProps) {
  return (
    <group>
      <mesh castShadow>
        <cylinderGeometry args={[2.3, 2.3, 3.2, 22]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[2.3, 2.3, 0.25, 22]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0, -1.6, 0]}>
        <cylinderGeometry args={[2.3, 2.3, 0.25, 22]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.2} />
      </mesh>
    </group>
  )
}

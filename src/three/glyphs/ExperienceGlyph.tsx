import type { GlyphProps } from './glyph'

// experience = a client screen: a panel on a post and base.
export function ExperienceGlyph({ color }: GlyphProps) {
  return (
    <group>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[3.4, 2.2, 0.3]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[0.4, 1.2, 0.4]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[0, -1.2, 0]}>
        <boxGeometry args={[2.2, 0.3, 1.2]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
    </group>
  )
}

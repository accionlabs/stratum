import type { GlyphProps } from './glyph'

// platform = a foundation rack: a wide low box with dark slot insets.
const SLOTS = [-1.5, 0, 1.5]

export function PlatformGlyph({ color }: GlyphProps) {
  return (
    <group>
      <mesh>
        <boxGeometry args={[5.2, 1.6, 4.6]} />
        <meshStandardMaterial color={color} roughness={0.7} metalness={0.1} />
      </mesh>
      {SLOTS.map((x, i) => (
        <mesh key={i} position={[x, 0, 2.32]}>
          <boxGeometry args={[1.1, 1, 0.12]} />
          <meshStandardMaterial color={0x0f1319} roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

import type { GlyphProps } from './glyph'

// workflow = a process cog: a hub cylinder ringed by eight radial teeth.
const TEETH = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2)

export function WorkflowGlyph({ color }: GlyphProps) {
  return (
    <group>
      <mesh>
        <cylinderGeometry args={[1.7, 1.7, 2, 20]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.1} />
      </mesh>
      {TEETH.map((a, i) => (
        <mesh
          key={i}
          position={[Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3]}
          rotation={[0, -a, 0]}
        >
          <boxGeometry args={[1.1, 1.1, 0.9]} />
          <meshStandardMaterial color={color} roughness={0.5} metalness={0.15} />
        </mesh>
      ))}
    </group>
  )
}

import type { FuncLevel } from '../../../core/functional/types'

// One small procedural glyph per functional level, so level reads by shape (not
// color alone). All accept a color prop set by the coverage overlay.
interface GlyphProps {
  color: number
}

function PersonaGlyph({ color }: GlyphProps) {
  // a standing marker: body + head
  return (
    <group>
      <mesh position={[0, 0.4, 0]}>
        <capsuleGeometry args={[0.9, 1.6, 6, 12]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <sphereGeometry args={[0.8, 16, 16]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
    </group>
  )
}

function OutcomeGlyph({ color }: GlyphProps) {
  // a beacon: an upward octahedron
  return (
    <mesh rotation={[0, 0, 0]}>
      <octahedronGeometry args={[1.5, 0]} />
      <meshStandardMaterial color={color} roughness={0.4} metalness={0.2} />
    </mesh>
  )
}

function ScenarioGlyph({ color }: GlyphProps) {
  // a card: a thin upright panel
  return (
    <mesh>
      <boxGeometry args={[2.6, 1.8, 0.3]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  )
}

function StepGlyph({ color }: GlyphProps) {
  // a block
  return (
    <mesh>
      <boxGeometry args={[1.7, 1.4, 1.7]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  )
}

function ActionGlyph({ color }: GlyphProps) {
  // a small node
  return (
    <mesh>
      <sphereGeometry args={[0.9, 16, 16]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  )
}

const GLYPHS: Record<FuncLevel, (p: GlyphProps) => React.ReactElement> = {
  persona: PersonaGlyph,
  outcome: OutcomeGlyph,
  scenario: ScenarioGlyph,
  step: StepGlyph,
  action: ActionGlyph,
}

export function FuncGlyph({ level, color }: { level: FuncLevel; color: number }) {
  const G = GLYPHS[level]
  return <G color={color} />
}

import { Html } from '@react-three/drei'
import type { FuncLevel } from '../../core/functional/types'
import type { Vec3 } from '../../core/types'
import { FuncGlyph } from './glyphs/FuncGlyphs'

export interface FuncNodeView {
  key: string
  level: FuncLevel
  name: string
  position: Vec3
  angle: number
  color: number
}

interface Props {
  node: FuncNodeView
  showLabel: boolean
  showShape: boolean
  onHover: (node: FuncNodeView | null) => void
}

export function FunctionalNode({ node, showLabel, showShape, onHover }: Props) {
  return (
    <group
      position={[node.position.x, node.position.y, node.position.z]}
      rotation={[0, node.angle, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(node)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(null)
      }}
    >
      {showShape ? (
        <FuncGlyph level={node.level} color={node.color} />
      ) : (
        <mesh>
          <boxGeometry args={[2, 1.6, 2]} />
          <meshStandardMaterial color={node.color} roughness={0.6} />
        </mesh>
      )}
      {showLabel && (
        <Html
          position={[0, 2.6, 0]}
          center
          distanceFactor={70}
          pointerEvents="none"
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white select-none">
            {node.name}
          </div>
        </Html>
      )}
    </group>
  )
}

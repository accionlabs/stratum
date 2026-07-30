import { useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '../core/types'

interface TubeProps {
  from: Vec3
  to: Vec3
  color: number
  radius?: number
  arrow?: boolean
  opacity?: number
  onClick?: () => void
}

// An oriented cylinder from `from` to `to`, optionally capped with a cone
// arrowhead at the target. Geometry orientation is computed once via a
// quaternion (no per-frame work).
export function Tube({
  from,
  to,
  color,
  radius = 0.22,
  arrow = false,
  opacity = 1,
  onClick,
}: TubeProps) {
  const g = useMemo(() => {
    const a = new THREE.Vector3(from.x, from.y, from.z)
    const b = new THREE.Vector3(to.x, to.y, to.z)
    const dir = b.clone().sub(a)
    const len = Math.max(dir.length(), 0.0001)
    const mid = a.clone().add(b).multiplyScalar(0.5)
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    )
    // arrowhead sits just short of the target, along the direction
    const head = b.clone().sub(dir.clone().normalize().multiplyScalar(1.3))
    return {
      len,
      mid: mid.toArray() as [number, number, number],
      quat,
      head: head.toArray() as [number, number, number],
    }
  }, [from.x, from.y, from.z, to.x, to.y, to.z])

  const transparent = opacity < 1
  return (
    <group onClick={onClick}>
      <mesh position={g.mid} quaternion={g.quat}>
        <cylinderGeometry args={[radius, radius, g.len, 8]} />
        <meshStandardMaterial
          color={color}
          transparent={transparent}
          opacity={opacity}
          emissive={color}
          emissiveIntensity={0.25}
        />
      </mesh>
      {arrow && (
        <mesh position={g.head} quaternion={g.quat}>
          <coneGeometry args={[radius * 3, radius * 6, 10]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
        </mesh>
      )}
    </group>
  )
}

import { useEffect, useRef, type ComponentRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import type { FunctionalLayoutResult } from '../../core/functional/layout'

// Frames the functional city; reframes only when the model identity changes.
export function FunctionalCameraRig({
  layout,
  frameKey,
}: {
  layout: FunctionalLayoutResult
  frameKey: string
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree((s) => s.camera)

  useEffect(() => {
    const R = layout.maxRadius
    const topTier = layout.presentTiers[layout.presentTiers.length - 1] ?? 0
    const topY = layout.tierY[topTier] ?? 0
    const cy = topY / 2
    const dist = Math.max(R * 2.2, 90)
    camera.position.set(dist * 0.7, cy + R * 1.2, dist * 0.7)
    camera.near = 0.1
    camera.far = 6000
    camera.updateProjectionMatrix()
    if (controls.current) {
      controls.current.target.set(0, cy, 0)
      controls.current.update()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameKey])

  return <OrbitControls ref={controls} makeDefault enableDamping />
}

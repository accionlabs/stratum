import { useEffect, useRef, type ComponentRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import type { LayoutResult } from '../core/types'

interface Props {
  layout: LayoutResult
  // Changes only when the model identity changes (new blueprint / reparse), so
  // the camera reframes then but stays put while turning a knob.
  frameKey: string
}

export function CameraRig({ layout, frameKey }: Props) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree((s) => s.camera)

  useEffect(() => {
    const R = layout.maxRadius
    const topLayer = layout.presentLayers[layout.presentLayers.length - 1] ?? 0
    const topY = layout.tierY[topLayer] ?? 0
    const cy = topY / 2
    const dist = Math.max(R * 2.1, 120)
    camera.position.set(dist * 0.7, cy + R * 1.15, dist * 0.7)
    camera.near = 0.1
    camera.far = 6000
    camera.updateProjectionMatrix()
    if (controls.current) {
      controls.current.target.set(0, cy, 0)
      controls.current.update()
    }
    // Intentionally frame only on identity change, not on every layout tweak.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameKey])

  return <OrbitControls ref={controls} makeDefault enableDamping />
}

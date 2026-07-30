import { Canvas } from '@react-three/fiber'
import { SceneRoot } from '../../three/SceneRoot'

// Wraps the react-three-fiber Canvas. The 3D view requires WebGL; the other
// workspaces degrade to function without it.
export function Viewport() {
  return (
    <div className="h-full w-full">
      <Canvas
        camera={{ fov: 45, position: [120, 120, 120], near: 0.1, far: 6000 }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[0x0b0e13]} />
        <SceneRoot />
      </Canvas>
    </div>
  )
}

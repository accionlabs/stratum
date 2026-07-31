import { Canvas } from '@react-three/fiber'
import { FunctionalScene } from '../../three/functional/FunctionalScene'

// Wraps the react-three-fiber Canvas for the functional ontology explorer.
export function FunctionalViewport() {
  return (
    <div className="h-full w-full">
      <Canvas
        camera={{ fov: 45, position: [90, 90, 90], near: 0.1, far: 6000 }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[0x0b0e13]} />
        <FunctionalScene />
      </Canvas>
    </div>
  )
}

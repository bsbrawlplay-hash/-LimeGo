import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { NeutralToneMapping } from 'three'
import { Star, Drink, Suitcase } from '../src/scene/Props'
import Studio from '../src/scene/Studio'

const props = { Star, Drink, Suitcase }
const name = location.hash.slice(1)
const root = createRoot(document.getElementById('target')!)
if (name === 'limy' || name === 'travel') {
  root.render(
    <Studio
      travel={name === 'travel'}
      active
      motion={false}
      controls={{ x: 0, y: 0, scroll: 0, bounce: 0 }}
      onReady={() => {}}
    />,
  )
} else {
  const Model = props[name as keyof typeof props]
  root.render(
    <Canvas
      flat
      gl={{ alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }}
      camera={{ position: [0, 0, 4], fov: 24 }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
        gl.toneMapping = NeutralToneMapping
      }}
    >
      <hemisphereLight args={['#fffdf4', '#ffc4ad', 1.94]} />
      <directionalLight position={[-4, 6, 5]} intensity={2.69} />
      <directionalLight position={[4, 5, -3]} intensity={3.4} />
      <group rotation={[0.19, -0.31, -0.07]} scale={name === 'Star' ? 1.49 : 1}>
        <Model />
      </group>
    </Canvas>,
  )
}

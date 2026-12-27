import * as T from 'three'
import { useMemo } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import { limb, pipe, softSpot, surface, type Point } from './geometry'

const sphere = new T.SphereGeometry(1, 32, 22)
const gradient = softSpot()
type Mesh = ThreeElements['mesh']

export const peel = new T.MeshStandardMaterial({ color: '#97d709', roughness: 0.39, side: T.DoubleSide })
const shoe = new T.MeshStandardMaterial({ color: '#f4f3e9', roughness: 0.4 })
const white = new T.MeshStandardMaterial({ color: '#fffdfb', roughness: 0.46 })
const cream = new T.MeshStandardMaterial({ color: '#ffecd0', roughness: 0.57 })
const tangerine = new T.MeshStandardMaterial({ color: '#ff601b', roughness: 0.35 })
const kiwi = new T.MeshStandardMaterial({ color: '#57b839', roughness: 0.47 })

export function Oval(props: Mesh) {
  return <mesh geometry={sphere} castShadow receiveShadow {...props} />
}

export function Tube({ pts, r, ...props }: Mesh & { pts: Point[]; r: number | number[] }) {
  const geo = useMemo(() => (Array.isArray(r) ? limb(pts, r) : pipe(pts, r)), [pts, r])
  return <mesh geometry={geo} material={peel} castShadow receiveShadow {...props} />
}

export function Shade({
  color = '#6a2810',
  opacity = 0.35,
  ...props
}: Mesh & { color?: string; opacity?: number }) {
  return (
    <mesh renderOrder={-1} {...props}>
      <planeGeometry />
      <meshBasicMaterial map={gradient} color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}

const sign = (val: number, exp: number) => Math.sign(val) * Math.pow(Math.abs(val), exp)
// Soft superellipsoids shaped into a chunky sneaker with a rolled toe and padded heel.
function trainer(layer: number) {
  return surface(new T.SphereGeometry(1, 64, 40), (p) => {
    const z = sign(p.z, 0.75)
    const toe = Math.max(0, z)
    const heel = Math.max(0, -z)
    p.x = sign(p.x, 0.77) * (0.443 + 0.04 * z + (layer ? 0.026 : 0))
    p.y = layer
      ? sign(p.y, 0.48) * 0.127 - 0.25 + toe ** 4 * 0.098
      : sign(p.y, 0.8) * (0.366 + 0.181 * heel - 0.11 * toe) + 0.035 + 0.07 * heel
    p.z = z * (layer ? 0.781 : 0.755) + 0.174
  })
}

const upperGeo = trainer(0)
const soleGeo = trainer(1)
const tread = new T.MeshStandardMaterial({ color: '#efd3a6', roughness: 0.57 })
export function Sneaker() {
  return (
    <>
      <mesh castShadow receiveShadow geometry={upperGeo} material={shoe} />
      <mesh castShadow receiveShadow geometry={soleGeo} material={white} />
      <mesh
        castShadow
        receiveShadow
        geometry={soleGeo}
        material={cream}
        scale={[0.993, 0.58, 0.991]}
        position={[0, -0.137, 0]}
      />
      <group position={[0, -0.219, 0.17]}>
        {Array.from({ length: 9 }, (_, i) => (
          <Oval
            key={i}
            castShadow={false}
            scale={[0.31 * Math.sqrt(1 - ((i - 4) / 5.1) ** 2), 0.037, 0.064]}
            material={tread}
            position={[0, -0.166 + Math.max(0, i - 5) ** 2 * 0.006, (i - 4) * 0.144]}
          />
        ))}
      </group>
      <Oval position={[0, 0.31, -0.195]} scale={[0.388, 0.156, 0.375]} material={white} />
      <Oval position={[0, 0.396, -0.195]} scale={[0.316, 0.091, 0.295]} material={kiwi} />
      <Oval position={[0, 0.405, -0.195]} scale={[0.257, 0.1, 0.24]} material={cream} />
      <Oval
        position={[0, 0.301, 0.138]}
        scale={[0.32, 0.175, 0.308]}
        rotation={[0.47, 0, 0]}
        material={shoe}
      />
      {Array.from({ length: 3 }, (_, i) => (
        <Tube
          key={i}
          material={white}
          r={[0.038, 0.046, 0.038]}
          pts={[
            [-0.229, 0.367 - 0.051 * i, 0.2 + i * 0.133],
            [0, 0.458 - 0.06 * i, 0.215 + i * 0.133],
            [0.229, 0.367 - 0.051 * i, 0.18 + i * 0.133],
          ]}
        />
      ))}
      {[-1, 1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          <Tube
            material={kiwi}
            pts={[
              [0.33, 0.197, -0.281],
              [0.419, 0.035, -0.06],
              [0.438, -0.09, 0.046],
            ]}
            r={[0.05, 0.052, 0.048]}
          />
          <Tube
            material={kiwi}
            pts={[
              [0.383, 0.18, -0.112],
              [0.449, 0.03, 0.104],
              [0.456, -0.09, 0.214],
            ]}
            r={[0.05, 0.052, 0.048]}
          />
        </group>
      ))}
      <Oval
        material={tangerine}
        position={[0, 0.478, 0.111]}
        rotation={[0.4, 0, 0]}
        scale={[0.115, 0.029, 0.074]}
      />
    </>
  )
}

const rubber = new T.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.27,
  clearcoat: 0.52,
  clearcoatRoughness: 0.19,
})
const seam = new T.MeshStandardMaterial({ color: '#ff6921', roughness: 0.34 })
// A fine weld wraps the outside edge. Faint vertical creases break up the highlights.
function floatPart(start: number, arc: number, stripe: boolean) {
  return surface(new T.TorusGeometry(2.04, 0.691, 56, Math.ceil(arc * 46), arc), (p, u, v, c) => {
    const phi = u * arc + start,
      t = v * 2 * Math.PI
    const weld = Math.abs(Math.cos(phi * 7)) ** 65 * 0.023
    const r = 2.04 + (0.7 - weld + 0.007 * Math.cos(28 * phi)) * Math.cos(t)
    p.set(Math.cos(phi) * r, Math.sin(t) * (0.619 - weld), -Math.sin(phi) * r)
    c.set(stripe ? '#ffefce' : '#ff6012')
    c.multiplyScalar(1 - 0.49 * Math.pow(Math.max(0, -Math.cos(t)), 1.7) - 0.16 * Math.max(0, -Math.sin(t)))
    // Bake broad occlusion where the floating seat is pressed under the legs.
    if (Math.sin(t) > 0) {
      const underShoe = ((Math.abs(p.x) - 1.008) / 0.556) ** 2 + ((p.z - 2.29) / 0.711) ** 2
      c.multiplyScalar(1 - 0.34 * Math.exp(-((r - 1.656) ** 2) / 0.24) - 0.58 * Math.exp(-underShoe))
    }
  })
}
const bands = [0, 0.42, 0.72, 1.18, 1.49, 3.41, 3.69, 4.11, 4.45, 5.584, 5.905, 2 * Math.PI]
const panels = bands
  .slice(1)
  .map((v, i) => floatPart(bands[i], v - bands[i] + 0.0003, [1, 3, 5, 7, 9].includes(i)))
export function Floatie() {
  return (
    <group position={[0, -0.96, 0]} rotation={[0.245, 0, -0.02]}>
      {panels.map((geo, i) => (
        <mesh key={i} castShadow receiveShadow material={rubber} geometry={geo} />
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={seam}>
        <torusGeometry args={[2.735, 0.014, 8, 180]} />
      </mesh>
      <group position={[2.12, 0.37, 1.4]} rotation={[0.61, 0.05, -0.8]}>
        <Oval material={seam} scale={[0.145, 0.056, 0.145]} />
        <mesh material={tangerine} position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.085, 0.084, 0.134, 24]} />
        </mesh>
        <Oval material={seam} scale={[0.097, 0.031, 0.097]} position={[0, 0.109, 0]} />
      </group>
    </group>
  )
}

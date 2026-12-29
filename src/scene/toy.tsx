import * as T from 'three'
import { useMemo } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import { limb, pipe, softSpot, surface, type Point } from './geometry'

const sphere = new T.SphereGeometry(1, 32, 22)
const gradient = softSpot()
type Mesh = ThreeElements['mesh']

export const peel = new T.MeshStandardMaterial({ color: '#97d709', roughness: 0.39, side: T.DoubleSide })
const tangerine = new T.MeshStandardMaterial({ color: '#ff601b', roughness: 0.35 })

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

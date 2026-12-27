import * as T from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { citrusSkin, cushion, surface } from './geometry'
import { Oval, Tube } from './toy'
import type { LimyBehavior } from './behavior'

const skin = citrusSkin()
const fruit = surface(new T.SphereGeometry(1, 112, 84), (p, _u, _v, c) => {
  const h = p.y
  const d =
    1 + 0.011 * Math.sin(p.x * 7 + p.z * 3) * Math.cos(h * 6) + 0.006 * Math.cos(11 * p.x - 2 * p.z + 3 * h)
  p.x *= 1.69 * d * (1 - 0.112 * h)
  p.z *= 1.492 * d * (1 - 0.11 * h)
  p.y = 1.636 * h * d + 0.125 * Math.pow(Math.max(0, h), 13)
  c.set('#8acd06').lerp(new T.Color('#a6eb0b'), 0.5 + h * 0.5)
  const underRims = Math.exp(-(((Math.abs(p.x) - 0.804) / 0.738) ** 4 + ((p.y - 0.104) / 0.614) ** 4))
  c.multiplyScalar(1 - 0.64 * Math.max(0, -h - 0.24) - (p.z > 0 ? underRims * 0.5 : 0))
})
const leaf = surface(new T.PlaneGeometry(1, 1, 50, 20), (p, u, v, c) => {
  const width = Math.sin(u * Math.PI) ** 0.76
  const bend = (v - 0.5) * 2
  p.set(
    1.28 * u,
    0.37 * Math.sin(u * 3.72) + 0.5 * u + width * (0.342 * bend + 0.06 * bend * bend),
    0.28 * Math.sin(u * 3.4) - 0.32 * bend * width - 0.13 * Math.abs(bend) * width,
  )
  c.set('#03621d').lerp(new T.Color('#5fc620'), 0.1 + 0.42 * v + 0.18 * u)
})
const leafMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.39 })
const stem = new T.MeshStandardMaterial({ color: '#45960e', roughness: 0.45 })
function Sprout({ state }: { state: Movement }) {
  const frond = useRef<T.Group>(null!)
  useFrame(() => {
    const { time: t, behavior: b } = state
    frond.current.rotation.z = 0.029 * Math.sin(t * 1.8) - b.leaf * 0.52 - 0.2 * b.sleep + 0.17 * b.dance
    frond.current.rotation.x = 0.026 * Math.sin(t * 1.31) + b.leaf * 0.29
  })
  return (
    <group position={[-0.01, 1.64, 0.012]} rotation={[0.21, 0.4, 0.11]}>
      <Tube
        pts={[
          [0.02, 0, 0],
          [0.01, 0.22, 0],
          [-0.15, 0.43, 0.02],
        ]}
        r={[0.132, 0.094, 0.081]}
        material={stem}
      />
      <group ref={frond} position={[-0.03, 0.21, 0.02]}>
        <mesh geometry={leaf} material={leafMat} castShadow receiveShadow />
        <Tube
          pts={[
            [0, 0, 0.011],
            [0.29, 0.395, 0.2],
            [0.56, 0.604, 0.28],
            [0.96, 0.497, 0.166],
            [1.27, 0.301, -0.05],
          ]}
          r={[0.029, 0.023, 0.013, 0.006, 0.002]}
          material={stem}
        />
      </group>
    </group>
  )
}

function lensPath(scale: number) {
  const a = (x: number) => x * scale
  const p = new T.Shape()
  p.moveTo(a(-0.68), a(0.34))
  p.bezierCurveTo(a(-0.62), a(0.56), a(0.55), a(0.56), a(0.68), a(0.36))
  p.bezierCurveTo(a(0.782), a(0.19), a(0.649), a(-0.315), a(0.468), a(-0.43))
  p.bezierCurveTo(a(0.27), a(-0.567), a(-0.275), a(-0.561), a(-0.472), a(-0.427))
  p.bezierCurveTo(a(-0.64), a(-0.302), a(-0.735), a(0.143), a(-0.68), a(0.34))
  return p
}
const outer = lensPath(1.038)
outer.holes.push(lensPath(0.888))
const rim = cushion(outer, 0.128, 0.065)
const glass = cushion(lensPath(0.88), 0.018, 0.029)
surface(glass, (p, _u, _v, c) => {
  p.z += 0.092 - 0.15 * p.x * p.x - 0.19 * p.y * p.y
  c.set('#221530').lerp(new T.Color('#ac330d'), Math.pow(Math.max(0, 0.45 - p.y), 2.35))
})
const frameMat = new T.MeshPhysicalMaterial({
  color: '#ff5414',
  clearcoat: 1,
  clearcoatRoughness: 0.13,
  roughness: 0.217,
  specularIntensity: 1.22,
})
const glassMat = new T.MeshPhysicalMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.814,
  roughness: 0.135,
  metalness: 0.17,
  clearcoat: 0.61,
  depthWrite: false,
})
const ink = new T.MeshStandardMaterial({ color: '#271319', roughness: 0.32 })
const glint = new T.MeshBasicMaterial({ color: '#fffef2', transparent: true, opacity: 0.94 })
const gleam = new T.MeshBasicMaterial({
  color: '#ffeed3',
  transparent: true,
  opacity: 0.45,
  depthWrite: false,
})
const speckle = new T.MeshStandardMaterial({ color: '#729907', roughness: 0.54 })

function Shades({ state }: { state: Movement }) {
  const shine = useMemo(() => gleam.clone(), [])
  useFrame(() => {
    const s = Math.pow(Math.max(0, Math.sin(state.time * 0.73)), 58)
    shine.opacity = 0.45 + 0.35 * s + 0.18 * state.behavior.lift
  })
  return (
    <>
      {[-1, 1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          <group position={[0.83, 0.245, 1.41]} rotation={[0, 0.398, 0]}>
            <mesh castShadow geometry={rim} material={frameMat} />
            <mesh renderOrder={2} geometry={glass} material={glassMat} />
            <group position={[-0.314, 0.252, 0.111]} rotation={[0, 0, -0.6]}>
              <Oval material={shine} scale={[0.049, 0.163, 0.017]} castShadow={false} renderOrder={3} />
              <Oval
                material={shine}
                scale={[0.022, 0.089, 0.015]}
                position={[0.112, 0.044, 0]}
                castShadow={false}
                renderOrder={3}
              />
            </group>
          </group>
          <Tube
            pts={[
              [1.514, 0.432, 1.088],
              [1.632, 0.427, 0.972],
              [1.7, 0.393, 0.613],
              [1.7, 0.279, 0.088],
              [1.58, 0.16, -0.59],
            ]}
            r={[0.14, 0.14, 0.115, 0.09, 0.071]}
            material={frameMat}
          />
        </group>
      ))}
      <Tube
        pts={[
          [-0.163, 0.39, 1.631],
          [0, 0.43, 1.667],
          [0.163, 0.39, 1.631],
        ]}
        r={[0.113, 0.12, 0.113]}
        material={frameMat}
      />
    </>
  )
}

const smilePath = new T.Shape()
smilePath.moveTo(-0.412, 0.09)
smilePath.bezierCurveTo(-0.38, 0.165, -0.19, 0.063, 0, 0.063)
smilePath.bezierCurveTo(0.21, 0.063, 0.37, 0.172, 0.412, 0.09)
smilePath.bezierCurveTo(0.45, 0.012, 0.293, -0.378, 0, -0.378)
smilePath.bezierCurveTo(-0.28, -0.378, -0.45, 0.011, -0.412, 0.09)
const smile = cushion(smilePath, 0.042, 0.028)
const tonguePath = new T.Shape()
tonguePath.moveTo(-0.259, -0.235)
tonguePath.bezierCurveTo(-0.193, -0.145, 0.095, -0.128, 0.225, -0.262)
tonguePath.bezierCurveTo(0.082, -0.403, -0.138, -0.39, -0.259, -0.235)
const tongue = cushion(tonguePath, 0.02, 0.012)

export type Movement = {
  behavior: LimyBehavior
  x: number
  y: number
  time: number
  reaction: number
  motion: boolean
}
export function Face({ state }: { state: Movement }) {
  const eyes = useRef<T.Group>(null!)
  const winking = useRef<T.Group>(null!)
  const mouth = useRef<T.Group>(null!)
  const glasses = useRef<T.Group>(null!)
  const skinMaterial = useMemo(
    () =>
      new T.MeshStandardMaterial({
        vertexColors: true,
        bumpMap: skin,
        bumpScale: 1.26,
        roughness: 0.435,
      }),
    [],
  )
  useFrame(() => {
    const { time: t, x, y, reaction, behavior: b } = state
    const blink = state.motion ? 1 - 0.96 * Math.exp(-(((t % 4.69) - 3.52) ** 2) / 0.006) : 1
    eyes.current.position.set(0.093 * x, 0.229 + 0.062 * y, 1.444)
    eyes.current.scale.y = (1 - b.wink) * blink * (1 - 0.93 * b.sleep) + b.wink
    winking.current.scale.y = 1 - 0.94 * b.wink
    mouth.current.scale.y =
      1 + 0.074 * Math.sin(t * 1.56) + reaction * 0.21 - 0.65 * b.sleep + 0.125 * b.wink
    glasses.current.position.y =
      0.125 * reaction +
      0.099 * Math.pow(Math.max(0, Math.sin(t * 0.58 - 1.37)), 36) +
      0.157 * b.lift +
      0.119 * b.step -
      0.064 * b.sleep
    glasses.current.rotation.z = 0.069 * b.lift
  })
  return (
    <group>
      <mesh geometry={fruit} material={skinMaterial} castShadow receiveShadow />
      <Sprout state={state} />
      <group ref={eyes}>
        {[-1, 1].map((s) => (
          <group
            key={s}
            ref={s === 1 ? winking : undefined}
            position={[s * 0.688, 0, 0]}
            rotation={[0, s * 0.34, 0]}
          >
            <Oval material={ink} scale={[0.155, 0.251, 0.111]} />
            <Oval
              material={glint}
              scale={[0.061, 0.067, 0.022]}
              position={[-0.045, 0.103, 0.101]}
              renderOrder={4}
            />
            <Oval
              material={glint}
              scale={[0.028, 0.027, 0.014]}
              position={[0.068, -0.072, 0.104]}
              renderOrder={4}
            />
          </group>
        ))}
      </group>
      <group ref={glasses}>
        <Shades state={state} />
      </group>
      <group ref={mouth} position={[0, -0.554, 1.428]} rotation={[0.288, 0, 0]}>
        <mesh geometry={smile} material={ink} />
        <mesh geometry={tongue} position={[0, 0, 0.055]}>
          <meshStandardMaterial color="#ff6253" roughness={0.38} />
        </mesh>
      </group>
      {[-1, 1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          {[
            [0.783, -0.511, 1.285, 0.048],
            [0.939, -0.482, 1.219, 0.038],
            [0.863, -0.634, 1.211, 0.039],
          ].map(([x, y, z, r]) => (
            <Oval
              key={x}
              scale={[r, r, r * 0.73]}
              position={[x, y, z]}
              material={speckle}
              castShadow={false}
            />
          ))}
        </group>
      ))}
    </group>
  )
}

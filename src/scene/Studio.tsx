import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
import * as T from 'three'
import { Calendar, Star, Drink, Suitcase, Bubble } from './Props'
import { Limy } from './Limy'
import { Shade } from './toy'
import { LimyBehavior, type BubbleId } from './behavior'
import type { Movement } from './Face'
import type { Point } from './geometry'

export type Control = { x: number; y: number; bounce: number; scroll: number; behavior?: LimyBehavior }
type Props = {
  day?: number
  travel: boolean
  controls: Control
  active: boolean
  motion: boolean
  onReady: () => void
}

// Local equirectangular softboxes, prefiltered by Three for the vinyl and sunglass finishes.
function studioMap() {
  const w = 256,
    h = 128
  const pixels = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h
      const light = (cx: number, cy: number, width: number, height: number, power: number) =>
        power * Math.exp(-(((cx - u) / width) ** 8 + ((cy - v) / height) ** 8))
      const n =
        0.09 +
        Math.max(v - 0.38, 0) * 0.7 +
        light(0.837, 0.724, 0.067, 0.067, 10) +
        light(0.605, 0.609, 0.021, 0.136, 6) +
        light(0.267, 0.701, 0.153, 0.048, 6.2) +
        light(0.901, 0.51, 0.015, 0.104, 3) +
        light(0.5, 0.96, 0.497, 0.043, 2)
      pixels.set([n, n * 0.977, n * 0.93, 1], (y * w + x) * 4)
    }
  }
  const texture = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.FloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  return texture
}
const env = studioMap()
const damp = T.MathUtils.damp
const compact = matchMedia('(max-width: 760px)').matches || navigator.hardwareConcurrency <= 4

function Drifter({
  state,
  at,
  bubble,
  prop,
  rot,
  children,
  size,
}: {
  state: Movement
  at: Point
  bubble?: BubbleId
  prop?: 'star' | 'drink'
  rot: Point
  children: ReactNode
  size: number
}) {
  const ref = useRef<T.Group>(null!)
  useFrame(() => {
    const t = state.time + at[1] * 2
    const { behavior: b } = state
    let x = at[0] + state.x * 0.023 * at[2]
    let y = at[1] + 0.074 * Math.sin(1.49 * t) + state.y * 0.023 * at[2]
    const hover = prop === 'star' ? b.starHover : prop === 'drink' ? b.drinkHover : 0
    const z = at[2] + 0.2 * hover
    if (bubble) {
      const scale = b.bubbleSize(bubble)
      ref.current.visible = scale > 0.005
      if (!ref.current.visible) return
      ref.current.scale.setScalar(size * scale)
      // Project at the bubble's own depth and keep its nudge inside the hit area.
      const height = (14 - at[2]) * 0.551
      const dx = x - ((b.pointerU - 0.5) * height * 10) / 9
      const dy = y - (0.5 - b.pointerV) * height
      const strength = 0.19 * Math.exp(-(dx * dx + dy * dy) * 1.24) * b.gaze
      x += dx * strength
      y += dy * strength
    }
    const star = prop === 'star' ? Math.max(0, 1 - (performance.now() - b.starAt) / 790) : 0
    ref.current.position.set(x, y + hover * 0.085, z)
    ref.current.rotation.set(
      rot[0] + 0.048 * Math.sin(t),
      rot[1] + 0.12 * Math.cos(t) + state.x * 0.08,
      rot[2] + 0.048 * Math.sin(t) + hover * 0.098 + star ** 3 * 2 * Math.PI,
    )
  })
  return (
    <group ref={ref} scale={size}>
      {children}
    </group>
  )
}

const World = memo(function World({ day, travel, controls, motion, onReady }: Omit<Props, 'active'>) {
  const body = useRef<T.Group>(null!)
  const ground = useRef<T.Group>(null!)
  const orbit = useRef<T.Group>(null!)
  const date = useRef<T.Group>(null!)
  const [state] = useState<Movement>(() => ({
    x: 0,
    y: 0,
    reaction: 0,
    time: 0,
    motion,
    behavior: controls.behavior ?? new LimyBehavior(),
  }))
  const [physics] = useState({ y: 0, v: 0, frames: 0, slow: 0, limited: compact })
  const setDpr = useThree((s) => s.setDpr)
  useEffect(() => {
    state.motion = motion
  }, [motion, state])
  useFrame(({ camera }, dt) => {
    if (++physics.frames === 2) onReady()
    if (!physics.limited && physics.frames > 60) {
      physics.slow = Math.max(0, physics.slow + (dt > 0.027 ? 1 : -0.5))
      if (physics.slow > 32) {
        setDpr(1)
        physics.limited = true
      }
    }
    const delta = Math.min(0.041, dt)
    const progress = controls.scroll
    state.time = motion ? state.time + delta : 0
    const t = state.time
    const b = state.behavior
    if (motion) b.sample(delta)
    state.x = motion ? damp(state.x, controls.x * b.gaze, 5, delta) : 0
    state.y = motion ? damp(state.y, controls.y * b.gaze, 5, delta) : 0
    if (controls.bounce > 0 || b.jumping) {
      physics.v = 6.7
      controls.bounce = 0
    }
    physics.v += (-99 * physics.y - 9.7 * physics.v) * delta
    physics.y += physics.v * delta
    state.reaction = physics.y * 2.2
    const hover = travel
      ? 0
      : 0.066 * Math.sin(1.8 * t) * (1 - 0.33 * b.sleep) + 0.09 * b.step - 0.098 * b.press
    body.current.position.set(travel ? 0.424 : 0, hover + physics.y + (travel ? 0.086 : 0.03), 0)
    body.current.rotation.set(
      (travel ? 0.1 : 0) - 0.047 * state.y,
      (travel ? 0.28 : -0.317) + state.x * 0.084 + 0.029 * Math.sin(1.07 * t),
      (travel ? 0 : -0.049) + 0.021 * Math.sin(1.81 * t) + physics.y * 0.09 + b.dance * 0.085,
    )
    body.current.scale.y = 1 + Math.min(physics.y, 0) * 0.49
    ground.current.scale.set(1 - hover * 0.34 - physics.y * 0.26, 1 + hover * 0.71 + physics.y * 0.37, 1)
    ground.current.position.x = body.current.rotation.z * 0.27
    const retreat = Math.min(1, progress * 1.61)
    orbit.current.scale.setScalar(Math.max(0.00001, 1 - retreat ** 1.4))
    orbit.current.position.x = -retreat * 0.72
    orbit.current.position.y = retreat * 2.47
    orbit.current.rotation.y = progress * 0.68
    if (date.current) {
      const weight = 1 - progress
      date.current.position.set(
        (2.63 + 0.074 * state.x) * weight,
        (2.274 + 0.087 * Math.cos(t * 1.67) + state.y * 0.044) * weight,
        0.2 + progress * 2.35 + b.pageHover * weight * 0.324,
      )
      date.current.rotation.set(
        0.178 * weight,
        (-0.304 + 0.122 * Math.sin(t * 1.3) + 0.117 * state.x) * weight +
          Math.sin(progress * Math.PI) * 0.951,
        (-0.219 + 0.054 * Math.sin(t) + b.pageHover * 0.088) * weight,
      )
      date.current.scale.setScalar(1.34 + progress ** 2 * 3.76)
    }
    camera.position.z = 14 - progress * 0.8
  }, -1)
  return (
    <>
      <primitive attach="environment" object={env} />
      <hemisphereLight intensity={1.28} color="#fffcf4" groundColor="#ffdac5" />
      <directionalLight
        castShadow
        position={[-3, 7, 4.3]}
        intensity={1.63}
        color="#fff9ed"
        shadow-mapSize-width={compact ? 512 : 1024}
        shadow-mapSize-height={compact ? 512 : 1024}
        shadow-radius={5.4}
        shadow-bias={-0.00065}
        shadow-normalBias={0.021}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={2}
        shadow-camera-far={17}
      />
      <directionalLight position={[3, 4, -4]} intensity={1.38} color="#fff5dc" />
      <group ref={orbit}>
        <group ref={ground}>
          <Shade color="#693509" opacity={0.19} scale={[5.7, 0.8, 1]} position={[0, -2.893, 0]} />
          <Shade color="#794614" opacity={0.115} scale={[3.39, 0.38, 1]} position={[0.204, -2.851, 0]} />
        </group>
        <group ref={body}>
          <Limy state={state} travel={travel} />
          {travel && (
            <group position={[-2.16, -1.581, 0.353]} rotation={[0.06, 0.21, -0.045]} scale={1.52}>
              <Suitcase />
            </group>
          )}
        </group>
        <Drifter prop="star" state={state} size={1.04} rot={[0.22, 0.33, 0.25]} at={[-2.438, 2.264, -0.38]}>
          <Star behavior={state.behavior} />
        </Drifter>
        <Drifter bubble="high" state={state} size={0.49} rot={[0, 0, 0]} at={[-1.615, 3.035, -0.28]}>
          <Bubble />
        </Drifter>
        <Drifter bubble="left" state={state} size={0.694} rot={[0.2, 0, 0.11]} at={[-3.43, 0.18, 0.86]}>
          <Bubble />
        </Drifter>
        {!travel && (
          <>
            <Drifter
              prop="drink"
              state={state}
              size={1.32}
              rot={[0.18, -0.25, -0.2]}
              at={[3.04, -1.708, 1.01]}
            >
              <Drink state={state} />
            </Drifter>
            <Drifter bubble="right" state={state} size={0.402} rot={[0.1, 0, 0]} at={[3.452, 0.284, -0.48]}>
              <Bubble />
            </Drifter>
            <Drifter bubble="low" state={state} size={0.32} rot={[0.1, 0, 0]} at={[-2.97, -2.202, 1]}>
              <Bubble />
            </Drifter>
          </>
        )}
      </group>
      {!travel && (
        <group ref={date}>
          <Calendar day={day} behavior={state.behavior} />
        </group>
      )}
    </>
  )
})

export default function Studio(props: Props) {
  return (
    <Canvas
      flat
      style={{ pointerEvents: 'none' }}
      shadows={{ enabled: true, type: T.PCFShadowMap }}
      dpr={[compact ? 1 : 1.35, compact ? 1.4 : 2]}
      camera={{ position: [0, 0, 14], fov: 30.82, near: 0.1, far: 45 }}
      frameloop={props.active && props.motion ? 'always' : 'demand'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ scene, gl }) => {
        scene.environmentIntensity = 0.46
        gl.toneMapping = T.NeutralToneMapping
        gl.toneMappingExposure = 1.06
      }}
    >
      <World
        day={props.day}
        travel={props.travel}
        controls={props.controls}
        motion={props.motion}
        onReady={props.onReady}
      />
    </Canvas>
  )
}

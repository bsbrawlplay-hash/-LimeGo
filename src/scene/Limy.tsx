import { useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { Face, type Movement } from './Face'
import { Floatie, Oval, peel, Shade, Tube } from './toy'
import { Sneaker } from './Sneaker'

function Victory() {
  return (
    <group rotation={[-0.22, -0.35, -0.18]}>
      <Oval material={peel} scale={[0.292, 0.323, 0.22]} />
      <Tube
        pts={[
          [-0.109, 0.157, 0],
          [-0.204, 0.405, -0.004],
          [-0.273, 0.588, 0.054],
        ]}
        r={[0.117, 0.11, 0.102]}
      />
      <Tube
        pts={[
          [0.108, 0.179, 0],
          [0.176, 0.393, 0.027],
          [0.222, 0.567, 0.067],
        ]}
        r={[0.11, 0.106, 0.1]}
      />
      <Tube
        pts={[
          [0.154, 0.077, 0.056],
          [0.217, 0.119, 0.176],
          [0.192, 0.057, 0.238],
        ]}
        r={[0.107, 0.109, 0.106]}
      />
      <Tube
        pts={[
          [0.211, -0.087, 0.063],
          [0.224, -0.063, 0.161],
          [0.166, -0.09, 0.221],
        ]}
        r={[0.099, 0.1, 0.097]}
      />
      <Tube
        pts={[
          [-0.18, -0.059, 0.079],
          [-0.14, 0.025, 0.21],
          [0.039, 0.092, 0.266],
        ]}
        r={[0.142, 0.128, 0.111]}
      />
    </group>
  )
}

function RelaxedHand() {
  return (
    <group rotation={[0.83, -0.15, 0.15]}>
      <Oval material={peel} scale={[0.358, 0.22, 0.308]} />
      {[-1, 0, 1].map((n) => (
        <Tube
          key={n}
          pts={[
            [0.164 * n, 0, 0.095],
            [0.181 * n, -0.021, 0.24],
            [0.19 * n, -0.078, 0.382 - 0.045 * n * n],
          ]}
          r={[0.121, 0.12, 0.105]}
        />
      ))}
      <Tube
        pts={[
          [0.178, 0.007, -0.062],
          [0.314, 0.019, 0.087],
          [0.341, -0.008, 0.171],
        ]}
        r={[0.143, 0.134, 0.12]}
      />
    </group>
  )
}

export const Limy = memo(function Limy({ state, travel }: { state: Movement; travel: boolean }) {
  const head = useRef<Group>(null!)
  const leg = useRef<Group>(null!)
  const left = useRef<Group>(null!)
  const ring = useRef<Group>(null!)
  const rider = useRef<Group>(null!)
  const arm = useRef<Group>(null!)
  useFrame(() => {
    const { time: t, x, y, reaction: r, behavior: b } = state
    head.current.rotation.set(
      -0.06 - 0.049 * y - 0.12 * r + 0.17 * b.sleep + 0.031 * b.step,
      x * 0.052,
      0.097 + 0.025 * Math.sin(1.45 * t) + r * 0.18 + 0.118 * b.sleep - 0.074 * b.dance,
    )
    head.current.scale.y = 1 + 0.012 * Math.sin(t * 2.41)
    if (!travel) {
      const sway = 0.014 * Math.sin(1.8 * t) - x * 0.027
      ring.current.rotation.z = sway
      ring.current.scale.set(1 + 0.045 * b.press, 1 - 0.181 * b.press, 1 + 0.035 * b.press)
      ring.current.position.y = -0.233 * b.press
      rider.current.position.y = 0.276 - 0.085 * b.press - 0.062 * b.sleep + 0.116 * b.step
      rider.current.rotation.z = sway * 0.65 - 0.057 * b.dance
      leg.current.rotation.x =
        0.051 * Math.sin(t * 2.3) - 0.29 * r - 0.29 * Math.max(0, b.kick) - 0.149 * Math.max(0, b.dance)
      left.current.rotation.x =
        -0.031 * Math.sin(t * 2.3) - 0.285 * Math.max(0, -b.kick) - 0.145 * Math.max(0, -b.dance)
      left.current.rotation.y = 0.052 * b.kick
    }
    arm.current.rotation.z =
      Math.sin(t * 2.09) * 0.043 +
      r * 0.385 +
      b.wave * 0.347 -
      0.26 * b.sleep +
      0.165 * b.dance +
      0.313 * b.lift
    arm.current.rotation.y = -0.52 * b.lift
  })
  return (
    <>
      {!travel && (
        <group ref={ring}>
          <Floatie />
        </group>
      )}
      <group ref={rider} position={[0, travel ? 0.01 : 0.276, 0]}>
        <group ref={head}>
          <Face state={state} />
        </group>
        <group position={[1.334, -0.422, 0.218]} ref={arm}>
          <Tube
            pts={[
              [0, 0, 0],
              [0.492, -0.055, 0.17],
              [0.831, 0.179, 0.305],
              [0.957, 0.656, 0.416],
            ]}
            r={[0.198, 0.17, 0.165, 0.176]}
          />
          <group position={[0.968, 0.763, 0.423]}>
            <Victory />
          </group>
        </group>
        {travel ? (
          <>
            <Tube
              pts={[
                [-1.25, -0.367, 0],
                [-1.83, -0.225, 0.15],
                [-2.188, -0.58, 0.433],
              ]}
              r={[0.18, 0.18, 0.17]}
            />
            <group position={[-2.21, -0.62, 0.4]}>
              <RelaxedHand />
            </group>
          </>
        ) : (
          <>
            <Tube
              pts={[
                [-1.22, -0.361, 0.319],
                [-1.743, -0.624, 0.733],
                [-2.004, -0.72, 1.063],
                [-2.042, -0.928, 1.434],
              ]}
              r={[0.184, 0.162, 0.156, 0.195]}
            />
            <group position={[-2.028, -1.001, 1.48]}>
              <RelaxedHand />
            </group>
            <Shade
              position={[-2.057, -1.13, 1.539]}
              scale={[0.99, 0.85, 1]}
              rotation={[-0.79, 0, 0.33]}
              opacity={0.45}
            />
          </>
        )}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.676, -1.145, travel ? 0.045 : 0.86]} ref={s === 1 ? leg : left}>
            {travel ? (
              <>
                <Tube
                  pts={[
                    [0, 0, 0],
                    [s * 0.047, -0.547, -0.058],
                    [s * 0.183, -1.088, 0],
                  ]}
                  r={[0.188, 0.149, 0.193]}
                />
                <group position={[s * 0.187, -1.195, 0.172]} rotation={[0.066, s * 0.429, 0]}>
                  <Sneaker />
                </group>
              </>
            ) : (
              <>
                <Tube
                  pts={[
                    [0, 0, 0],
                    [s * 0.119, 0.202, 0.576],
                    [s * 0.227, 0.281, 0.912],
                    [s * 0.294, 0.244, 1.513],
                  ]}
                  r={[0.198, 0.185, 0.172, 0.206]}
                />
                <group
                  position={[s * 0.319, -0.058 - 0.189 * s, 1.718]}
                  rotation={[-0.26 + 0.226 * s, s * 0.216 - 0.59, 0.204 * s]}
                >
                  <Sneaker />
                </group>
                <Shade
                  position={[s * 0.36, -0.296, 1.562]}
                  scale={[1.22, 0.977, 1]}
                  rotation={[-0.889, 0, 0]}
                  opacity={0.54}
                />
              </>
            )}
          </group>
        ))}
      </group>
    </>
  )
})

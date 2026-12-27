import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { LimyBehavior } from './behavior'
import type { Movement } from './Face'
import { circle, swash, dateDigits } from './day'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

const { PI, cos, sin } = Math
const tau = 2 * PI
const V2 = THREE.Vector2
const V3 = THREE.Vector3
const Box = RoundedBoxGeometry
const Ring = THREE.TorusGeometry
type Part = [THREE.BufferGeometry, string]

function useAsset<T extends { dispose(): void }>(make: () => T) {
  const [asset] = useState(make)
  useEffect(() => () => asset.dispose(), [asset])
  return asset
}

// Pack the small, differently coloured parts with one finish into a single draw.
function batch(parts: Part[]) {
  return mergeGeometries(
    parts.map(([source, paint]) => {
      const geo = source.index ? source.toNonIndexed() : source
      const tint = new THREE.Color(paint)
      const colors = new Float32Array(geo.getAttribute('position').count * 3)
      for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
      geo.deleteAttribute('uv')
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      return geo
    }),
  )
}

function print(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Independently control the rounding in the paper plane and the bevel thickness.
function slab(width: number, height: number, depth: number, radius: number, bevel: number) {
  const x = width / 2 - bevel,
    y = height / 2 - bevel,
    r = radius - bevel
  const path = new THREE.Shape()
  path.absarc(x - r, y - r, r, 0, PI / 2)
  path.absarc(r - x, y - r, r, PI / 2, PI)
  path.absarc(r - x, r - y, r, PI, PI * 1.5)
  path.absarc(x - r, r - y, r, PI * 1.5, tau)
  path.closePath()
  const sheet = new THREE.ExtrudeGeometry(path, {
    depth: depth - 2 * bevel,
    curveSegments: 5,
    bevelSegments: 4,
    bevelSize: bevel,
    bevelThickness: bevel,
  })
  sheet.deleteAttribute('normal')
  sheet.deleteAttribute('uv')
  const smooth = mergeVertices(sheet)
  smooth.computeVertexNormals()
  return smooth.translate(0, 0, bevel - depth / 2)
}

function dateStamp(day: number) {
  return print(768, 480, (c) => {
    c.strokeStyle = '#ff6226'
    c.lineCap = 'round'
    c.lineWidth = 15
    c.stroke(new Path2D(circle))
    c.lineWidth = 6
    c.stroke(new Path2D(swash))
    c.fillStyle = '#123c29'
    for (const { x, d } of dateDigits(day)) {
      c.save()
      c.translate(x, 104)
      c.fill(new Path2D(d), 'evenodd')
      c.restore()
    }
  })
}

function calendarPages() {
  const layers: Part[] = [
    [slab(0.999, 0.858, 0.069, 0.105, 0.022).translate(0, -0.071, -0.065), '#f65317'],
    [slab(0.986, 0.831, 0.107, 0.102, 0.017).translate(0, -0.066, 0.018), '#f6e3c9'],
    [slab(0.984, 0.825, 0.031, 0.101, 0.013).translate(0, -0.063, 0.079), '#f6f9fb'],
    [slab(1, 0.244, 0.22, 0.075, 0.029).translate(0, 0.244, 0), '#ff541b'],
  ]
  for (const x of [-0.266, 0.266]) {
    layers.push(
      [new THREE.CircleGeometry(0.054, 32).translate(x, 0.232, 0.111), '#923410'],
      [new Ring(0.051, 0.009, 8, 32).translate(x, 0.232, 0.112), '#ee4212'],
    )
  }
  return batch(layers)
}

function Page({ day, behavior }: { day: number; behavior?: LimyBehavior }) {
  const page = useRef<THREE.Group>(null!)
  const printLayer = useRef<THREE.Mesh>(null!)
  const paper = useAsset(() => slab(0.976, 0.584, 0.012, 0.069, 0.005))
  const stamp = useAsset(() => dateStamp(day))
  useFrame(() => {
    if (!behavior) return
    page.current.rotation.x = -(Math.PI * 0.98 * behavior.page + 0.092 * behavior.pageHover)
    // The sheet turns away from the viewer over the binding and resets
    // edge-on as the new page appears beneath it.
    printLayer.current.visible = behavior.page < 0.93
  })
  return (
    <group ref={page} position={[0, 0.122, 0.099]}>
      <mesh geometry={paper} position-y={-0.293} castShadow receiveShadow>
        <meshStandardMaterial color="#f6f9fb" roughness={0.48} />
      </mesh>
      <mesh ref={printLayer} position={[0, -0.295, 0.011]}>
        <planeGeometry args={[0.877, 0.548]} />
        <meshStandardMaterial map={stamp} transparent depthWrite={false} roughness={0.66} />
      </mesh>
    </group>
  )
}

export function Calendar({
  day = new Date().getDate(),
  behavior,
}: { day?: number; behavior?: LimyBehavior } = {}) {
  const body = useAsset(calendarPages)
  const rings = useAsset(() =>
    batch(
      [-0.266, 0.266].map(
        (x) => [new Ring(0.143, 0.031, 14, 48).rotateY(PI / 2).translate(x, 0.321, 0), '#faf7e8'] as Part,
      ),
    ),
  )
  return (
    <group>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.48} />
      </mesh>
      <Page key={day} day={day} behavior={behavior} />
      <mesh geometry={rings} castShadow>
        <meshStandardMaterial vertexColors metalness={0.72} roughness={0.23} />
      </mesh>
    </group>
  )
}

// Build one smooth inflated surface from a rounded tip-to-valley Bézier profile.
// The poles are nearly spherical. Each arm gets progressively thinner at the tip.
function starCushion() {
  const edge: THREE.Vector2[] = []
  const shoulder = new THREE.CubicBezierCurve(
    new V2(0, 0.514),
    new V2(0.145, 0.514),
    new V2(0.122, 0.311),
    new V2(0.19, 0.262),
  )
  for (let lobe = 0; lobe < 5; lobe++) {
    for (let i = -12; i < 12; i++) {
      const p = shoulder.getPoint(Math.abs(i / 12))
      if (i < 0) p.x *= -1
      edge.push(p.rotateAround(new V2(), (-lobe * tau) / 5))
    }
  }
  const steps = 28,
    n = edge.length
  const positions: number[] = [0, 0, 0.188]
  const faces: number[] = []
  const end = 1 + (steps - 1) * n
  for (let row = 1; row < steps; row++) {
    const angle = (PI * row) / steps
    const scale = sin(angle),
      blend = scale * scale
    edge.forEach((p, i) => {
      const length = p.length()
      const radial = scale * (blend + ((1 - blend) * 0.335) / length)
      const depth = 0.188 * cos(angle) * (1 - 0.43 * blend * blend * (length - 0.325))
      positions.push(p.x * radial, p.y * radial, depth)
      const a = 1 + n * (row - 1) + i,
        b = i === n - 1 ? a + 1 - n : a + 1
      if (row === 1) faces.push(0, b, a)
      if (row === steps - 1) faces.push(a, b, end)
      else faces.push(a, b, a + n, b, b + n, a + n)
    })
  }
  positions.push(0, 0, -0.188)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo.center()
}

const starShape = starCushion()
export function Star({ behavior }: { behavior?: LimyBehavior } = {}) {
  const shine = useRef<THREE.MeshPhysicalMaterial>(null!)
  useFrame(() => {
    if (!behavior) return
    shine.current.emissiveIntensity =
      behavior.starHover * 0.28 + Math.max(0, 1 - (performance.now() - behavior.starAt) / 410) * 0.62
  })
  return (
    <mesh geometry={starShape} castShadow>
      <meshPhysicalMaterial
        ref={shine}
        emissive="#ffbc00"
        emissiveIntensity={0}
        color="#ffbf0a"
        roughness={0.32}
        clearcoat={0.25}
        clearcoatRoughness={0.18}
      />
    </mesh>
  )
}

function citrus() {
  return print(256, 256, (c) => {
    c.translate(128, 128)
    c.fillStyle = '#ff8a12'
    c.fillRect(-128, -128, 256, 256)
    c.fillStyle = '#ffefad'
    c.beginPath()
    c.arc(0, 0, 117, 0, tau)
    c.fill()
    const flesh = new Path2D('M18 -5L92 -31Q105 -34 107 -23Q112 0 107 20Q105 31 94 29L18 6Q6 0 18 -5')
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? '#ffa318' : '#ff8e0a'
      c.fill(flesh)
      c.fillStyle = '#ffca56'
      c.fill(new Path2D('M29 0L102 -16Q110 -14 103 -5Z'))
      c.rotate(tau / 9)
    }
  })
}

function strawShape() {
  const bend = new THREE.CatmullRomCurve3([
    new V3(-0.06, -0.03, -0.07),
    new V3(-0.185, 0.49, -0.07),
    new V3(-0.222, 0.552, -0.07),
    new V3(-0.263, 0.57, -0.07),
    new V3(-0.485, 0.632, -0.07),
  ])
  return new THREE.TubeGeometry(bend, 44, 0.031, 14, false)
}

function parasolShape() {
  const parts: Part[] = [
    [new THREE.CylinderGeometry(0.012, 0.012, 0.68, 10).translate(0, -0.34, 0), '#b27748'],
    [new THREE.SphereGeometry(0.03, 12, 8), '#ffecad'],
  ]
  // Pleat each fabric panel between a pair of ribs. The scallops are in the mesh.
  const ribs = 10,
    rows = 4,
    cols = 8
  for (let rib = 0; rib < ribs; rib++) {
    const positions: number[] = [],
      faces: number[] = []
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const s = i / rows,
          fold = sin((PI * j) / cols),
          angle = (tau * (rib + j / cols)) / ribs
        const radius = 0.274 * s * (1 + 0.06 * fold)
        const y = -0.115 * s - 0.024 * fold * s * s + 0.019 * sin(PI * s)
        positions.push(radius * sin(angle), y, radius * cos(angle))
        if (i < rows && j < cols) {
          const a = i * (cols + 1) + j,
            b = a + 1
          faces.push(a, a + cols + 1, b, b, a + cols + 1, b + cols + 1)
        }
      }
    }
    const panel = new THREE.BufferGeometry()
    panel.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    panel.setIndex(faces)
    panel.computeVertexNormals()
    parts.push([panel, rib % 2 ? '#ff3157' : '#ffca73'])
  }
  return batch(parts)
}

function lathe(points: number[][], segments = 48) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new V2(r, y)),
    segments,
  )
}

function punch() {
  const liquid = lathe([
    [0, -0.662],
    [0.177, -0.662],
    [0.196, -0.65],
    [0.204, -0.607],
    [0.22, -0.43],
    [0.233, -0.27],
    [0.263, -0.073],
    [0.281, 0.089],
    [0.274, 0.096],
    [0.263, 0.087],
    [0, 0.087],
  ])
  const color = new THREE.Color(),
    orange = new THREE.Color('#ff6310'),
    mango = new THREE.Color('#ffbf16')
  const berry = new THREE.Color('#ff214a')
  const gradient = new Float32Array(liquid.attributes.position.count * 3)
  for (let i = 0; i < liquid.attributes.position.count; i++) {
    const y = liquid.attributes.position.getY(i)
    if (y < -0.24) color.lerpColors(berry, orange, (y + 0.662) / 0.422)
    else color.lerpColors(orange, mango, (y + 0.24) / 0.338)
    color.toArray(gradient, 3 * i)
  }
  liquid.setAttribute('color', new THREE.BufferAttribute(gradient, 3))
  return liquid
}

function iceCubes() {
  return batch([
    [
      new Box(0.19, 0.18, 0.19, 3, 0.04).rotateY(0.3).rotateZ(-0.3).translate(-0.062, 0.126, 0.083),
      '#ffd38c',
    ],
    [
      new Box(0.16, 0.17, 0.18, 3, 0.04).rotateX(0.35).rotateZ(0.39).translate(0.118, 0.131, 0.024),
      '#d3f4ff',
    ],
    [
      new Box(0.16, 0.18, 0.14, 3, 0.04).rotateX(-0.22).rotateZ(0.12).translate(-0.139, 0.12, -0.08),
      '#fff7d9',
    ],
  ])
}

function tumbler() {
  const parts: Part[] = [
    [
      lathe(
        [
          [0, -0.735],
          [0.193, -0.735],
          [0.218, -0.731],
          [0.226, -0.72],
          [0.233, -0.65],
          [0.239, -0.58],
          [0.248, -0.48],
          [0.275, -0.17],
          [0.296, 0.071],
          [0.3, 0.12],
          [0.303, 0.154],
          [0.302, 0.166],
          [0.295, 0.169],
          [0.291, 0.164],
          [0.284, 0.09],
          [0.211, -0.65],
          [0.19, -0.667],
          [0, -0.667],
        ],
        80,
      ),
      '#aedeec',
    ],
    [new Ring(0.296, 0.012, 8, 48).rotateX(PI / 2).translate(0, 0.164, 0), '#b6deed'],
    [new Ring(0.209, 0.018, 8, 48).rotateX(PI / 2).translate(0, -0.718, 0), '#86c5d6'],
  ]
  const geo = batch(parts)
  // Bake two narrow strip reflections into the glass, leaving the centre clear.
  const { color, position } = geo.attributes
  const rgba = new Float32Array(position.count * 4)
  const smooth = THREE.MathUtils.smoothstep
  const tint = new THREE.Color(),
    white = new THREE.Color(1, 1, 1)
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i),
      x = position.getX(i),
      z = position.getZ(i)
    const angle = Math.atan2(x, z)
    const left = 1 - smooth(Math.abs(angle + 0.7), 0.022, 0.119)
    const right = 1 - smooth(Math.abs(angle - 1.08), 0.015, 0.089)
    const light = (left + 0.52 * right) * smooth(y, -0.61, -0.25) * (1 - smooth(y, 0.087, 0.13))
    tint.fromBufferAttribute(color, i).lerp(white, light)
    tint.toArray(rgba, i * 4)
    rgba[i * 4 + 3] = y > 0.15 || y < -0.646 ? 0.38 : 0.12 + light * 0.62
  }
  geo.setAttribute('color', new THREE.BufferAttribute(rgba, 4))
  return geo
}

function condensation() {
  const parts: Part[] = []
  for (let i = 0; i < 32; i++) {
    const y = 0.035 - ((i * 0.2531) % 0.654)
    const a = 2.4 * i
    const r = 0.289 + 0.087 * y
    const drop = new THREE.SphereGeometry(0.005 + (0.013 * (sin(i * 7) + 1)) / 2, 8, 6)
    parts.push([drop.translate(sin(a) * r, y, cos(a) * r), '#ffedb9'])
  }
  return batch(parts)
}

export function Drink({ state }: { state?: Movement } = {}) {
  const canopy = useRef<THREE.Mesh>(null!)
  const iceLayer = useRef<THREE.Mesh>(null!)
  useFrame(() => {
    if (!state) return
    const { time: t, behavior: b } = state
    const click = (performance.now() - b.drinkAt) / 1000
    const pulse = click < 1 ? Math.sin(click * 20) * Math.exp(-4 * click) : 0
    const ripple = 0.011 * Math.sin(1.8 * t) + b.drinkHover * 0.029 * Math.sin(5.3 * t) + pulse * 0.138
    canopy.current.rotation.z = -0.26 + ripple * 1.65
    canopy.current.rotation.y = 0.1 + 0.086 * Math.sin(1.38 * t) + 0.465 * b.drinkHover
    iceLayer.current.position.y = 0.016 * Math.sin(t * 2.68) + 0.078 * ripple
    iceLayer.current.rotation.y = 0.09 * Math.sin(t * 1.3) + 0.35 * ripple
    iceLayer.current.rotation.z = ripple
    // Tilt only the free surface, fading the displacement down the glass.
    const positions = drink.attributes.position
    const original = rest
    for (let i = 0; i < positions.count; i++) {
      const y = original[i * 3 + 1]
      if (y <= -0.073) continue
      positions.setY(i, y + positions.getX(i) * ripple + positions.getZ(i) * 0.014 * Math.sin(t * 2.1))
    }
    positions.needsUpdate = true
  })
  const umbrella = useAsset(parasolShape)
  const straw = useAsset(strawShape)
  const fruit = useAsset(citrus)
  const drink = useAsset(punch)
  const [rest] = useState(() => drink.attributes.position.array.slice())
  const ice = useAsset(iceCubes)
  const glass = useAsset(tumbler)
  const drops = useAsset(condensation)
  const stripes = useAsset(() =>
    print(512, 128, (c) => {
      c.fillStyle = '#fffef6'
      c.fillRect(0, 0, 512, 128)
      c.fillStyle = '#fa3044'
      c.transform(1, 0, 0.5, 1, 0, 0)
      for (let x = -64; x < 512; x += 64) c.fillRect(x, 0, 32, 128)
    }),
  )
  return (
    <group>
      <mesh ref={canopy} geometry={umbrella} position={[0.207, 0.709, -0.058]} rotation={[0.1, 0.1, -0.26]}>
        <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.57} />
      </mesh>
      <mesh geometry={straw}>
        <meshStandardMaterial map={stripes} side={THREE.DoubleSide} roughness={0.31} />
      </mesh>
      <group position={[-0.246, 0.201, 0.142]} rotation={[0.12, -0.43, -0.25]}>
        <mesh rotation-x={PI / 2}>
          <cylinderGeometry args={[0.175, 0.175, 0.062, 40]} />
          <meshStandardMaterial color="#ff740e" roughness={0.45} />
        </mesh>
        <mesh position-z={0.032}>
          <circleGeometry args={[0.175, 40]} />
          <meshStandardMaterial map={fruit} roughness={0.29} />
        </mesh>
      </group>
      <mesh geometry={drink}>
        <meshStandardMaterial vertexColors roughness={0.3} />
      </mesh>
      <mesh ref={iceLayer} geometry={ice} renderOrder={1}>
        <meshStandardMaterial vertexColors transparent opacity={0.77} roughness={0.17} />
      </mesh>
      <mesh geometry={glass} renderOrder={2}>
        <meshPhysicalMaterial
          vertexColors
          transparent
          depthWrite={false}
          roughness={0.105}
          clearcoat={1}
          clearcoatRoughness={0.14}
        />
      </mesh>
      <mesh geometry={drops} renderOrder={3}>
        <meshStandardMaterial vertexColors transparent opacity={0.53} depthWrite={false} roughness={0.16} />
      </mesh>
    </group>
  )
}

function shell() {
  const parts: Part[] = [
    [slab(0.973, 1, 0.105, 0.124, 0.017).translate(0, -0.134, 0), '#0e473f'],
    [slab(0.986, 1.012, 0.18, 0.135, 0.05).translate(0, -0.134, -0.122), '#22adc7'],
    [slab(1, 1.026, 0.181, 0.141, 0.05).translate(0, -0.134, 0.122), '#49ceef'],
    [new Box(0.466, 0.088, 0.12, 3, 0.035).translate(0, 0.723, -0.114), '#15483e'],
    [new Box(0.466, 0.057, 0.109, 2, 0.028).translate(0, 0.375, -0.114), '#145352'],
  ]
  for (const x of [-0.337, -0.169, 0, 0.169, 0.337]) {
    parts.push([new Box(0.062, 0.774, 0.048, 3, 0.024).translate(x, -0.134, 0.212), '#58d5f3'])
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.114, 0.114]) {
      const tire = new THREE.CylinderGeometry(0.071, 0.071, 0.068, 22).rotateX(PI / 2)
      const cap = new THREE.CylinderGeometry(0.035, 0.035, 0.073, 22).rotateX(PI / 2)
      parts.push(
        [new Box(0.14, 0.1, 0.086, 2, 0.03).translate(side * 0.338, -0.632, z), '#132f29'],
        [tire.translate(side * 0.338, -0.699, z), '#173733'],
        [cap.translate(side * 0.338, -0.699, z), '#ffab2c'],
      )
    }
  }
  parts.push([
    new Box(0.033, 0.172, 0.08, 2, 0.015).rotateX(-0.23).translate(0.498, 0.026, 0.012),
    '#ff641e',
  ])
  return batch(parts)
}

function postcards() {
  return print(512, 512, (c) => {
    c.save()
    c.translate(178, 164)
    c.rotate(-0.24)
    c.fillStyle = '#fffdf4'
    c.beginPath()
    c.roundRect(-127, -110, 254, 220, 24)
    c.fill()
    c.fillStyle = '#ff7139'
    c.beginPath()
    c.roundRect(-112, -95, 224, 190, 12)
    c.fill()
    c.clip()
    c.fillStyle = '#ffe67c'
    c.beginPath()
    c.arc(41, -13, 52, 0, tau)
    c.fill()
    c.fillStyle = '#ffa767'
    c.fillRect(-112, 10, 224, 91)
    c.fillStyle = '#153c2e'
    c.fill(new Path2D('M-132 57 Q-65 23 111 82 L119 119H-144Z M-41 61Q-38 19 -53 -33Q-25 -10 -21 61Z'))
    c.translate(-51, -30)
    for (const angle of [-1, -0.2, 0.75, 2.43, 3.22, 4.12]) {
      c.save()
      c.rotate(angle)
      c.fill(new Path2D('M0 0Q24 -39 66 0Q37 -10 0 9Z'))
      c.restore()
    }
    c.restore()

    c.save()
    c.translate(355, 332)
    c.rotate(0.26)
    c.fillStyle = '#fffcf0'
    c.beginPath()
    c.arc(0, 0, 126, 0, tau)
    c.fill()
    c.fillStyle = '#154738'
    c.beginPath()
    c.arc(0, 0, 112, 0, tau)
    c.fill()
    c.rotate(-0.84)
    c.fillStyle = '#c1fa4c'
    c.fill(
      new Path2D(
        'M0 -94Q17 -93 16 -47L14 -29L86 18V38L14 19L10 58L37 74V88L0 80L-37 88V74L-10 58L-14 19L-86 38V18L-14 -29L-16 -47Q-17 -93 0 -94Z',
      ),
    )
    c.restore()
  })
}

export function Suitcase() {
  const caseBody = useAsset(shell)
  const stickers = useAsset(postcards)
  const handle = useAsset(() =>
    batch(
      [-0.185, 0.185].map(
        (x) => [new Box(0.062, 0.394, 0.068, 2, 0.02).translate(x, 0.538, -0.114), '#d9e4dc'] as Part,
      ),
    ),
  )
  return (
    <group>
      <mesh geometry={caseBody} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.37} />
      </mesh>
      <mesh geometry={handle} castShadow>
        <meshStandardMaterial vertexColors roughness={0.24} metalness={0.82} />
      </mesh>
      <mesh position={[0, -0.134, 0.242]}>
        <planeGeometry args={[0.893, 0.893]} />
        <meshStandardMaterial map={stickers} roughness={0.47} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

// Cheap thin-film approximation and two reflected softboxes in view space.
// The centre remains clear, so a bubble can pass in front of other objects.
const bubbleVertex = `
  varying vec3 vEye;
  varying vec3 vSurface;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    vEye = -mv.xyz;
    vSurface = normalMatrix * normal;
    gl_Position = projectionMatrix * mv;
  }
`

const bubbleFragment = `
  varying vec3 vEye;
  varying vec3 vSurface;
  void main() {
    vec3 eye = normalize(vEye);
    vec3 n = normalize(vSurface);
    vec3 right = normalize(cross(vec3(0., 1., 0.), eye));
    vec2 p = vec2(dot(n, right), dot(n, cross(eye, right)));
    float fresnel = 1. - max(dot(n,eye),0.);
    float radius = length(p);
    float interference = 0.5 + 0.5 * sin(9. * fresnel + 2.9 * p.y - 1.7 * p.x);
    vec3 colour = mix(vec3(.048,.62,.9), vec3(.94,.45,.73), interference);
    colour = mix(colour, vec3(.03,.5,.94), smoothstep(.36,.8,p.y - p.x));
    colour = mix(colour, vec3(.03,.54,.68), smoothstep(.84,.98,fresnel));
    float opacity = .055 + .67 * pow(fresnel,1.17);
    float shine = 1. - smoothstep(.025,.145,abs(radius-.75));
    shine *= smoothstep(.52,.94,dot(p, vec2(-.89,.99)));
    shine += 1. - smoothstep(.05,.064, length(p - vec2(-.06,.57)));
    shine += (1.-smoothstep(.015,.074,abs(radius-.872))) * smoothstep(.59,1.04,dot(p,vec2(.83,-.9)));
    shine += .76 * (1.-smoothstep(.012,.03,abs(radius-.948)));
    colour = mix(colour,vec3(1.),clamp(shine*1.4,0.,1.));
    gl_FragColor = vec4(colour, clamp(opacity + shine, 0., 1.));
    #include <colorspace_fragment>
  }
`

export function Bubble() {
  return (
    <mesh renderOrder={4}>
      <sphereGeometry args={[0.5, 36, 24]} />
      <shaderMaterial
        vertexShader={bubbleVertex}
        fragmentShader={bubbleFragment}
        transparent
        depthWrite={false}
      />
    </mesh>
  )
}

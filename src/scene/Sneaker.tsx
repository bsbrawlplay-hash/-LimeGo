import * as T from 'three'
import { pipe, type Point } from './geometry'

// Local +Z is the toe. All layers follow the same curved last. The shared
// vertex-coloured mesh is built once and moves with either ankle.
type Section = [width: number, heel: number, toe: number, front: number, back: number]
const milk = '#fffdf5',
  sand = '#e8dec9'
const sole = '#fff8e9',
  gum = '#e19954',
  forest = '#12694d',
  green = '#31bd70',
  lime = '#b3ed39',
  orange = '#ff6824'
const signed = (n: number, p: number) => Math.sign(n) * Math.abs(n) ** p
const ease = T.MathUtils.smoothstep
const lift = (z: number) =>
  0.119 * Math.max(0, (z - 0.32) / 0.655) ** 2 + 0.033 * Math.max(0, (-z - 0.36) / 0.28) ** 2
const last = ([w, back, front, a, b]: Section, angle: number): Point => {
  const v = signed(Math.cos(angle), 0.79)
  const z = back + (front - back) * (0.5 + 0.5 * v)
  const width = w * (1 + 0.064 * v - 0.087 * Math.exp(-(((z - 0.013) / 0.235) ** 2)))
  const x = width * signed(Math.sin(angle), 0.81)
  const y = T.MathUtils.lerp(b, a, 0.5 + 0.5 * v)
  return [x, y, z]
}

function makeShoe() {
  const vertices: number[] = [],
    colors: number[] = [],
    triangles: number[] = []
  function add(geo: T.BufferGeometry, tint: string, shade?: (p: T.Vector3) => number) {
    const attr = geo.getAttribute('position'),
      offset = vertices.length / 3
    const color = new T.Color(tint),
      point = new T.Vector3()
    for (let i = 0; i < attr.count; i++) {
      point.fromBufferAttribute(attr, i)
      const scale = shade?.(point) ?? 1
      vertices.push(point.x, point.y, point.z)
      colors.push(color.r * scale, color.g * scale, color.b * scale)
    }
    const idx = geo.getIndex()
    if (idx) for (let i = 0; i < idx.count; i++) triangles.push(offset + idx.getX(i))
    else for (let i = 0; i < attr.count; i++) triangles.push(offset + i)
    geo.dispose()
  }
  function shell(
    rows: number,
    n: number,
    position: (angle: number, t: number) => Point,
    c: string,
    shade?: (p: T.Vector3) => number,
  ) {
    const coords: number[] = [],
      faces: number[] = []
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        coords.push(...position((i * 2 * Math.PI) / n, j))
        if (j === 0) continue
        const a = (j - 1) * n + i,
          b = (j - 1) * n + ((i + 1) % n)
        faces.push(a, b, a + n, b, b + n, a + n)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geo.setIndex(faces)
    add(geo, c, shade)
  }
  function puff(p: Point, size: Point, c: string, rot: Point = [0, 0, 0], exponent = 0.85) {
    const geo = new T.SphereGeometry(1, 20, 14)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        signed(pos.getX(i), exponent),
        signed(pos.getY(i), exponent),
        signed(pos.getZ(i), exponent),
      )
    }
    geo
      .scale(...size)
      .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
      .translate(...p)
    add(geo, c)
  }
  function rope(path: Point[], r: number, c: string) {
    add(pipe(path, r, 14), c)
  }

  // Rounded foam wall and a narrow foxing groove just above the gum rubber.
  function layer(points: [number, number][], color: string) {
    shell(
      points.length,
      64,
      (a, j) => {
        const [h, s] = points[j]
        const [x, , z] = last([0.473 * s, 0.16 - 0.804 * s, 0.16 + 0.804 * s, 0, 0], a)
        return [x, h + lift(z), z]
      },
      color,
    )
  }
  layer(
    [
      [-0.39, 0],
      [-0.39, 0.899],
      [-0.385, 0.95],
      [-0.368, 0.975],
      [-0.348, 0.985],
      [-0.306, 0.98],
      [-0.299, 0.93],
    ],
    gum,
  )
  layer(
    [
      [-0.33, 0.935],
      [-0.33, 0.978],
      [-0.32, 1],
      [-0.304, 1.008],
      [-0.291, 0.994],
      [-0.283, 1.002],
      [-0.266, 1.009],
      [-0.19, 1.006],
      [-0.151, 0.99],
      [-0.137, 0.96],
      [-0.135, 0.85],
      [-0.135, 0],
    ],
    sole,
  )
  layer(
    [
      [-0.293, 0.987],
      [-0.291, 0.999],
      [-0.279, 0.999],
      [-0.276, 0.99],
    ],
    '#e7d6b5',
  )
  for (let j = 0; j < 8; j++) {
    const z = -0.461 + j * 0.177
    const width = 0.411 * Math.sqrt(1 - ((z - 0.16) / 0.771) ** 2)
    const slope = (lift(z + 0.02) - lift(z - 0.02)) / 0.04
    puff(
      [0, -0.383 + lift(z), z],
      [width, 0.046, 0.07],
      j === 2 || j === 5 ? '#ce783f' : gum,
      [-Math.atan(slope), 0, 0],
      0.53,
    )
  }

  // The upper rolls in at the toes and rises steeply into the instep.
  const upper: Section[] = [
    [0.424, -0.557, 0.881, -0.176, -0.18],
    [0.445, -0.589, 0.918, -0.105, -0.112],
    [0.453, -0.59, 0.931, -0.032, 0.013],
    [0.45, -0.583, 0.923, 0.04, 0.149],
    [0.438, -0.576, 0.889, 0.102, 0.239],
    [0.409, -0.567, 0.82, 0.157, 0.317],
    [0.38, -0.553, 0.712, 0.195, 0.359],
    [0.342, -0.537, 0.569, 0.22, 0.403],
    [0.324, -0.525, 0.432, 0.27, 0.43],
    [0.319, -0.533, 0.309, 0.355, 0.442],
    [0.311, -0.534, 0.203, 0.431, 0.451],
    [0.288, -0.52, 0.097, 0.455, 0.453],
    [0.21, -0.455, 0.013, 0.408, 0.401],
    [0.175, -0.409, -0.025, 0.23, 0.23],
  ]
  const outer = (a: number, i: number): Point => {
    const [x, y, z] = last(upper[i], a)
    return [x, y + lift(z) * (1 - ease(i, 1, 6)), z]
  }
  shell(upper.length, 64, outer, milk, (p) => 0.74 + 0.26 * ease(p.y, -0.16, 0.205))

  // Wrap the toe guard and the heel counter over the leather rather than
  // connecting flat badges to it. Edges taper back under the upper.
  function panel(front: boolean, extents: number[], color: string, thickness: number) {
    const geo = new T.PlaneGeometry(1, 1, 38, extents.length - 1)
    const attr = geo.attributes.position
    extents.forEach((range, j) => {
      for (let i = 0; i <= 38; i++) {
        const u = i / 19 - 1,
          angle = (front ? 0 : Math.PI) + u * range
        const [x, y, z] = outer(angle, j)
        const d = thickness * (1 - ease(Math.abs(u), 0.88, 1)) * (j === extents.length - 1 ? -0.4 : 1)
        attr.setXYZ(
          j * 39 + i,
          x + Math.sin(angle) * (d - 0.002),
          y + Math.max(0, d) * 0.45,
          z + Math.cos(angle) * (d - 0.002),
        )
      }
    })
    add(geo, color)
  }
  panel(true, [1.17, 1.16, 1.105, 1.009, 0.947, 0.792, 0.608, 0.383, 0.128], sand, 0.02)
  panel(
    false,
    [1.54, 1.535, 1.41, 1.236, 1.085, 0.998, 0.981, 1.01, 1.04, 1.133, 1.24, 1.395, 1.4],
    green,
    0.028,
  )

  const collar: Section[] = [
    [0.328, -0.56, 0.097, 0.336, 0.333],
    [0.353, -0.587, 0.119, 0.39, 0.405],
    [0.35, -0.588, 0.12, 0.464, 0.478],
    [0.328, -0.564, 0.104, 0.504, 0.508],
    [0.289, -0.536, 0.07, 0.526, 0.528],
    [0.248, -0.499, 0.032, 0.514, 0.514],
    [0.215, -0.465, 0.002, 0.461, 0.461],
    [0.205, -0.457, -0.011, 0.31, 0.31],
  ]
  shell(
    collar.length,
    52,
    (a, j) => {
      const [x, y, z] = last(collar[j], a)
      return [x, y - 0.07 * Math.sin(a) ** 2, z]
    },
    forest,
    (p) => 0.4 + 0.6 * ease(p.y, 0.33, 0.495),
  )
  rope(
    [
      [0, 0.292, -0.52],
      [0, 0.48, -0.609],
      [0, 0.588, -0.664],
      [0, 0.612, -0.595],
      [0, 0.487, -0.52],
    ],
    0.054,
    orange,
  )

  // Build the side appliqué on the last itself. Interpolate across the same
  // sections as the upper so the two leaves curve around both quarter panels.
  function sideX(y: number, z: number) {
    let prev: Point = [0, -0.3, z]
    for (let i = 0; i < upper.length; i++) {
      const [, rear, front] = upper[i]
      const cos = signed(T.MathUtils.clamp(((z - rear) / (front - rear)) * 2 - 1, -1, 1), 1 / 0.79)
      const p = outer(Math.acos(cos), i)
      if (y <= p[1])
        return T.MathUtils.lerp(prev[0], p[0], T.MathUtils.clamp((y - prev[1]) / (p[1] - prev[1]), 0, 1))
      prev = p
    }
    return prev[0]
  }
  for (const s of [-1, 1]) {
    function leaf(
      start: number,
      end: number,
      base: number,
      tip: number,
      curve: number,
      radius: number,
      c: string,
    ) {
      const geo = new T.SphereGeometry(1, 26, 16)
      const pos = geo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getZ(i) * 0.5 + 0.5
        const z = T.MathUtils.lerp(start, end, u)
        const y =
          T.MathUtils.lerp(base, tip, u) +
          curve * Math.sin(u * Math.PI) +
          pos.getY(i) * radius * (1.18 - u * 0.57)
        pos.setXYZ(i, s * (sideX(y, z) + 0.012 + u * 0.022 + 0.024 * pos.getX(i)), y, z)
      }
      add(geo, c)
    }
    leaf(0.196, -0.287, 0.002, 0.269, 0.045, 0.076, lime)
    leaf(0.165, -0.305, -0.022, 0.085, -0.02, 0.049, forest)
    puff([s * (sideX(0.011, 0.285) + 0.006), 0.011, 0.285], [0.026, 0.049, 0.05], orange)
    // Three small vent holes follow the curve at the top of the toe box.
    for (const [a, i] of [
      [1.087, 5],
      [1.305, 6],
      [1.257, 5],
    ]) {
      const [x, y, z] = outer(a, i)
      puff([s * (x + 0.001), y + 0.002, z + 0.001], [0.011, 0.017, 0.016], '#bea886', [
        0,
        -s * 0.45,
        s * 0.48,
      ])
    }
  }

  // In tongue space, t runs toward the toes and h is the normal offset.
  // The three laces bend past the tongue and tuck into the padded eye stays.
  const slope = 0.59
  function tongue(x: number, t: number, h: number): Point {
    return [
      x,
      0.373 - t * Math.sin(slope) + h * Math.cos(slope),
      0.256 + t * Math.cos(slope) + h * Math.sin(slope),
    ]
  }
  puff(tongue(0, -0.007, 0), [0.248, 0.086, 0.31], forest, [slope, 0, 0], 0.62)
  puff(tongue(0, -0.224, 0.077), [0.111, 0.019, 0.066], orange, [slope, 0, 0], 0.55)
  for (const s of [-1, 1]) {
    puff(tongue(0.232 * s, 0.043, -0.052), [0.076, 0.097, 0.257], sand, [slope, 0, 0], 0.68)
  }
  for (let i = 0; i < 3; i++) {
    const t = -0.101 + i * 0.151
    const lace: Point[] = []
    for (let j = 0; j <= 12; j++) {
      const u = j / 6 - 1
      lace.push(
        tongue(0.229 * u, t + 0.016 * u * (i === 1 ? -1 : 1), 0.111 - 0.04 * u * u - 0.075 * u ** 6),
      )
    }
    rope(lace, 0.039, milk)
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

const trainer = makeShoe()
const leather = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.53, side: T.DoubleSide })

export function Sneaker() {
  return <mesh castShadow receiveShadow geometry={trainer} material={leather} />
}

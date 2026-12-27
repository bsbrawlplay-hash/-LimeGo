import * as T from 'three'

export type Point = [number, number, number]

export const path = (pts: Point[]) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
export function pipe(pts: Point[], radius: number, segments = 26) {
  return new T.TubeGeometry(path(pts), segments, radius, 12)
}

/** Sweeps a tube with a varying cross section, including round end caps. */
export function limb(pts: Point[], radii: number[]) {
  const curve = path(pts)
  const n = 32,
    m = 18
  const { normals, binormals, tangents } = curve.computeFrenetFrames(n, false)
  const geo = new T.PlaneGeometry(1, 1, m, n + 12)
  const vs = geo.attributes.position
  for (let j = -6; j <= n + 6; ++j) {
    const y = T.MathUtils.clamp(j, 0, n)
    const a = ((j - y) * Math.PI) / 12
    const k = (y / n) * (radii.length - 1)
    const radius = T.MathUtils.lerp(radii[Math.floor(k)], radii[Math.ceil(k)], k % 1)
    const c = curve.getPointAt(y / n).addScaledVector(tangents[y], Math.sin(a) * radius)
    for (let i = 0; i <= m; ++i) {
      const u = (-i * Math.PI * 2) / m
      const v = c
        .clone()
        .addScaledVector(normals[y], Math.cos(u) * Math.cos(a) * radius)
        .addScaledVector(binormals[y], Math.sin(u) * Math.cos(a) * radius)
      vs.setXYZ((j + 6) * (m + 1) + i, v.x, v.y, v.z)
    }
  }
  geo.computeVertexNormals()
  return geo
}

export function surface(
  geo: T.BufferGeometry,
  deform: (p: T.Vector3, u: number, v: number, color: T.Color) => void,
) {
  const vs = geo.attributes.position,
    uv = geo.attributes.uv
  const colors = new Float32Array(vs.count * 3)
  for (let i = 0; i < vs.count; ++i) {
    const p = new T.Vector3().fromBufferAttribute(vs, i)
    const color = new T.Color()
    deform(p, uv.getX(i), uv.getY(i), color)
    vs.setXYZ(i, p.x, p.y, p.z)
    color.toArray(colors, i * 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

export function cushion(shape: T.Shape, depth: number, round: number) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelThickness: round,
    bevelSize: round,
    bevelSegments: 6,
    curveSegments: 16,
    steps: 1,
  })
  geo.translate(0, 0, -depth / 2)
  return geo
}

// Fixed seed keeps texture, dimple density, and seam placements consistent across renders.
export function citrusSkin() {
  let seed = 550
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#b3b3b3'
  ctx.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 35000; i++) {
    const x = random() * 1024,
      y = random() * 512,
      r = random() * 2.2 + 0.55
    const t = ctx.createRadialGradient(x, y, 0, x, y, r)
    t.addColorStop(0, random() > 0.75 ? '#666' : '#878787')
    t.addColorStop(0.75, '#bbbbbb')
    t.addColorStop(1, '#b3b3b300')
    ctx.fillStyle = t
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.wrapS = T.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

export function softSpot() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#fff')
  gradient.addColorStop(0.42, '#ffffff99')
  gradient.addColorStop(0.75, '#ffffff27')
  gradient.addColorStop(1, '#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}

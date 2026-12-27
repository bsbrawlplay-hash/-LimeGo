import { formatDuration } from '../events/domain.ts'
import type { summary } from './domain.ts'

// Only anonymous aggregate values are drawn. Free text never enters the export.
export async function downloadCard(stats: ReturnType<typeof summary>, period: string) {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const c = canvas.getContext('2d')
  if (!c) throw Error('Canvas unavailable')
  const paper = '#faf7ec',
    forest = '#153c2e',
    lime = '#c1fa4c',
    orange = '#ff7139',
    blue = '#83dcf5'
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = color
    c.fill()
  }
  const words = (s: string, x: number, y: number, size: number, color: string, maxWidth = 910) => {
    c.font = '800 ' + size + 'px "Bricolage Grotesque Variable", Arial, sans-serif'
    c.fillStyle = color
    c.fillText(s, x, y, maxWidth)
  }
  box(0, 0, 1080, 1350, 0, forest)
  box(52, 52, 976, 1246, 56, paper)
  words('freewhen.', 104, 157, 65, forest)
  words(period, 104, 265, 66, forest)
  box(99, 315, 882, 445, 49, lime)
  words(String(stats.count), 141, 612, 325, forest, 526)
  words('completed adventures', 149, 690, 49, forest)
  c.save()
  c.translate(815, 483)
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6)
    box(-10, 86, 20, 48, 10, orange)
  }
  box(-66, -66, 132, 132, 66, orange)
  c.restore()
  box(99, 794, 882, 170, 42, blue)
  words('Scheduled with friends', 140, 855, 39, forest)
  words(formatDuration(stats.together) || '0m', 140, 924, 70, forest)
  words('Top category', 112, 1054, 34, forest)
  words(stats.category || 'Uncategorized', 112, 1123, 55, forest, 388)
  words('Busiest month', 559, 1054, 34, forest)
  words(stats.month || '—', 559, 1123, 55, forest, 403)
  words('MEMORY PASSPORT   ·   FREEWHEN', 110, 1237, 32, forest)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('Image export failed')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'freewhen-wrapped.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

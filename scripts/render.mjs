import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'

const server = await createServer({ server: { host: '127.0.0.1', port: 5205, open: false } })
let browser
const images = new Map()
try {
  await server.listen()
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'),
  })
  const page = await browser.newPage({ deviceScaleFactor: 1.5 })
  // Only the exporter retains the backbuffer, never the main app.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, options) {
      return original.call(
        this,
        name,
        name === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options,
      )
    }
  })
  const parts = ['Star', 'Drink', 'Suitcase']
  const poses = ['limy', 'travel']
  const selected = process.argv.includes('--props')
    ? parts
    : process.argv.includes('--mascot')
      ? poses
      : [...poses, ...parts]
  for (const name of selected) {
    const full = name === 'limy' || name === 'travel'
    await page.goto('about:blank')
    await page.setViewportSize(full ? { width: 1080, height: 972 } : { width: 360, height: 360 })
    await page.goto(server.resolvedUrls.local[0] + 'scripts/render.html#' + name, {
      waitUntil: 'networkidle',
    })
    const canvas = page.locator('canvas')
    await canvas.waitFor()
    await page.waitForFunction(
      () => {
        const node = document.querySelector('canvas')
        return node?.width > 300 && node.toDataURL('image/webp', 0.94).length > 6000
      },
      undefined,
      { polling: 300, timeout: 16000 },
    )
    // Decorative sprites use straight-alpha PNG. Reject a nontransparent clear
    // before it reaches the moving layers, even if the preview looks correct.
    const data = await canvas.evaluate((node, full) => {
      if (full) return node.toDataURL('image/webp', 0.94)
      const test = document.createElement('canvas')
      const w = (test.width = node.width)
      const h = (test.height = node.height)
      const ctx = test.getContext('2d')
      ctx.drawImage(node, 0, 0)
      const pixels = ctx.getImageData(0, 0, w, h).data
      let opaque = 0
      for (let i = 0; i < w * h; i++) {
        const alpha = pixels[4 * i + 3]
        if (alpha && (i % w < 2 || i % w >= w - 2 || i < 2 * w || i >= w * (h - 2)))
          throw Error('Decorative artwork touches the frame')
        if (alpha === 255) opaque++
      }
      if (opaque < w * h * 0.04) throw Error('Missing prop render')
      return test.toDataURL('image/png')
    }, full)
    images.set(name + (full ? '.webp' : '.png'), Buffer.from(data.split(',')[1], 'base64'))
  }
} finally {
  await browser?.close()
  await server.close()
}
for (const [name, buffer] of images) {
  await writeFile('public/art/' + name, buffer)
  console.log(name, buffer.length + ' bytes')
}

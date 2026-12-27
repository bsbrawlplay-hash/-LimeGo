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
  for (const name of ['limy', 'travel', 'Star', 'Drink', 'Suitcase']) {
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
    const data = await canvas.evaluate((node) => node.toDataURL('image/webp', 0.94))
    images.set(name, Buffer.from(data.split(',')[1], 'base64'))
  }
} finally {
  await browser?.close()
  await server.close()
}
for (const [name, buffer] of images) {
  await writeFile('public/art/' + name + '.webp', buffer)
  console.log(name, buffer.length + ' bytes')
}

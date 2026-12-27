import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4197, open: false } })
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'),
  })
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  p.on('pageerror', (error) => errors.push(error.message))
  p.setDefaultTimeout(14000)
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForFunction(() => document.querySelector('#home .poster')?.style.opacity === '0')
  await p.waitForTimeout(1600)
  const stats = await p.evaluate(async () => {
    const stamps = []
    await new Promise((resolve) => {
      function frame(now) {
        stamps.push(now)
        if (now - stamps[0] >= 2400) resolve()
        else requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    const deltas = stamps
      .slice(1)
      .map((n, i) => n - stamps[i])
      .sort((a, b) => a - b)
    return {
      callbacks: deltas.length,
      ms: Math.round(stamps.at(-1) - stamps[0]),
      medianMs: +deltas[Math.floor(deltas.length / 2)].toFixed(2),
      p95Ms: +deltas[Math.floor(deltas.length * 0.95)].toFixed(2),
    }
  })
  console.log('Headless animation frame callback intervals (not GPU frame rate)', stats)
  const hero = p.locator('#home')
  const buttons = hero.locator('.limy-buttons button')
  const hit = await buttons.evaluateAll(
    (bs) =>
      bs.filter((b) => {
        const r = b.getBoundingClientRect()
        return (
          document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * 0.5)?.closest('button') === b
        )
      }).length,
  )
  assert.equal(hit, 13)
  await hero.locator('.play-with-limy').click()
  await hero.getByText('Hey, friend!').waitFor()
  for (const part of [
    'shades',
    'leaf',
    'shoe-left',
    'shoe-right',
    'ring',
    'star',
    'high',
    'left',
    'right',
    'low',
    'drink',
    'calendar',
  ]) {
    await hero.locator('[data-part="' + part + '"]').click()
    if (['shades', 'leaf', 'shoe-left', 'shoe-right', 'ring'].includes(part)) await p.waitForTimeout(1150)
  }
  await p.waitForFunction(() => document.activeElement?.id === 'how-it-works')
  await p.locator('#features').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await p.waitForFunction(() => document.querySelector('.journey')?.hidden === false)
  await p
    .locator('.air-routes')
    .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await p.locator('.air-routes.has-flight').waitFor()
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.waitForFunction(() => document.querySelector('.journey')?.hidden === true)
  assert.deepEqual(errors, [])
  console.log('PASS 13 hit targets, date navigation, airplane, guest arrival and motion switch')
} finally {
  await browser?.close()
  server.httpServer.close()
}

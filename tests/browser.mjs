import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'

// Run against a fresh production build with the machine's existing browser.
const site = await preview({ preview: { host: '127.0.0.1', port: 4186, open: false } })
const url = site.resolvedUrls.local[0]
let browser
const errors = []
async function capture(page, name) {
  if (!process.env.QA_IMAGES) return
  await mkdir('.qa', { recursive: true })
  await page.waitForTimeout(450)
  await page.screenshot({ path: '.qa/' + name + '.png' })
}

async function brush(page, root, a, b) {
  await root.locator('[data-slot="' + a + '"]').click({ trial: true })
  const center = async (i) => {
    const box = await root.locator('[data-slot="' + i + '"]').boundingBox()
    return [box.x + box.width / 2, box.y + box.height / 2]
  }
  await page.mouse.move(...(await center(a)))
  await page.mouse.down()
  await page.mouse.move(...(await center(b)), { steps: 8 })
  await page.mouse.up()
}

async function layouts(page) {
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1920, 1080],
    [390, 844],
    [320, 700],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(290)
    const layout = await page.evaluate(() => {
      const box = (css) => document.querySelector(css).getBoundingClientRect()
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        actions: box('.hero-actions').right < innerWidth && box('.hero-actions').bottom < innerHeight,
        hero:
          innerWidth > 920
            ? box('.friends').bottom < innerHeight
            : box('.play-with-limy').top > box('.friends').bottom,
      }
    })
    assert.deepEqual(
      layout,
      { overflow: false, actions: true, hero: true },
      'Hero layout at ' + width + 'px',
    )
    await capture(page, 'hero-' + width)
  }
  await buttonInMenu()
  async function buttonInMenu() {
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.locator('#main-links a[href="#faq"]').click()
    await page.waitForURL('**/#faq')
    assert.equal(await page.locator('.menu-btn').getAttribute('aria-expanded'), 'false')
  }
  console.log('PASS — five desktop layouts, two mobile widths and collapsible navigation')
}

async function walkthrough(page) {
  page.setDefaultTimeout(8000)
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto(url)
  await page.waitForFunction(() => document.querySelector('.hero-content .poster')?.style.opacity === '0')
  await page.locator('#home .play-with-limy').click()
  await page.getByText('Hey, friend!').waitFor()
  await button('Sign in').click()
  await capture(page, 'signin')
  await button('Plan as a guest').click()
  const dialog = page.locator('.fw-planner')
  await dialog.waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  await button('Find a time').click()
  await page.getByLabel('Room name').fill('Beach trip')
  await page.getByLabel('Your name').fill('Faye')
  await dialog.getByRole('button', { name: 'Jules' }).click()
  await capture(page, 'setup')
  await button('Choose times').click()
  await dialog.locator('.fw-week').waitFor()
  await page.waitForTimeout(460)
  assert.ok(await button('Confirm plan').isDisabled())
  await brush(page, dialog, 32, 34)
  assert.match(await dialog.innerText(), /Saturday, 6–9 PM/)
  await capture(page, 'planner')
  await button('Confirm plan').click()
  await dialog.getByText('Beach trip').waitFor()
  await capture(page, 'confirmed')
  await button('Copy link').click()
  await button('Copied!').waitFor()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  assert.ok(link.startsWith(url + '#room='))
  await button('Close planner').click()
  await dialog.waitFor({ state: 'detached' })
  await page.reload()
  await button('Find a time').click()
  await dialog.getByText('Beach trip').waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  await page.goto(link)
  await dialog.getByText('Beach trip').waitFor()
  await button('Edit times').click()
  await dialog.getByRole('button', { name: 'Jules' }).click()
  await dialog.locator('[data-slot="32"]').click()
  assert.match(await dialog.innerText(), /Saturday, 7–9 PM/)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.ok(!page.url().includes('#room'))
  console.log(
    'PASS — Limy, local sign-in options, guest room, drag, confirmation, persistence and snapshot',
  )
  await page.getByRole('link', { name: 'See how it works' }).click()
  const grid = page.locator('#calendar-demo')
  await page.waitForFunction(
    () => getComputedStyle(document.getElementById('calendar-demo')).pointerEvents !== 'none',
  )
  await page.waitForTimeout(600)
  await brush(page, grid, 32, 34)
  assert.doesNotMatch(await grid.innerText(), /Saturday, 6–9 PM/)
  await button('Reset demo hours').click()
  assert.match(await grid.innerText(), /Saturday, 6–9 PM/)
  const first = grid.locator('[data-slot="0"]')
  await first.focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Shift+ArrowRight')
  assert.equal(await grid.locator('[data-slot="6"]').getAttribute('aria-pressed'), 'true')
  console.log('PASS — calendar navigation, dragging, reset, keyboard control')
  await button('Road trip').click()
  await page.locator('.fn-duration select').selectOption('30')
  await button('I’m Free').click()
  assert.match(await page.locator('.fn-stack').innerText(), /Road trip/)
  await button('End status').click()
  await button('I’m Free').waitFor()
  await page.locator('.qa button').first().click()
  await page.locator('.qa button').nth(1).click()
  assert.equal(await page.locator('.qa [aria-expanded=true]').count(), 1)
  await button('Create your first plan').click()
  await dialog.getByText('Beach trip').waitFor()
  await button('Close planner').click()
  await dialog.waitFor({ state: 'detached' })
  console.log('PASS — status controls, FAQ and closing action')
  await page.getByRole('link', { name: 'Back to top' }).click()
  await page.waitForFunction(() => window.scrollY === 0)
  await layouts(page)
}

async function fallback(page, reduced) {
  if (!reduced)
    await page.addInitScript(() => {
      window.WebGL2RenderingContext = undefined
    })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => document.querySelector('#home .poster').naturalWidth > 0)
  assert.equal(await page.locator('canvas').count(), 0)
  await page.getByRole('link', { name: 'See how it works' }).click()
  await page.locator('#calendar-demo [data-slot="32"]').click()
  assert.match(await page.locator('.fw-result').innerText(), /Saturday, 7–9 PM/)
  console.log('PASS — ' + (reduced ? 'reduced motion' : 'WebGL fallback') + ' with functional planning')
}

try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'),
  })
  const options = {
    viewport: { width: 1366, height: 768 },
    permissions: ['clipboard-write', 'clipboard-read'],
  }
  for (const mode of ['live', 'reduce', 'fallback']) {
    const page = await browser.newPage({
      ...options,
      reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference',
    })
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    if (mode === 'live') await walkthrough(page)
    else await fallback(page, mode === 'reduce')
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  site.httpServer.close()
}

import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
const server = await preview({ preview: { host: '127.0.0.1', port: 4188, open: false } })
const url = server.resolvedUrls.local[0]
const errors = []
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'),
  })
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.setDefaultTimeout(6000)
  const modal = page.getByRole('dialog')
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
  const click = (name, scope) => button(name, scope).click()
  const link = async (name) => {
    if (name === 'Settings') {
      await click((await button('Hide menu').isVisible()) ? 'Switch profile' : 'Profile menu')
      await click('Settings', modal)
      return
    }
    const section = {
      Availability: 'Plans',
      'Quick rooms': 'Plans',
      'Vibe Match': 'Discover',
      'Bucket lists': 'My Space',
      Roulette: 'Discover',
      Circles: 'Friends',
      'Secret Plans': 'Friends',
      'Drop-In': 'Friends',
    }[name]
    await page
      .getByRole('navigation', { name: 'Workspace' })
      .getByRole('link', { name: section || name, exact: true })
      .click()
    if (section)
      await page
        .getByRole('navigation', { name: 'Section' })
        .getByRole('link', { name, exact: true })
        .click()
  }
  const field = (name, scope = page) => scope.getByLabel(name, { exact: true })
  const text = (s) => page.getByText(s, { exact: true }).first().waitFor()
  const capture = async (name) => {
    if (!process.env.QA_IMAGES) return
    await mkdir('.qa', { recursive: true })
    await page.waitForTimeout(220)
    await page.screenshot({ path: '.qa/qa-' + name + '.png' })
  }
  async function create(name) {
    await field('Display name').fill(name)
    await page.getByPlaceholder('summerfriend').fill(name.toLowerCase())
    await click('Continue')
    await click('Food & drinks')
    await click('Open LimeGo')
    await page.locator('.ap-bar').waitFor()
  }
  async function switchTo(name) {
    await click('Profile menu')
    await click(name, modal)
    await modal.waitFor({ state: 'hidden' })
  }
  try {
    await page.goto(url)
    await click('Get started')
    await field('Display name').waitFor()
    await capture('onboarding')
    await create('Robin')
    await text('Find friends')
    await click('I’m Free')
    await click('I’m Free', modal)
    await page.getByRole('button', { name: /Free until/ }).waitFor()
    await capture('first-day')
    await link('Availability')
    await click('Specific dates')
    const first = page.locator('[data-quarter="0,0"]')
    await first.focus()
    await first.press('Space')
    await first.press('ArrowRight')
    assert.equal(await page.locator(':focus').getAttribute('data-quarter'), '1,0')
    await page.reload()
    assert.equal(await first.getAttribute('aria-pressed'), 'false')
    await page.getByRole('button', { name: /Reset override/ }).click()
    assert.equal(await first.getAttribute('aria-pressed'), 'true')
    console.log('PASS onboarding, real status, date override, keyboard and reload')
    await link('Quick rooms')
    await click('New room')
    await field('Room name').fill('Saturday club')
    await modal.locator('select').last().selectOption({ index: 1 })
    await click('Create room')
    await click('Share')
    const invite = await field('Link to share').inputValue()
    assert.ok(/invite=[a-z0-9-]{36}/.test(invite))
    await page.locator('.ap-qr').waitFor()
    await page.keyboard.press('Escape')
    const slot = page.locator('.ap-matrix button').nth(2)
    await slot.click()
    await page
      .locator('.ap-panel')
      .filter({ hasText: 'Pick an activity' })
      .locator('button')
      .first()
      .click()
    await page.goto(invite)
    await click('Profile menu')
    await click('Add local guest', modal)
    await create('Taylor')
    await click('Join room')
    await slot.click()
    await text('Robin, Taylor')
    await capture('two-guests')
    await switchTo('Robin')
    await click('Make event')
    await click('Create plan')
    await text('1 of 2 going')
    await page.getByText('Estimate daylight offline').click()
    await field('Latitude').fill('40.7')
    await field('Longitude').fill('-74')
    await click('Calculate sun times')
    assert.match(await page.locator('.ev-weather-readout').innerText(), /Sunrise .*\d[\s\S]+Sunset .*\d/)
    const roomEvent = page.url()
    await switchTo('Taylor')
    await page.goto(roomEvent)
    await click('Going')
    await text('2 of 2 going')
    await click('Chat')
    await field('Message').fill('I can bring snacks')
    await click('Send message')
    await text('I can bring snacks')
    assert.equal(await button('Edit plan').count(), 0)
    console.log('PASS private room invitation, guest ballot, joint window, host conversion and RSVP')
    await switchTo('Robin')
    await page.goto(roomEvent)
    await click('Checklist')
    await click('Add item')
    await field('Item').fill('Reusable plates')
    await click('Add to checklist')
    await page.locator('.ev-task').last().locator('input').first().check()
    await click('Polls')
    await click('Create poll')
    await field('Question').fill('Where should we meet?')
    await modal.locator('textarea').fill('Pier\nBoardwalk')
    await click('Publish poll')
    await page.locator('.ev-option button').first().click()
    assert.equal(await page.locator('.ev-option button[aria-pressed=true]').count(), 1)
    await page.locator('.ev-tabs button').filter({ hasText: 'Chat' }).click()
    await click('Prepare message report')
    await field('Your note').fill('Test only')
    const report = page.waitForEvent('download')
    await click('Download report')
    assert.equal((await report).suggestedFilename(), 'LimeGo-report.txt')
    await field('Message').fill('Bring the picnic blanket')
    await click('Send message')
    await text('Bring the picnic blanket')
    await click('Limy stickers')
    await click('Send Lemonade Limy')
    await click('Expenses')
    await click('Add expense')
    await field('Description').fill('Lemonade')
    await field('Amount (USD)').fill('23.45')
    await click('Save expense')
    await text('$23.45')
    await capture('settle')
    await click('Mark settled', page.locator('.ev-cost').filter({ hasText: 'Mark settled' }).first())
    await click('Record transfer')
    await click('Overview')
    await click('Complete event')
    await click('Complete event', modal)
    await text('One for the books.')
    await click('Open passport')
    await text('Stamps · 1')
    await capture('stamp')
    await page.reload()
    await text('Stamps · 1')
    console.log('PASS tasks, poll, chat, sticker, expense, settlement, completion and persistent stamp')
    await link('Vibe Match')
    for (let i = 0; i < 5; i++) await click('Love')
    await click('Start voting')
    for (let i = 0; i < 5; i++) await click('Like')
    await text('It’s a vibe!')
    await click('Add to bucket list')
    await text('On bucket list')
    await link('Bucket lists')
    await text('Someday soon')
    await link('Roulette')
    await click('Surprise us!')
    await click('Plan this', modal)
    assert.ok(await modal.locator('.lg-summary b').innerText())
    await click('Continue', modal)
    await click('Create plan', modal)
    await button('Edit plan').waitFor()
    console.log('PASS pass-and-play voting, personal bucket list and roulette to event')
    await link('Friends')
    await field('Search by username').fill('@taylor')
    await click('Add')
    await switchTo('Taylor')
    await link('Friends')
    await click('Accept')
    await link('Circles')
    await click('New Circle')
    await modal.getByPlaceholder('The Weekend Crew').fill('Sunday brunch')
    await click('Robin', modal)
    await click('Save Circle')
    await switchTo('Robin')
    await link('Circles')
    await click('Join')
    await page.getByRole('link', { name: 'Calendar', exact: true }).click()
    assert.equal(
      await button('Taylor', page.locator('.ap-pills').filter({ hasText: 'Taylor' }).first()).getAttribute(
        'aria-pressed',
      ),
      'true',
    )
    await click('Match activities')
    await page
      .getByText(/Robin · Taylor|Robin, Taylor/)
      .first()
      .waitFor()
    await link('Settings')
    await page.getByLabel('Your availability').selectOption({ label: 'Only me' })
    await switchTo('Taylor')
    await link('Availability')
    assert.equal(await button('Robin').count(), 0)
    console.log('PASS friends, Circle consent, shared scheduling, Vibe handoff and private hours')
    await page.goto(url + 'app?demo=1')
    await text('Sample crew · Fictional')
    assert.ok(!(await page.locator('body').innerText()).includes('Saturday club'))
    await link('Secret Plans')
    await page.locator('select').first().selectOption({ label: 'Maya' })
    await click('Save privately')
    await switchTo('Maya')
    await link('Secret Plans')
    assert.equal(await page.getByText(/matched ·/).count(), 0)
    await page.locator('select').first().selectOption({ label: 'Jamie' })
    await click('Save privately')
    await text('You and Jamie matched · Coffee')
    await link('Drop-In')
    await click('Invite friends')
    await modal.getByPlaceholder('Coffee & walk').fill('An afternoon walk')
    await click('Jamie', modal)
    await click('Create invitation')
    await switchTo('Jamie')
    await page.locator('nav a[href="/app/inbox"]').click()
    await click('I’m in!')
    await button('Leave').waitFor()
    await switchTo('Maya')
    await page.locator('nav a[href="/app/inbox"]').click()
    await click('Confirm as event')
    await click('Create plan', modal)
    await text('1 of 2 going')
    console.log('PASS isolated sample crew, two-way Secret Plans and Drop-In conversion')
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
      await page.goto(url + 'app')
      await page.locator('.ap-welcome').waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        'Dashboard width ' + width,
      )
      await capture('dashboard-' + width)
    }
    await click('Open navigation')
    await link('Settings')
    await page.locator('.ap-head').waitFor()
    await field('Show Limy in the app').uncheck()
    await page.reload()
    assert.equal(await field('Show Limy in the app').isChecked(), false)
    await click('Open navigation')
    await link('Home')
    await page.locator('.ap-welcome').waitFor()
    assert.equal(await page.locator('.ap-companion').count(), 0)
    assert.deepEqual(errors, [])
    console.log('PASS app layouts, mobile navigation and persisted companion setting')
  } catch (e) {
    console.error(errors, page.url(), (await page.locator('body').innerText()).slice(-850))
    await capture('workspace-error')
    throw e
  }
} finally {
  await browser?.close()
  server.httpServer.close()
}

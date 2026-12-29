// Local browser fixture. Every sign-in request is intercepted before the network.
import { profile, emptyWorkspace } from '../src/data/model.ts'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
process.env.VITE_SUPABASE_URL = 'http://127.0.0.1:54321'
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mock_only'
const server = await createServer({
  cacheDir: '.qa/cloud-vite',
  server: { host: '127.0.0.1', port: 5177, open: false, hmr: false },
})
await server.listen()
let browser
const errors = []
let body
const user = {
  id: crypto.randomUUID(),
  email: 'dev@example.invalid',
  aud: 'authenticated',
  role: 'authenticated',
}
const round = crypto.randomUUID()
const me = profile('Fin', 'fin', 0, 'UTC', 'Lunch', user.id)
const friend = profile('Lou', 'lou', 2, 'UTC', 'Lunch')
const fake = {
  ...emptyWorkspace(),
  profiles: [me, friend],
  links: [{ from: me.id, to: friend.id, accepted: true }],
}
const ballot = {
  id: round,
  owner: me.id,
  members: [me.id, friend.id],
  deck: ['sunset-picnic', 'coffee-shop-adventure'],
  voted: [],
  created: Date.now(),
}
let submission
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'),
    headless: true,
  })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('http://127.0.0.1:54321/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/auth/v1/settings') {
      await route.fulfill({ json: { external: { github: true, google: false } } })
    } else if (url.pathname === '/auth/v1/authorize') {
      await route.fulfill({ contentType: 'text/plain', body: 'Mock provider' })
    } else if (route.request().url().includes('/auth/v1/otp')) {
      assert.ok(!route.request().url().includes('invite'))
      assert.ok(!route.request().url().includes('round'))
      body = route.request().postDataJSON()
      await route.fulfill({ json: {} })
    } else if (route.request().url().includes('/auth/v1/verify')) {
      const request = route.request().postDataJSON()
      assert.equal(request.token_hash, 'mock-email-only')
      await route.fulfill({
        json: {
          access_token: 'mock-only',
          refresh_token: 'mock-only',
          token_type: 'bearer',
          expires_in: 3600,
          user,
        },
      })
    } else if (route.request().url().includes('/auth/v1/user')) {
      await route.fulfill({ json: user })
    } else if (route.request().url().includes('/rest/v1/rpc/fw_read')) {
      await route.fulfill({ json: fake })
    } else if (route.request().url().includes('/rest/v1/rpc/fw_vibe_list')) {
      await route.fulfill({ json: [ballot] })
    } else if (route.request().url().includes('/rest/v1/rpc/fw_vibe_cast')) {
      submission = route.request().postDataJSON()
      ballot.voted = [me.id]
      await route.fulfill({ status: 204 })
    } else if (route.request().url().includes('/rest/v1/rpc/fw_apply')) {
      await route.fulfill({ json: { ...fake, profiles: [{ ...me, vibes: 1 }, friend] } })
    } else await route.abort()
  })
  const origin = server.resolvedUrls.local[0]
  await page.goto(origin + 'room/' + crypto.randomUUID() + '?invite=' + crypto.randomUUID() + '&cloud=1')
  const form = page.locator('.fw-auth')
  await form.waitFor({ timeout: 45000 })
  const inviteUrl = page.url()
  const github = page.getByRole('button', { name: 'Continue with GitHub' })
  await github.waitFor()
  assert.equal(await page.getByRole('button', { name: 'Continue with Google' }).count(), 0)
  const request = page.waitForRequest((r) => new URL(r.url()).pathname === '/auth/v1/authorize')
  await github.click()
  const authorize = new URL((await request).url())
  assert.equal(authorize.searchParams.get('provider'), 'github')
  assert.equal(authorize.searchParams.get('redirect_to'), origin + 'app?cloud=1')
  assert.equal(authorize.searchParams.get('code_challenge_method')?.toLowerCase(), 's256')
  assert.ok(authorize.searchParams.get('code_challenge'))
  assert.ok(!authorize.href.includes('invite'))
  await page.goto(inviteUrl)
  await form.waitFor()
  console.log('PASS mocked provider visibility, GitHub PKCE and invitation isolation')
  await page.getByLabel('Email address').fill('dev@example.invalid')
  await page.getByRole('button', { name: 'Email a sign-in link' }).click()
  await page.getByText(/Check your inbox/).waitFor({ timeout: 7000 })
  assert.equal(body.email, 'dev@example.invalid')
  assert.ok(body.code_challenge)
  assert.ok((await page.evaluate(() => localStorage.getItem('fw.auth.destination'))).includes('invite'))
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  if (process.env.QA_IMAGES) await page.screenshot({ path: '.qa/auth-mobile.png' })
  await page.goto(origin)
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await form.waitFor()
  if (process.env.QA_IMAGES) await page.screenshot({ path: '.qa/auth-desktop.png' })
  await page.getByRole('button', { name: 'Use a local profile' }).click()
  await page.waitForURL(/\/app$/)
  await page.goto(origin + 'app/vibe-match?round=' + round + '&cloud=1')
  await form.waitFor()
  await page.getByLabel('Email address').fill(user.email)
  await page.getByRole('button', { name: 'Email a sign-in link' }).click()
  await page.getByText(/Check your inbox/).waitFor({ timeout: 7000 })
  await page.goto(origin + 'app?cloud=1#token_hash=mock-email-only&type=email')
  await page.waitForURL(origin + 'app/vibe-match?cloud=1&round=' + round, { timeout: 12000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('fw.auth.destination')), null)
  assert.equal(await page.evaluate(() => localStorage.getItem('fw.auth.pending')), null)
  const click = (name) => page.getByRole('button', { name, exact: true }).click({ timeout: 9000 })
  await click('Love')
  await click('Like')
  await click('Submit votes')
  await page.getByText(/Vote received/).waitFor({ timeout: 7000 })
  assert.deepEqual(submission, { sid: round, choices: [2, 1] })
  assert.equal(await page.getByText('It’s a vibe!').count(), 0)
  ballot.voted.push(friend.id)
  ballot.totals = [
    { interested: 2, points: 3 },
    { interested: 1, points: 1 },
  ]
  await click('Refresh')
  await page.getByText('It’s a vibe!').waitFor({ timeout: 7000 })
  await click('Create plan')
  await page.locator('.lg-summary').getByText('Sunset Picnic', { exact: true }).waitFor()
  assert.equal(
    await page.getByRole('dialog').getByRole('button', { name: 'Lou' }).getAttribute('aria-pressed'),
    'true',
  )
  console.log('PASS mocked shared voting, submit, wait for everyone, aggregate results and host plan')
  assert.deepEqual(errors, [])
  console.log('PASS sign-in dialog, room destination, mocked PKCE email, restored round and local navigation')
} catch (error) {
  console.error(error, errors)
  process.exitCode = 1
} finally {
  await browser?.close()
  await server.close()
}

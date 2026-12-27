import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Adapter } from './local'
import type { Workspace } from './model'
import { changesFor } from './patch'

let instance: SupabaseClient | undefined
let signingOut = false
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const redirectKey = 'fw.auth.destination'
const pendingKey = 'fw.auth.pending'
let confirmation: Promise<void> | undefined
const redirectTo = () => location.origin + '/app?cloud=1'

function client() {
  if (instance) return instance
  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key?.startsWith('sb_publishable_'))
    throw Error('Set a Supabase URL and browser publishable key to sign in.')
  const endpoint = new URL(url)
  if (endpoint.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname))
    throw Error('Use HTTPS for the account server.')
  instance = createClient(url, key, { auth: { flowType: 'pkce' } })
  return instance
}

// Keep the invitation out of provider redirects. PKCE and this one-time return
// path both require completing sign-in in the browser that requested it.
function allowedDestination(path: string) {
  return /^\/(room|event)\/[^/]+$/.test(path) || path === '/app/friends' || path === '/app/vibe-match'
}
function rememberDestination() {
  const url = new URL(location.href)
  localStorage.removeItem(redirectKey)
  if (!allowedDestination(url.pathname)) return
  const target = new URL(url.pathname, url.origin)
  target.searchParams.set('cloud', '1')
  for (const key of ['invite', 'user', 'tab', 'round']) {
    const value = url.searchParams.get(key)
    if (value) target.searchParams.set(key, value)
  }
  localStorage.setItem(redirectKey, JSON.stringify({ url: target.href, until: Date.now() + 3600_000 }))
}
function resume() {
  if (location.pathname !== '/app' || new URLSearchParams(location.search).get('cloud') !== '1') return
  const raw = localStorage.getItem(redirectKey)
  if (!raw) return
  localStorage.removeItem(redirectKey)
  try {
    const data = JSON.parse(raw)
    const url = new URL(data.url)
    if (url.origin === location.origin && data.until > Date.now() && allowedDestination(url.pathname)) {
      location.replace(url.href)
    }
  } catch {
    /* A stale destination can safely be discarded. */
  }
}

export async function hasSession() {
  const db = client()
  const { data } = await db.auth.getSession()
  if (!data.session) return false
  return !!(await db.auth.getUser()).data.user
}
export async function requestLink(email: string) {
  rememberDestination()
  const { error } = await client().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } })
  if (error) throw Error(error.message)
  localStorage.setItem(
    pendingKey,
    JSON.stringify({ email: email.toLowerCase(), until: Date.now() + 3600_000 }),
  )
}

// Supabase's email template puts the one-time hash in the fragment. Strip it
// immediately and share the exchange between concurrent React mounts.
async function confirmEmail(db: SupabaseClient, token: string) {
  const pending = localStorage.getItem(pendingKey)
  localStorage.removeItem(pendingKey)
  const expected = JSON.parse(pending || 'null')
  if (!expected?.email || !(expected.until > Date.now()))
    throw Error('Open the link in the browser that requested it, or request a new one.')
  const { data, error } = await db.auth.verifyOtp({ type: 'email', token_hash: token })
  if (error || !data.user) throw Error('This sign-in link expired. Request another one from the home page.')
  if (data.user.email?.toLowerCase() !== expected.email) {
    await db.auth.signOut({ scope: 'local' })
    throw Error('The address differs from the one requested. Start sign-in again.')
  }
}

export async function requestGoogle() {
  localStorage.removeItem(pendingKey)
  rememberDestination()
  const { error } = await client().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirectTo() },
  })
  if (error) throw Error(error.message)
}
export async function signOut() {
  signingOut = true
  try {
    const { error } = await client().auth.signOut({ scope: 'local' })
    if (error) throw error
  } catch {
    signingOut = false
    throw Error('Unable to sign out. Please try again.')
  }
  localStorage.removeItem(redirectKey)
  localStorage.removeItem(pendingKey)
  sessionStorage.removeItem('fw.mode')
}

type Failure = { code: string; message: string }
function fault(error: Failure) {
  if (error.code === '40001') return Error('This changed on another device. Refresh and try again.')
  if (error.code === '23505') return Error('This name or record already exists. Refresh and try again.')
  if (error.code === '42501') return Error('You no longer have permission to make that change.')
  if (error.code === 'PGRST202')
    return Error('Apply the FreeWhen database migration before using this account.')
  if (error.code === 'PGRST301') return Error('Sign in to continue.')
  return Error('Could not sync your account. Check the connection and try again.')
}

export async function groupRpc<T>(
  method: 'list' | 'open' | 'cast' | 'close',
  args: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await client().rpc('fw_vibe_' + method, args)
  if (error?.code === '42501') {
    if (method === 'open')
      throw Error('Choose 2–12 people who are friends with the host and can play together.')
    throw Error('This round may have closed, or your vote is already in. Refresh to see the latest.')
  }
  if (error) throw fault(error)
  return data as T
}

export async function connect(): Promise<{ adapter: Adapter; id: string }> {
  const hash = new URLSearchParams(location.hash.slice(1))
  const token = hash.get('token_hash')
  if (token && hash.get('type') === 'email') {
    history.replaceState(history.state, '', location.pathname + location.search)
    confirmation ??= confirmEmail(client(), token)
  }
  const db = client()
  if (confirmation) await confirmation
  const { data, error } = await db.auth.getUser()
  if (error && (error.status === 0 || Number(error.status) >= 500))
    throw Error('Could not reach the account server. Check the connection and try again.')
  if (error || !data.user) throw Error('Sign in to continue.')
  const id = data.user.id
  sessionStorage.setItem('fw.mode', 'cloud')
  resume()

  const requestedRoom = location.pathname.match(/^\/room\/([^/]+)$/)?.[1]
  const invite = new URLSearchParams(location.search).get('invite')
  const args =
    requestedRoom && uuid.test(requestedRoom) && invite ? { room: requestedRoom, ticket: invite } : {}
  let snapshot: Workspace | undefined
  let listener: ((data: Workspace) => void) | undefined
  let generation = 0
  let writing = false
  let invalid = false

  async function call(changes?: ReturnType<typeof changesFor>) {
    if (invalid) throw Error('Sign in to continue.')
    const { data, error } = changes
      ? await db.rpc('fw_apply', { ...args, changes })
      : await db.rpc('fw_read', args)
    if (error) throw fault(error)
    if (invalid || data?.version !== 2 || !Array.isArray(data.profiles))
      throw Error('Reload to reopen your account.')
    return data as Workspace
  }
  const adapter: Adapter = {
    read: async () => {
      const seq = ++generation
      const value = await call()
      if (seq === generation) snapshot = value
      return value
    },
    write: async (next) => {
      if (!snapshot || writing) throw Error('Wait for the current change to finish saving.')
      const changes = changesFor(snapshot, next, id)
      if (!changes.length) return
      writing = true
      generation++
      try {
        snapshot = await call(changes)
        listener?.(snapshot)
      } finally {
        writing = false
      }
    },
    listen: (receive, fail) => {
      let active = true
      listener = receive
      const refresh = async () => {
        if (!active || writing || invalid || document.hidden) return
        const seq = ++generation
        try {
          const latest = await call()
          if (!active || generation !== seq) return
          const before = snapshot
          snapshot = latest
          if (JSON.stringify(before) !== JSON.stringify(latest)) receive(latest)
        } catch (e) {
          if (active && generation === seq) fail((e as Error).message)
        }
      }
      const {
        data: { subscription },
      } = db.auth.onAuthStateChange((_event, session) => {
        if (!active || signingOut || session?.user.id === id) return
        invalid = true
        generation++
        // Never show one account's workspace after a separate tab switches users.
        location.reload()
      })
      const stream = db
        .channel('fw-' + id + '-' + crypto.randomUUID())
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'fw_sync', filter: 'person=eq.' + id },
          refresh,
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') void refresh()
        })
      const timer = window.setInterval(refresh, 60_000)
      document.addEventListener('visibilitychange', refresh)
      window.addEventListener('online', refresh)
      return () => {
        active = false
        listener = undefined
        subscription.unsubscribe()
        void db.removeChannel(stream)
        window.clearInterval(timer)
        document.removeEventListener('visibilitychange', refresh)
        window.removeEventListener('online', refresh)
      }
    },
  }
  return { adapter, id }
}

import { useEffect, useState } from 'react'
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { hasSession, passwordAction, requestOAuth, requestLink } from './cloud'
import { chooseMode } from '../app/context'
import { at, routePath } from '../paths'
import './auth.css'

type Screen = 'login' | 'signup' | 'forgot' | 'reset'
const headings = {
  login: 'Welcome back!',
  signup: 'Good times start here.',
  forgot: 'Forgot your password?',
  reset: 'Choose a new password',
}
const buttons = {
  login: 'Sign in',
  signup: 'Create account',
  forgot: 'Send reset link',
  reset: 'Save password',
}
const query = new URLSearchParams(location.search)
export function Auth({ onLocal, onGuest }: { onLocal: () => void; onGuest: () => void }) {
  const [screen, change] = useState<Screen>(
    query.has('reset') ? 'reset' : query.has('signup') ? 'signup' : 'login',
  )
  const [busy, setBusy] = useState(false)
  const [session, ready] = useState(false)
  const [sent, setSent] = useState(false)
  const [problem, fail] = useState('')
  const [visible, reveal] = useState(false)
  const [providers, enable] = useState<{ google?: boolean; github?: boolean }>({})
  const signup = screen === 'signup',
    resetting = screen === 'reset'
  useEffect(() => {
    let live = true
    void hasSession()
      .then((value) => {
        if (live) {
          ready(value)
          if (!value && query.has('reset'))
            fail('This reset link has expired. Request a fresh link in this browser.')
        }
      })
      .catch((e) => {
        if (live) fail(e.message)
      })
    void fetch(import.meta.env.VITE_SUPABASE_URL + '/auth/v1/settings', {
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    })
      .then((r) => r.json())
      .then((s) => {
        if (live && s.external) enable(s.external)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  function switchTo(next: Screen) {
    change(next)
    fail('')
    setSent(false)
    reveal(false)
  }
  async function submit(fields?: FormData, provider?: 'google' | 'github' | 'link') {
    if (busy) return
    setBusy(true)
    fail('')
    setSent(false)
    try {
      if (provider === 'link') {
        await requestLink(String(fields?.get('email') || '').trim())
        setSent(true)
      } else if (provider) await requestOAuth(provider)
      else if (fields) {
        if ((signup || resetting) && fields.get('password') !== fields.get('confirm'))
          throw Error('The passwords don’t match.')
        if (signup && !String(fields.get('display')).trim()) throw Error('Add your display name.')
        if (!(await passwordAction(screen, fields))) setSent(true)
      }
    } catch (e) {
      fail((e as Error).message || 'Unable to connect. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="fw-auth">
      <header>
        <img src="/art/limy.webp" width="88" height="80" alt="Limy" />
        <h2 id="sign-title">{headings[screen]}</h2>
      </header>
      {session && !resetting ? (
        <button
          className="fw-auth-primary"
          onClick={() =>
            chooseMode(
              'cloud',
              routePath() === '/' || query.has('reset')
                ? '/app?cloud=1'
                : routePath() + location.search.replace(/^\?p=[^&]*&?/, '?'),
            )
          }
        >
          Open my account
        </button>
      ) : (
        <>
          {screen === 'login' && <p>Sign in to plan together across devices.</p>}
          {screen === 'forgot' && <p>Enter your email and open the reset link in this browser.</p>}
          {(signup || screen === 'login') &&
            (['google', 'github'] as const).map(
              (p) =>
                providers[p] === true && (
                  <button
                    className="fw-auth-google"
                    key={p}
                    disabled={busy}
                    onClick={() => void submit(undefined, p)}
                  >
                    Continue with {p === 'google' ? 'Google' : 'GitHub'}
                  </button>
                ),
            )}
          <form
            key={screen}
            onSubmit={(e) => {
              e.preventDefault()
              void submit(new FormData(e.currentTarget))
            }}
          >
            {signup && (
              <>
                <label>
                  Display name
                  <input name="display" autoComplete="name" maxLength={35} required />
                </label>
                <label>
                  Username
                  <input
                    name="username"
                    autoComplete="username"
                    pattern="[A-Za-z0-9_]{3,22}"
                    title="3–22 letters, numbers or underscores"
                    placeholder="summerfriend"
                    required
                  />
                </label>
              </>
            )}
            {!resetting && (
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  maxLength={254}
                  onChange={() => setSent(false)}
                />
              </label>
            )}
            {screen !== 'forgot' && (
              <>
                <label>
                  Password
                  <span className="fw-password">
                    <input
                      name="password"
                      type={visible ? 'text' : 'password'}
                      required
                      autoComplete={signup || resetting ? 'new-password' : 'current-password'}
                      minLength={signup || resetting ? 8 : 1}
                      placeholder={signup || resetting ? 'At least 8 characters' : ''}
                    />
                    <button
                      type="button"
                      aria-label={visible ? 'Hide password' : 'Show password'}
                      onClick={() => reveal(!visible)}
                    >
                      {visible ? <EyeSlashIcon /> : <EyeIcon />}
                    </button>
                  </span>
                </label>
                {(signup || resetting) && (
                  <label>
                    Confirm password
                    <input
                      name="confirm"
                      type={visible ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                    />
                  </label>
                )}
              </>
            )}
            {screen === 'login' && (
              <button type="button" className="fw-forgot" onClick={() => switchTo('forgot')}>
                Forgot password?
              </button>
            )}
            <button
              className="fw-auth-primary"
              type="submit"
              disabled={busy || sent || (resetting && !session)}
            >
              {busy ? 'Connecting…' : buttons[screen]}
            </button>
            {screen === 'login' && (
              <button
                type="button"
                disabled={busy || sent}
                onClick={(e) => {
                  const form = e.currentTarget.form!
                  if ((form.elements.namedItem('email') as HTMLInputElement).reportValidity())
                    void submit(new FormData(form), 'link')
                }}
              >
                Email a sign-in link
              </button>
            )}
          </form>
          {sent && (
            <small role="status">
              Check your inbox. If delivery is available, open the link in this browser.
            </small>
          )}
          {(signup || screen === 'forgot') && (
            <small>
              {providers.github ? 'Use GitHub to join without a confirmation email. ' : ''}Public email
              delivery is pending setup. Guests can join an invited room without email.
            </small>
          )}
          <button disabled={busy} onClick={() => switchTo(screen === 'login' ? 'signup' : 'login')}>
            {screen === 'login' ? 'New here? Create account' : 'Back to sign in'}
          </button>
        </>
      )}
      {problem && <small role="alert">{problem}</small>}
      <div className="fw-auth-links">
        <button type="button" onClick={() => chooseMode('demo')}>
          Try Demo
        </button>
        <button type="button" onClick={onLocal}>
          Use a local profile
        </button>
        <button type="button" onClick={onGuest}>
          Plan as a guest
        </button>
        {routePath() !== '/' && <a href={at('/')}>Home</a>}
      </div>
    </section>
  )
}

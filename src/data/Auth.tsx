import { useEffect, useState } from 'react'
import { ArrowUpRightIcon, EnvelopeSimpleIcon, GoogleLogoIcon } from '@phosphor-icons/react'
import { hasSession, requestGoogle, requestLink } from './cloud'
import './auth.css'

export function Auth({ onLocal, onGuest }: { onLocal: () => void; onGuest: () => void }) {
  const [busy, setBusy] = useState(false)
  const [session, ready] = useState(false)
  const [sent, setSent] = useState(false)
  const [problem, fail] = useState('')
  useEffect(() => {
    let live = true
    void hasSession()
      .then((value) => {
        if (live) ready(value)
      })
      .catch((error) => {
        if (live) fail(error.message)
      })
    return () => {
      live = false
    }
  }, [])

  async function submit(email?: string) {
    if (busy) return
    setBusy(true)
    fail('')
    setSent(false)
    try {
      if (email) {
        await requestLink(email)
        setSent(true)
      } else await requestGoogle()
    } catch (e) {
      fail((e as Error).message || 'Sign-in failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="fw-auth">
      <h2 id="sign-title">Good to see you.</h2>
      <p>Sign in to share plans and keep them across your devices.</p>
      {session ? (
        <button
          type="button"
          className="fw-auth-primary"
          onClick={() => {
            sessionStorage.setItem('fw.mode', 'cloud')
            location.assign(location.pathname === '/' ? '/app?cloud=1' : location.href)
          }}
        >
          Open my account <ArrowUpRightIcon weight="bold" />
        </button>
      ) : (
        <>
          <button className="fw-auth-google" type="button" disabled={busy} onClick={() => void submit()}>
            <GoogleLogoIcon weight="bold" />
            Continue with Google
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const email = String(new FormData(e.currentTarget).get('email') ?? '').trim()
              if (email) void submit(email)
            }}
          >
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
            <button className="fw-auth-primary" disabled={busy || sent} type="submit">
              <EnvelopeSimpleIcon weight="bold" />
              {sent ? 'Link requested' : busy ? 'Connecting…' : 'Email a sign-in link'}
            </button>
          </form>
          <small role="status">
            {sent
              ? 'Check your inbox. Open the link in this browser to finish signing in.'
              : 'New here? Signing in creates an account. Your local profiles stay separate.'}
          </small>
        </>
      )}
      {problem && <small role="alert">{problem}</small>}
      <div className="fw-auth-links">
        <button type="button" onClick={onLocal}>
          Use a local profile
        </button>
        <button type="button" onClick={onGuest}>
          Plan as a guest
        </button>
      </div>
    </section>
  )
}

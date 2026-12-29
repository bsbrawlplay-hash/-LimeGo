import { useEffect, useRef, useState } from 'react'
import { ListIcon, XIcon, PlayIcon, ClockIcon, CalendarDotsIcon } from '@phosphor-icons/react'
import { Action, Brand, Sun, Underline } from './components/Brand'
import { Artwork } from './components/Artwork'
import { Journey } from './journey/Journey'
import { friendNames, Avatar } from './components/Avatar'
import { AvailabilityDemo, GuestPlanner } from './planning'
import { FreeNow } from './sections/FreeNow'
import { Closing, FAQ, GuestSection, Match } from './sections/Story'
import { VibeMatch, Roulette, type DiscoveryProps } from './discovery'
import { cloudReady, AccountAccess } from './app/access'
import { chooseMode, intent } from './app/context'
import { useChoreography } from './motion'

const activitiesForGuests = (vibe: boolean): DiscoveryProps => ({
  onPlan: (a) => intent('plan', a.id, vibe),
  onSave: (a) => intent('save', a.id, vibe),
  onBucket: (a) => intent('bucket', a.id, vibe),
})
type Overlay = 'planner' | 'sign-in' | null

function SignIn({ close, start }: { close: () => void; start: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null!)
  useEffect(() => {
    const d = dialog.current
    d.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      d.close()
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      className="sign-in"
      aria-labelledby="sign-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <button className="close" onClick={close} aria-label="Close sign-in">
          <XIcon size={22} weight="bold" />
        </button>
        {cloudReady ? (
          <AccountAccess guest={start} />
        ) : (
          <>
            <div className="portrait-stack">
              {[1, 0, 3].map((i) => (
                <Avatar key={i} index={i} size={68} />
              ))}
            </div>
            <h2 id="sign-title">Ready to go?</h2>
            <p>
              Sign-in isn’t configured on this site. Save plans in this browser with a local profile, or
              explore with a sample crew.
            </p>
            <div className="signin-links">
              <Action onClick={() => chooseMode('local')}>Open LimeGo</Action>
              <button type="button" onClick={start}>
                Plan as a guest
              </button>
              <button type="button" onClick={() => chooseMode('demo')}>
                Explore sample crew
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}

function Hero({ open }: { open: (value: Overlay) => void }) {
  const [mobile, setMobile] = useState(false)
  function handle(value: Overlay) {
    setMobile(false)
    open(value)
  }
  return (
    <section id="home" aria-labelledby="headline">
      <header
        className="wrap site-header"
        onKeyDown={(e) => {
          if (e.key === 'Escape') setMobile(false)
        }}
      >
        <Brand />
        <nav
          id="main-links"
          className={mobile ? 'open' : ''}
          onClick={() => setMobile(false)}
          aria-label="Main"
        >
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
          {cloudReady && (
            <button className="mobile-sign" onClick={() => chooseMode('demo')}>
              Try Demo
            </button>
          )}
          <button className="mobile-sign" onClick={() => handle('sign-in')}>
            Sign in
          </button>
        </nav>
        <div className="header-actions">
          {cloudReady && (
            <button type="button" className="sign-btn" onClick={() => chooseMode('demo')}>
              Try Demo
            </button>
          )}
          <button type="button" className="sign-btn" onClick={() => handle('sign-in')}>
            Sign in
          </button>
          <Action
            up
            dark
            onClick={() =>
              chooseMode(cloudReady ? 'cloud' : 'local', cloudReady ? '/app?cloud=1&signup=1' : '/app')
            }
          >
            Get started
          </Action>
          <button
            type="button"
            className="menu-btn"
            aria-controls="main-links"
            aria-expanded={mobile}
            aria-label={mobile ? 'Close menu' : 'Open menu'}
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <XIcon size={25} weight="bold" /> : <ListIcon size={25} weight="bold" />}
          </button>
        </div>
      </header>
      <div className="hero-content wrap">
        <div className="hero-copy">
          <div className="kicker hero-kicker">
            <button
              type="button"
              aria-label="Wake up the sunshine"
              className="sunshine"
              onClick={(e) => {
                window.dispatchEvent(new Event('freewhen:celebrate'))
                if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
                  e.currentTarget.animate(
                    [
                      { transform: 'rotate(0)' },
                      { transform: 'scale(1.32) rotate(120deg)', offset: 0.45 },
                      { transform: 'rotate(360deg)' },
                    ],
                    { duration: 690, easing: 'ease-out' },
                  )
              }}
            >
              <Sun />
            </button>
            Make time for real life
          </div>
          <h1 id="headline">
            <span className="line">
              <span>Less</span> <span>planning.</span>
            </span>
            <span className="line">
              <span>More</span>{' '}
              <span>
                living
                <Underline />.
              </span>
            </span>
          </h1>
          <p className="intro">
            See when your friends are free, find the perfect time, and turn maybe into real plans.
          </p>
          <div className="hero-actions">
            <Action onClick={() => handle('planner')}>Find a time</Action>
            <a className="how-link" href="#how-it-works">
              <PlayIcon aria-hidden="true" weight="fill" size={18} />
              See how it works
            </a>
          </div>
          <div className="friends">
            <div className="portrait-stack">
              {[0, 1, 2, 3].map((i) => (
                <button
                  className="ask-friend"
                  key={i}
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent('freewhen:activity', {
                        detail: ['Coffee', 'Gaming', 'Food', 'Walking'][i],
                      }),
                    )
                    location.hash = 'features'
                  }}
                  aria-label={'Join ' + friendNames[i] + ' in Free Now'}
                >
                  <Avatar index={i} size={46} />
                  <span>
                    {friendNames[i]} ·{' '}
                    {['Coffee, anyone?', 'Who’s gaming tonight?', 'Pizza at 7?', 'Let’s get outside!'][i]}
                  </span>
                </button>
              ))}
            </div>
            <span>Made for your favorite people.</span>
          </div>
        </div>
        <Artwork />
      </div>
    </section>
  )
}

function FindTime() {
  return (
    <section id="how-it-works" className="find-time" aria-labelledby="find-title">
      <svg className="shore" viewBox="0 0 1440 94" preserveAspectRatio="none" aria-hidden="true">
        <path
          fill="currentColor"
          d="M0 55C201 0 360 16 550 50C815 98 950-15 1173 8C1274 16 1358 44 1440 20V94H0Z"
        />
      </svg>
      <div className="wrap find-layout">
        <div className="find-copy">
          <div className="kicker" data-reveal>
            <CalendarDotsIcon weight="bold" size={24} />
            Find your time
          </div>
          <h2 data-reveal id="find-title">
            Everyone’s busy.
            <br />
            Let’s{' '}
            <span className="mark">
              fix that.
              <Underline />
            </span>
          </h2>
          <p data-reveal>
            Mark when you’re free. The greener the square, the more friends can join. We’ll find the best time
            you share.
          </p>
          <span className="demo-hint" data-reveal>
            <ClockIcon weight="bold" size={19} />
            Try it with a sample group
          </span>
        </div>
        <div id="calendar-demo">
          <AvailabilityDemo />
        </div>
      </div>
    </section>
  )
}

export function App() {
  const [overlay, setOverlay] = useState<Overlay>(() =>
    location.hash.startsWith('#room=') ? 'planner' : null,
  )
  useChoreography()
  useEffect(() => {
    const update = () => {
      if (location.hash.startsWith('#room=')) setOverlay('planner')
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  function close() {
    if (location.hash.startsWith('#room='))
      history.replaceState(null, '', location.pathname + location.search)
    setOverlay(null)
  }
  const start = () => setOverlay('planner')
  return (
    <>
      <main>
        <Journey />
        <Hero open={setOverlay} />
        <FindTime />
        <FreeNow />
        <VibeMatch {...activitiesForGuests(true)} />
        <Roulette {...activitiesForGuests(false)} />
        <GuestSection start={start} />
        <Match />
        <FAQ />
        <Closing start={start} />
      </main>
      <footer className="wrap site-footer">
        <Brand />
        <nav aria-label="Footer">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href="#guest">Guest planning</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="to-top" href="#home">
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </footer>
      {overlay === 'sign-in' && <SignIn close={close} start={start} />}
      {overlay === 'planner' && <GuestPlanner onClose={close} />}
    </>
  )
}

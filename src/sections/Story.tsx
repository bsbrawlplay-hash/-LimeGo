import { useState } from 'react'
import { LinkSimpleIcon, PlusIcon } from '@phosphor-icons/react'
import { Action, Sun, Underline } from '../components/Brand'
import { Avatar } from '../components/Avatar'
import { Artwork } from '../components/Artwork'
import './Story.css'

type Props = { start: () => void }
function Routes() {
  return (
    <div className="air-routes" aria-hidden="true">
      <svg viewBox="0 0 600 500" fill="none">
        <path
          d="M-130 254C-22 230 2 17 156 100S209 290 320 245 523 58 448 65C390 71 383 162 473 204 619 271 408 478 228 394 158 362 182 246 322 249"
          stroke="var(--forest)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="8 12"
        />
        <g transform="translate(290 238) rotate(-18)">
          <path
            d="M-83-28 79-70 12 78-11 13Z"
            fill="var(--white)"
            stroke="var(--forest)"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M-11 13 79-70 5  31-24 49Z"
            fill="var(--lime)"
            stroke="var(--forest)"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M-24 49-10 13 79-70" stroke="var(--forest)" strokeWidth="5" strokeLinejoin="round" />
        </g>
      </svg>
      {[0, 4, 1, 2].map((i) => (
        <div key={i} className="air-portrait">
          <Avatar index={i} size={150} />
        </div>
      ))}
      <img className="bag" alt="" src="/art/Suitcase.webp" loading="lazy" />
      <img className="tiny-star" alt="" src="/art/Star.webp" loading="lazy" />
    </div>
  )
}

export function GuestSection({ start }: Props) {
  return (
    <section id="guest" aria-labelledby="guest-title">
      <div className="wrap guest-layout">
        <Routes />
        <div>
          <div data-reveal className="kicker">
            <LinkSimpleIcon size={24} weight="bold" />
            Guest planning
          </div>
          <h2 data-reveal id="guest-title">
            One link.
            <br />
            The whole crew.
          </h2>
          <p data-reveal>
            Name a room, add a few demo friends and pick a time together. Share a copy by link, no account
            needed.
          </p>
          <div data-reveal>
            <Action onClick={start} dark>
              Create a room
            </Action>
            <small>Local demo · Copies don’t sync.</small>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Match() {
  return (
    <section className="match" aria-labelledby="match-title">
      <div className="match-burst" aria-hidden="true">
        {Array.from({ length: 27 }, (_, i) => {
          const angle = i * 2.4
          return (
            <i
              key={i}
              style={{
                left: 50 + Math.cos(angle) * (32 + (i % 4) * 6.2) + '%',
                top: 50 + Math.sin(angle) * (42 + (i % 3) * 3.5) + '%',
                rotate: i * 34 + 'deg',
              }}
            />
          )
        })}
        {['Star', 'Star', 'Drink', 'Star'].map((name, i) => (
          <img src={'/art/' + name + '.webp'} alt="" key={i} loading="lazy" />
        ))}
      </div>
      <div className="match-faces" aria-hidden="true">
        {[3, 1, 0, 2, 4].map((index, i) => (
          <Avatar key={index} index={index} size={104} className={'crew c' + i} />
        ))}
      </div>
      <h2 id="match-title">
        Finally.
        <br />
        Everyone’s free.
      </h2>
      <div className="match-time">
        <Sun />
        Saturday, 6–9 PM
      </div>
      <span className="visually-hidden">Illustrative group match</span>
    </section>
  )
}

const questions = [
  [
    'How does FreeWhen find a time?',
    'Mark the hours you can make. FreeWhen finds the time that works for you and the most friends, then picks the longest stretch. If two options tie, it shows the earlier one.',
  ],
  [
    'Can I plan without an account?',
    'Yes. Open a guest room, name your plan and pick some demo friends. You can edit everyone’s hours and confirm a sample plan on this device. Choose Get started for a local profile and your own saved events.',
  ],
  [
    'What can people see about me?',
    'Your draft stays in this browser. Free Now is a private demo, too. Anyone with a room link can read the names, hours and plan in that copy, so use sample details you’re comfortable sharing.',
  ],
  [
    'How do I share my availability?',
    'In a guest room, select your times and choose Copy link. It includes a snapshot of that room. Each person edits a separate copy, so share a fresh link after changes. For a shared grid on this device, choose Quick rooms in the app.',
  ],
  [
    'What if we’re in different time zones?',
    'The demo shows the same dates and clock times to everyone. A 6 PM slot stays 6 PM when a link is opened elsewhere. Agree on a time zone with your friends for now. The app calendar converts availability to your profile time zone.',
  ],
]
export function FAQ() {
  const [active, set] = useState<number | null>(null)
  return (
    <section className="wrap faq" id="faq" aria-labelledby="faq-title">
      <div data-reveal>
        <div className="kicker">
          <Sun />
          FAQ
        </div>
        <h2 id="faq-title">
          Good
          <br />
          <span className="mark">
            questions.
            <Underline />
          </span>
        </h2>
      </div>
      <div data-reveal>
        {questions.map(([question, answer], i) => {
          const open = i === active
          return (
            <div className="qa" key={i}>
              <h3>
                <button
                  aria-expanded={open}
                  aria-controls={'answer-' + i}
                  id={'question-' + i}
                  onClick={() => set(open ? null : i)}
                >
                  {question}
                  <PlusIcon weight="bold" size={24} />
                </button>
              </h3>
              <div
                className="response"
                aria-hidden={!open}
                role="region"
                id={'answer-' + i}
                aria-labelledby={'question-' + i}
              >
                <div>
                  <p>{answer}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function Closing({ start }: Props) {
  return (
    <section className="closing" aria-labelledby="closing-title">
      <div className="wrap end-layout">
        <div data-reveal>
          <h2 id="closing-title">
            Plans made.
            <br />
            Memories next.
          </h2>
          <Action onClick={start}>Create your first plan</Action>
        </div>
        <Artwork travel />
      </div>
    </section>
  )
}

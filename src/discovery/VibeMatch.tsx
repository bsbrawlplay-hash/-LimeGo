import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  CheckIcon,
  HeartIcon,
  HeartStraightIcon,
  StarFourIcon,
  StarIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Avatar, friendNames } from '../components/Avatar'
import { activities, type Activity } from './catalog'
import {
  castVote,
  eligible,
  estimate,
  newSession,
  rankVotes,
  recommend,
  validSession,
  type Session,
  type DiscoveryProps,
  type Person,
  type Vote,
} from './engine'
import { Postcard, Toy } from './Art'
import { toyTone, spaceArtwork } from './toys'
import { Actions, Details, Facts, reduceMotion } from './Shared'
import './vibe.css'

const sample: Person[] = [
  { id: 'me', name: 'You', avatar: 5 },
  ...[0, 1, 2].map((i) => ({ id: 'sample-' + i, name: friendNames[i], avatar: i })),
]
const demoVotes: Vote[][] = [
  [2, 1, 0, 2, 1],
  [1, 0, 2, 2, 1],
  [2, 2, 1, 1, 0],
]
const example = [
  'sunset-picnic',
  'photography-walk',
  'home-pizza-competition',
  'board-game-tournament',
  'coffee-shop-adventure',
]
const answers = ['Skip', 'Like', 'Love'] as const
function start(ideas: Activity[], people: Person[], isApp: boolean, round = 0) {
  if (isApp) return newSession(ideas, people, round)
  const deck = round ? ideas : [...example.flatMap((id) => ideas.filter((a) => a.id === id)), ...ideas]
  return newSession(deck, people, round, demoVotes)
}
function loadSession(key: string, ideas: Activity[], people: Person[], isApp: boolean): Session {
  if (isApp)
    try {
      const raw = sessionStorage.getItem(key)
      if (raw) {
        const state = JSON.parse(raw) as Session
        if (validSession(state, ideas, people)) return state
      }
    } catch {
      /* A private browsing context may not have storage. */
    }
  return start(ideas, people, isApp)
}
function Crew({ people }: { people: Person[] }) {
  return (
    <div className="ds-crew">
      {people.slice(0, 6).map((p, i) => (
        <span
          key={p.id}
          title={p.name}
          style={{ '--dx': (i - (Math.min(people.length, 6) - 1) / 2) * 84 + 'px' } as CSSProperties}
        >
          <Avatar index={p.avatar} size={56} />
        </span>
      ))}
      {people.length > 6 && <small>+{people.length - 6}</small>}
    </div>
  )
}
function Burst() {
  return (
    <div className="ds-burst" aria-hidden>
      {Array.from({ length: 23 }, (_, i) => (
        <i
          key={i}
          style={{ '--r': (i * 360) / 23 + 'deg', '--l': 30 + (i % 4) * 4 + '%' } as CSSProperties}
        />
      ))}
    </div>
  )
}

type SharedRound = {
  id: string
  deck: string[]
  voted: number
  totals?: Session['scores']
  submit: (votes: Vote[]) => void
  busy: boolean
  viewer: string
}
type VibeProps = DiscoveryProps & { shared?: SharedRound }
export function VibeMatch(props: VibeProps) {
  const provided = props.participants?.length ? props.participants : undefined
  const participants = props.app
    ? (provided ?? [
        { id: 'player-1', name: 'Player one', avatar: 5 },
        { id: 'player-2', name: 'Player two', avatar: 0 },
      ])
    : sample
  const key =
    'fw.vibes.v2.' +
    JSON.stringify([
      props.storageKey,
      participants.map((p) => p.id),
      props.budget,
      props.minutes,
      props.windowLabel,
      props.timeOfDay,
      props.rejected,
    ])
  return <Game {...props} key={props.shared?.id ?? key} people={participants} sessionKey={key} />
}
function Game({
  people,
  sessionKey,
  shared,
  ...props
}: VibeProps & { people: Person[]; sessionKey: string }) {
  const app = Boolean(props.app)
  const slot = props.windowLabel || (app ? 'Set a shared time when planning' : 'Saturday, 6–9 PM')
  const limits = {
    minPeople: people.length,
    maxPeople: people.length,
    minutes: props.minutes ?? (app ? undefined : 180),
    budget: props.budget,
    time: props.timeOfDay ?? (app ? undefined : 'Evening'),
    preferred: props.categories,
    memberPreferences: props.memberPreferences,
    exclude: props.rejected,
    previous: props.previous,
  }
  const pool = spaceArtwork(
    recommend(limits).map(({ activity }) => activity),
    (a) => a,
  )
  const [draft, setSession] = useState<Session>(() =>
    shared
      ? newSession(
          shared.deck.map((id) => activities.find((a) => a.id === id)!),
          people,
        )
      : loadSession(sessionKey, pool, people, app),
  )
  const session = shared?.totals
    ? { ...draft, turn: people.length, scores: shared.totals, current: [] }
    : draft
  const ready = Boolean(shared && !shared.totals && session.current.length === session.ids.length)
  const [selection, select] = useState(0)
  const [flying, setFlying] = useState<Vote | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const swipe = useRef<{
    id: number
    x: number
    y: number
    time: number
    distance: number
    velocity: number
    vote: Vote
  } | null>(null)
  const t = useRef<number | undefined>(undefined)
  const [storageOk, setStorageOk] = useState(true)
  useEffect(() => () => window.clearTimeout(t.current), [])
  useEffect(() => {
    if (app && !shared)
      try {
        sessionStorage.setItem(sessionKey, JSON.stringify(session))
      } catch {
        setStorageOk(false)
      }
  }, [session, sessionKey, app])
  const deck = session.ids.map((id) => activities.find((a) => a.id === id)!)
  const active = shared
    ? shared.totals
      ? undefined
      : people.find((p) => p.id === shared.viewer)
    : app
      ? people[session.turn]
      : session.turn < people.length
        ? people[0]
        : undefined
  const done = !active
  const current = session.current
  const card = deck[current.length]
  const ranked = done ? rankVotes(deck, people, session) : []
  const results = ranked.filter((r) => r.interested > 0 && (!ranked[0]?.unanimous || r.unanimous))
  const winner = results[selection]
  const matched = Boolean(winner?.unanimous)
  const hadMatch = useRef(false)
  useEffect(() => {
    // Local rounds report the achievement in vote(). Shared rounds are scored by the host.
    if (matched && !hadMatch.current) window.dispatchEvent(new Event('freewhen:celebrate'))
    hadMatch.current = matched
  }, [matched])
  const played = useRef(false)
  useEffect(() => {
    if (!played.current) return
    played.current = false
    ref.current?.querySelector<HTMLElement>('[tabindex],button')?.focus({ preventScroll: true })
  }, [done, session.pass, ready, current.length, session.round])
  function startOver() {
    const nextRound = session.round + 1 >= Math.ceil(pool.length / 5) ? 0 : session.round + 1
    played.current = true
    select(0)
    setSession(start(pool, people, app, nextRound))
  }
  function vote(value: Vote) {
    if (flying !== null || swipe.current || !active || session.pass || !card) return
    setFlying(value)
    t.current = window.setTimeout(
      () => {
        const next = shared
          ? { ...session, current: [...current, value] }
          : castVote(session, value, people.length)
        if (
          next.turn !== session.turn ||
          next.current.length === deck.length ||
          document.activeElement?.classList.contains('vm-favorite')
        )
          played.current = true
        setSession(next)
        setFlying(null)
        if (next.turn === people.length && rankVotes(deck, people, next)[0]?.unanimous) {
          window.dispatchEvent(new Event('freewhen:vibe'))
        }
      },
      reduceMotion() ? 0 : 315,
    )
  }
  function undo() {
    if (!active || !current.length || flying != null || shared?.busy || swipe.current) return
    if (ready || document.activeElement?.classList.contains('ds-undo')) played.current = true
    setSession({ ...session, current: current.slice(0, -1) })
  }
  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || flying != null || (e.target as Element).closest('button')) return
    swipe.current = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      time: e.timeStamp,
      distance: 0,
      velocity: 0,
      vote: 0,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.dataset.dragging = 'true'
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const s = swipe.current
    if (!s || s.id !== e.pointerId) return
    const dx = e.clientX - s.x,
      dy = e.clientY - s.y
    const el = e.currentTarget
    const vertical = Math.abs(dy) > Math.abs(dx)
    const distance = vertical ? Math.max(-dy, 0) : Math.abs(dx)
    const choice = vertical ? 2 : dx > 0 ? 1 : 0
    const speed = (distance - s.distance) / Math.max(1, e.timeStamp - s.time)
    s.velocity = s.vote === choice ? s.velocity * 0.35 + speed * 0.65 : speed
    s.vote = choice
    s.distance = distance
    s.time = e.timeStamp
    el.style.setProperty('--x', dx + 'px')
    el.style.setProperty('--y', (dy > 0 ? dy * 0.28 : dy) + 'px')
    el.style.setProperty('--rot', Math.max(-22, Math.min(22, dx / 11)) + 'deg')
    el.dataset.vote = String(choice)
    el.parentElement?.style.setProperty('--lift', String(Math.min(1, distance / 108)))
    el.style.setProperty('--strength', String(Math.min(1, distance / 70)))
  }
  function release(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const s = swipe.current
    if (!s || e.pointerId !== s.id) return
    const el = e.currentTarget
    swipe.current = null
    delete el.dataset.dragging
    delete el.dataset.vote
    el.parentElement?.style.removeProperty('--lift')
    const flick = s.distance > 34 && e.timeStamp - s.time < 85 && s.velocity > 0.47
    if (!cancel && (s.distance > Math.min(85, el.clientWidth * 0.24) || flick)) {
      vote(s.vote)
    } else {
      el.removeAttribute('style')
    }
  }
  const subhead = ready
    ? 'Your ballot'
    : done
      ? 'Your group picks'
      : session.pass
        ? 'Switch players'
        : (app ? active.name + ' · ' : '') + (current.length + 1) + ' of ' + deck.length
  return (
    <section
      className={'ds-block ds-vibe' + (app ? ' ds-app' : '')}
      id="vibe-match"
      aria-labelledby="ds-vibe-heading"
    >
      <div className="wrap ds-layout">
        <div className="ds-vibe-copy">
          <div className="kicker">
            <HeartStraightIcon weight="fill" size={24} />
            Vibe Match
          </div>
          <h2 id="ds-vibe-heading">
            Can’t decide?
            <br />
            Swipe together.
          </h2>
          <p>Discover what everyone actually wants to do. No awkward group chat negotiations.</p>
          <div className="ds-who">
            <Crew people={people} />
            <span>
              {shared
                ? shared.voted + ' of ' + people.length + ' voted'
                : app
                  ? 'Pass this device · ' + people.length + ' players'
                  : 'Demo · You, Maya, Leo & Jules'}
            </span>
          </div>
          <div className="ds-explain">
            {shared
              ? 'Vote on your device. Group scores appear once everyone submits.'
              : app
                ? 'Vote in turns. Pass the device before the next player starts. Only group scores are shown.'
                : 'Your friends have cast their sample votes. Swipe left to skip, right to like or up to love.'}
            {app && !shared && (
              <span>
                {' '}
                Local session.{' '}
                {storageOk
                  ? 'Your round is saved in this tab.'
                  : 'Storage unavailable. Keep this tab open.'}
              </span>
            )}
          </div>
          {app && !shared && !done && (
            <button
              className="ds-restart"
              type="button"
              disabled={flying !== null}
              onClick={() => {
                if (confirm('Replace this round and its votes?')) startOver()
              }}
            >
              Start a new round
            </button>
          )}
        </div>
        <div className="ds-stack-zone">
          <svg aria-hidden="true" className="ds-scribble" viewBox="0 0 584 420" fill="none">
            <path
              d="M36 270Q-32 215 35 169L469 53Q565 62 531 142T540 280Q575 279 561 235T458 263L262 370Q226 395 104 357"
              stroke="var(--white)"
              strokeDasharray="9 14"
              strokeLinecap="round"
              strokeWidth="4"
            />
            <path
              d="M30 109l-6-32M58 93l9-40m19 59 25-38M549 321l25 23m-47-2 12 31m-39-15-2 37"
              stroke="var(--forest)"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>
          {deck.length > 0 && (
            <span className="ds-counter" aria-live="polite">
              {subhead}
              {!ready && !done && !session.pass && card && (
                <span className="vm-announcement">
                  . {card.title}. {card.description}
                </span>
              )}
            </span>
          )}
          <div
            className={'ds-deck' + (done ? ' ds-finished' : '')}
            ref={ref}
            onKeyDown={(e) => {
              if (done || session.pass || e.repeat || e.altKey) return
              if (e.metaKey || e.ctrlKey) {
                if (e.key.toLowerCase() === 'z' && current.length && !e.shiftKey) {
                  e.preventDefault()
                  undo()
                }
                return
              }
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault()
                vote(e.key === 'ArrowLeft' ? 0 : e.key === 'ArrowRight' ? 1 : 2)
              }
            }}
          >
            {!deck.length || (!shared && deck.some((a) => !eligible(a, limits))) ? (
              <div className="ds-card ds-centered">
                <h3>No fitting ideas yet.</h3>
                <p>Try another time, group size or budget to include everyone.</p>
              </div>
            ) : ready && shared ? (
              <div className="ds-card ds-centered">
                <h3>All set?</h3>
                <p>Submit all {current.length} choices. You can undo your picks until you submit.</p>
                <button
                  className="ds-btn ds-primary"
                  disabled={shared.busy}
                  onClick={() => shared.submit(current)}
                >
                  Submit votes
                </button>
              </div>
            ) : done ? (
              <div className="ds-card ds-outcome" aria-live="polite" tabIndex={-1}>
                {winner ? (
                  <>
                    {winner.unanimous && <Burst />}
                    <div className="vm-result-art" style={{ backgroundColor: toyTone(winner.activity) }}>
                      <Toy key={winner.activity.id} activity={winner.activity} eager />
                    </div>
                    <Crew people={people} />
                    <strong className="ds-label">
                      {winner.unanimous ? 'It’s a vibe!' : 'Top group picks'}
                    </strong>
                    <h3>{winner.activity.title}</h3>
                    <p>
                      {winner.interested} of {people.length} interested
                      {winner.unanimous ? '' : ' · No unanimous vote'}
                    </p>
                    {results.length > 1 && (
                      <select
                        aria-label="Choose another group pick"
                        value={selection}
                        onChange={(e) => select(Number(e.target.value))}
                      >
                        {results.map((r, i) => (
                          <option value={i} key={r.activity.id}>
                            {r.activity.title} ({r.interested}/{people.length})
                          </option>
                        ))}
                      </select>
                    )}
                    <div className="ds-match-cost">
                      {slot}
                      <br />
                      Est. {estimate(winner.activity, people.length)} for the group
                    </div>
                    <Facts a={winner.activity} />
                    <details>
                      <summary>How to do it</summary>
                      <Details a={winner.activity} />
                    </details>
                    <Actions
                      key={winner.activity.id}
                      a={winner.activity}
                      props={props}
                      planText="Create plan"
                    />
                  </>
                ) : (
                  <>
                    <h3>Different vibes.</h3>
                    <p>No one picked these ideas. Try a different set together.</p>
                  </>
                )}
                {!shared && (
                  <button type="button" className="ds-restart" onClick={startOver}>
                    New round
                  </button>
                )}
              </div>
            ) : session.pass ? (
              <div className="ds-card ds-centered">
                <Avatar index={active.avatar} size={96} />
                <h3>Over to {active.name}.</h3>
                <p>Pass the device. The previous votes are hidden.</p>
                <button
                  type="button"
                  className="ds-btn ds-primary"
                  onClick={() => {
                    played.current = true
                    setSession({ ...session, pass: false })
                  }}
                >
                  Start voting <ArrowRightIcon weight="bold" />
                </button>
              </div>
            ) : (
              <div
                aria-label="Activity deck. Arrow left to skip, right to like, up to love."
                role="group"
                tabIndex={0}
              >
                <div className="vm-pile" data-advancing={flying ?? undefined}>
                  {deck.slice(current.length, current.length + 3).map((idea, depth) => {
                    const front = depth === 0
                    const favorite = Boolean(props.saved?.includes(idea.id))
                    return (
                      <div
                        key={idea.id}
                        className={front ? 'ds-swipe-area' : 'vm-upcoming'}
                        data-depth={depth}
                        aria-hidden={!front}
                        inert={!front}
                        data-flying={front ? (flying ?? undefined) : undefined}
                        onPointerDown={pointerDown}
                        onPointerMove={move}
                        onPointerUp={(e) => release(e)}
                        onPointerCancel={(e) => release(e, true)}
                        onLostPointerCapture={(e) => release(e, true)}
                      >
                        <div className={'ds-card' + (front ? ' ds-active-card' : '')}>
                          <div className="ds-card-image">
                            <Postcard activity={idea} />
                            <span>
                              Est. {estimate(idea)}
                              {idea.maxBudget ? ' each' : ''}
                            </span>
                            {front && (
                              <button
                                type="button"
                                className="vm-favorite"
                                aria-label={'Favorite ' + idea.title}
                                aria-pressed={favorite}
                                title={favorite ? 'Remove from saved ideas' : 'Save to favorites'}
                                disabled={flying !== null}
                                onClick={() => props.onSave(idea)}
                              >
                                <HeartIcon weight={favorite ? 'fill' : 'bold'} size={24} />
                              </button>
                            )}
                          </div>
                          <div className="vm-progress" aria-hidden>
                            {deck.map((a, i) => (
                              <i key={a.id} data-filled={i <= current.length + depth} />
                            ))}
                          </div>
                          <div className="ds-card-copy">
                            <div className="ds-label">{idea.moods.join(' · ')}</div>
                            <h3>{idea.title}</h3>
                            <p>{idea.description}</p>
                            <Facts a={idea} />
                          </div>
                          {front && (
                            <div className="ds-decision" aria-hidden>
                              <b>PASS</b>
                              <b>I'M IN</b>
                              <b>
                                <StarIcon weight="fill" />
                              </b>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  {flying === 2 && <Burst />}
                </div>
                <div className="ds-controls">
                  {answers.map((name, i) => (
                    <button
                      type="button"
                      className={'ds-choice ds-choice-' + i}
                      key={name}
                      aria-keyshortcuts={['ArrowLeft', 'ArrowRight', 'ArrowUp'][i]}
                      onClick={() => vote(i as Vote)}
                      aria-disabled={flying !== null}
                    >
                      {i === 0 ? (
                        <XIcon weight="bold" />
                      ) : i === 1 ? (
                        <CheckIcon weight="bold" />
                      ) : (
                        <HeartIcon weight="fill" />
                      )}
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {!done && !session.pass && current.length > 0 && (
            <button
              className="ds-undo"
              type="button"
              aria-keyshortcuts="Control+z Meta+z"
              disabled={shared?.busy || flying != null}
              onClick={undo}
            >
              <ArrowCounterClockwiseIcon weight="bold" />
              Undo vote
            </button>
          )}
          {done && winner?.unanimous && <StarFourIcon className="ds-sparkle" aria-hidden weight="fill" />}
        </div>
      </div>
    </section>
  )
}

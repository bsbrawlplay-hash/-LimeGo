import { useEffect, useRef, useState, type KeyboardEvent, type CSSProperties } from 'react'
import { bubbleDelay, type LimyBehavior, type BubbleId, type Gesture, type Target } from './behavior'
import { circle, swash, dateDigits } from './day'
import './living.css'

export function useLocalDay() {
  const [day, setDay] = useState(() => new Date().getDate())
  useEffect(() => {
    let timeout: number
    const update = () => {
      window.clearTimeout(timeout)
      const now = new Date()
      setDay(now.getDate())
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      // Recheck on focus and once per minute for time-zone or clock changes.
      timeout = window.setTimeout(update, Math.min(next.getTime() - now.getTime() + 100, 60000))
    }
    update()
    document.addEventListener('visibilitychange', update)
    window.addEventListener('focus', update)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('focus', update)
    }
  }, [])
  return day
}

// In reduced motion and no-WebGL mode the same printed date is placed on
// the original image, aligned to the stationery in its 1620 × 1458 render.
export function PosterDay({ day }: { day: number }) {
  return (
    <svg
      aria-hidden="true"
      shapeRendering="geometricPrecision"
      className="poster-date"
      viewBox="0 0 1620 1458"
    >
      <g transform="translate(1302 322) rotate(12.5) scale(.303 .284) translate(-384 -240)">
        <path fill="#ebe3d8" d="M-4 -16 H764 V489 H-4 Z" />
        <g stroke="#d45b1e" strokeLinecap="round" fill="none">
          <path strokeWidth={15} d={circle} />
          <path strokeWidth={6} d={swash} />
        </g>
        {dateDigits(day).map(({ x, d }) => (
          <path d={d} key={x} fill="#093827" fillRule="evenodd" transform={'translate(' + x + ' 104)'} />
        ))}
      </g>
    </svg>
  )
}

const ideas = [
  'Pack two lemonades for a sunset walk.',
  'Trade playlists over iced coffee.',
  'Host a blind summer fruit tasting.',
  'Pick a color for a photo scavenger hunt.',
  'Bring a board game to the park.',
  'Paint postcards for each other.',
  'Make a mystery sandwich for a friend.',
  'Mix a signature mocktail together.',
]

const bubblePositions: Record<BubbleId, [number, number, number]> = {
  high: [31.5, 11, 7.8],
  left: [7.4, 47.5, 10.9],
  right: [89, 46.2, 7],
  low: [12.8, 80.7, 6.4],
}
const bubbleNames = ['high', 'left', 'right', 'low'] as const

function Sparkles({ water = false }: { water?: boolean }) {
  return (
    <span className="limy-sparks" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => {
        const a = i * 2.3999 + 0.5
        const radius = (water ? 34 : 53) + (i % 4) * 10
        return (
          <i
            className={water ? 'drop' : 'spark'}
            key={i}
            style={
              {
                '--fly-x': Math.cos(a) * radius + 'px',
                '--fly-y': Math.sin(a) * radius + 'px',
                '--turn': (i % 2 ? -125 : 135) + 'deg',
                animationDelay: (i % 4) * 21 + 'ms',
              } as CSSProperties
            }
          />
        )
      })}
    </span>
  )
}

function BubbleButton({
  id,
  behavior,
  still,
  report,
}: {
  id: BubbleId
  behavior: LimyBehavior
  still: boolean
  report: (message: string) => void
}) {
  const [hidden, set] = useState(false)
  const [x, y, w] = bubblePositions[id]
  useEffect(() => {
    if (!hidden) return
    const timeout = setTimeout(() => set(false), bubbleDelay + 125)
    return () => clearTimeout(timeout)
  }, [hidden])
  return (
    <button
      type="button"
      tabIndex={-1}
      data-part={id}
      aria-label={'Pop the ' + id + ' bubble'}
      aria-disabled={hidden}
      className="limy-control bubble-hit"
      style={{ left: x + '%', top: y + '%', width: w + '%' }}
      onClick={() => {
        if (!hidden && behavior.pop(id)) {
          set(true)
          report('Pop!')
        }
      }}
    >
      {hidden && still && <span className="bubble-hide" aria-hidden="true" />}
      {hidden && <Sparkles water />}
    </button>
  )
}

function rove(event: KeyboardEvent<HTMLDivElement>) {
  if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'End', 'Home'].includes(event.key)) return
  const buttons = Array.from(event.currentTarget.querySelectorAll('button:not([aria-disabled="true"])'))
  if (!buttons.length) return
  const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1
  const index = buttons.findIndex((b) => b === event.target)
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? buttons.length - 1
        : (index + delta + buttons.length) % buttons.length
  event.preventDefault()
  ;(buttons[next] as HTMLButtonElement).focus({ preventScroll: true })
}

export function Hotspots({
  behavior,
  still,
  travel,
  motion,
}: {
  behavior: LimyBehavior
  still: boolean
  travel: boolean
  motion: boolean
}) {
  const [speech, setSpeech] = useState('')
  const [star, setStar] = useState(0)
  const [pop, setPop] = useState('')
  const previous = useRef(-1)
  const speechTimer = useRef(0)
  const navTimer = useRef(0)
  useEffect(
    () => () => {
      window.clearTimeout(speechTimer.current)
      window.clearTimeout(navTimer.current)
    },
    [],
  )
  function say(text: string, delay = 1650) {
    clearTimeout(speechTimer.current)
    setSpeech(text)
    speechTimer.current = window.setTimeout(() => setSpeech(''), delay)
  }
  function react(name: Gesture, label: string) {
    behavior.react(name)
    say(label)
  }
  function hover(prop: Target) {
    return {
      onPointerEnter: () => {
        behavior.hover = prop
      },
      onPointerLeave: () => {
        behavior.hover = null
      },
      onFocus: () => {
        behavior.hover = prop
      },
      onBlur: () => {
        behavior.hover = null
      },
    }
  }
  function calendar() {
    if (navTimer.current) return
    setSpeech('')
    behavior.flipAt = performance.now()
    behavior.hover = null
    navTimer.current = window.setTimeout(
      () => {
        navTimer.current = 0
        const demo = document.getElementById('how-it-works')
        if (demo) {
          demo.tabIndex = -1
          demo.focus({ preventScroll: true })
          demo.scrollIntoView({ behavior: motion ? 'smooth' : 'instant', block: 'start' })
        }
      },
      motion && !still ? 350 : 0,
    )
  }
  function idea() {
    behavior.drinkAt = performance.now()
    const choice =
      previous.current < 0
        ? Math.floor(Math.random() * ideas.length)
        : (previous.current + 1 + Math.floor(Math.random() * (ideas.length - 1))) % ideas.length
    previous.current = choice
    say(ideas[choice], 4200)
  }
  function sparkle() {
    const now = performance.now()
    if (now - behavior.starAt < 790) return
    behavior.starAt = now
    setStar(now)
    say('Make a wish!')
  }
  return (
    <div
      className="limy-buttons"
      role="toolbar"
      aria-label="Play with Limy. Use the arrow keys to choose a surprise."
      onKeyDown={rove}
    >
      <button
        type="button"
        className="play-with-limy"
        onClick={() => {
          behavior.react()
          say(travel ? 'Let’s go!' : 'Hey, friend!')
        }}
        aria-label={
          travel
            ? 'Say goodbye to Limy with a suitcase'
            : 'Say hi to Limy, a lime in sunglasses floating on a pool ring'
        }
      />
      {!travel && (
        <>
          <button
            type="button"
            tabIndex={-1}
            className="limy-control"
            data-part="shades"
            aria-label="Adjust sunglasses and wink"
            onClick={() => react('wink', 'Looking good!')}
          />
          <button
            type="button"
            tabIndex={-1}
            className="limy-control"
            data-part="leaf"
            aria-label="Flick Limy’s leaf"
            onClick={() => react('leaf', 'That tickles!')}
          />
          <button
            type="button"
            tabIndex={-1}
            className="limy-control"
            data-part="ring"
            aria-label="Bounce the swimming ring"
            onClick={() => react('press', 'Splash!')}
          />
          <button
            type="button"
            tabIndex={-1}
            className="limy-control"
            data-part="shoe-left"
            aria-label="Tap the left sneaker"
            onClick={() => react('kick', 'Let’s kick back!')}
          />
          <button
            type="button"
            tabIndex={-1}
            className="limy-control"
            data-part="shoe-right"
            aria-label="Tap the right sneaker"
            onClick={() => react('kick', 'Fancy footwork!')}
          />
          <button
            type="button"
            tabIndex={-1}
            className="limy-control"
            data-part="calendar"
            aria-label={
              'Show the availability calendar for ' +
              new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
            }
            onClick={calendar}
            {...hover('calendar')}
          >
            <span aria-hidden="true">What's your plan today?</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            className="limy-control"
            data-part="drink"
            aria-label="Get a random activity idea"
            onClick={idea}
            {...hover('drink')}
          />
        </>
      )}
      <button
        type="button"
        tabIndex={-1}
        className="limy-control"
        data-part="star"
        aria-label="Make a wish on the star"
        onClick={sparkle}
        {...hover('star')}
      >
        {star > 0 && <Sparkles key={star} />}
      </button>
      {bubbleNames.slice(0, travel ? 2 : 4).map((id) => (
        <BubbleButton key={id} behavior={behavior} id={id} report={setPop} still={still} />
      ))}
      <span className={'limy-note' + (speech ? ' note-on' : '')} role="status">
        {speech}
      </span>
      <span className="limy-sr" role="status">
        {pop}
      </span>
    </div>
  )
}

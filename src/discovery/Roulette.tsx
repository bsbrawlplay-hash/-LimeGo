import { useEffect, useRef, useState } from 'react'
import {
  ArrowsClockwiseIcon,
  CaretDownIcon,
  CheckIcon,
  DiceFiveIcon,
  MinusCircleIcon,
  PencilSimpleIcon,
  ShuffleIcon,
} from '@phosphor-icons/react'
import type { Activity } from './catalog'
import { recommend, estimate, wheelSlice, wheelTarget, type DiscoveryProps } from './engine'
import { Actions, criteria, defaults, Details, Facts, Filters, reduceMotion, Sheet } from './Shared'
import { Toy } from './Art'

const colors = ['#ffe580', '#83dcf5', '#ff9463', '#fffdf8', '#c1fa4c', '#ffb795', '#68d89a', '#fffdf8']
function point(deg: number, r: number) {
  const t = (deg * Math.PI) / 180
  return (200 + r * Math.sin(t)).toFixed(3) + ' ' + (200 - r * Math.cos(t)).toFixed(3)
}
function segment(size: number) {
  const half = 180 / size
  return (
    'M' +
    point(-half, 24) +
    ' L' +
    point(-half, 183) +
    ' A183 183 0 0 1 ' +
    point(half, 183) +
    ' L' +
    point(half, 24) +
    ' Z'
  )
}
export function WheelPanel({
  items,
  rotation,
  spinning,
  onSpin,
  disabled,
}: {
  disabled?: boolean
  items: Activity[]
  rotation: number
  spinning: boolean
  onSpin: () => void
}) {
  const wheelSize = items.length
  const degrees = 360 / wheelSize
  return (
    <div className={'ds-wheel-station' + (spinning ? ' ds-spinning' : '')}>
      <svg className="ds-orbit" viewBox="0 0 500 500" aria-hidden fill="none">
        <path
          d="M23 177Q-12 346 80 389T257 493M314 18Q487 1 490 192"
          stroke="#b56128"
          strokeOpacity=".63"
          strokeWidth="3"
          strokeDasharray="9 13"
          strokeLinecap="round"
        />
        <path d="M34 48 25 27 13 42 0 35l7 15L0 61l19-2L24 74l6-14 18 1-12-5 5-15Z" fill="var(--orange)" />
        <path
          d="M82 78 58 55m59 14-9-34m-54 78-36-8m404 305 25 20m-54 6 13 33m41-90 33 4"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
      <div className="ds-rim">
        <div className="ds-wheel" style={{ transform: 'rotate(' + rotation + 'deg)' }} aria-hidden>
          <svg viewBox="0 0 400 400" className="ds-track">
            <circle cx="200" cy="200" r="198" fill="#f76029" />
            <circle cx="200" cy="200" r="191.5" fill="none" stroke="#ffad59" strokeWidth="4" />
            <circle cx="200" cy="200" r="187" fill="#cd4718" />
            <circle
              cx="200"
              cy="200"
              r="182"
              fill={wheelSize === 1 ? colors[0] : wheelSize ? '#fffbdf' : '#fae8c8'}
            />
            {wheelSize > 1 &&
              items.map((a, i) => (
                <g key={a.id} transform={'rotate(' + i * degrees + ' 200 200)'}>
                  <path
                    d={segment(wheelSize)}
                    stroke="#fff9e6"
                    strokeWidth="5"
                    strokeLinejoin="round"
                    fill={colors[i]}
                  />
                </g>
              ))}
            <circle
              cx="200"
              cy="200"
              r="181"
              fill="none"
              stroke="#82511f"
              strokeOpacity=".105"
              strokeWidth="5"
            />
            {Array.from({ length: wheelSize || 8 }, (_, i) => (
              <g key={i} transform={'rotate(' + ((i + 0.5) * 360) / (wheelSize || 8) + ' 200 200)'}>
                <circle cx="200" cy="10" r="5.5" fill="#bb4118" />
                <circle cx="200" cy="9" r="4.2" fill="#ffe580" />
                <circle cx="199" cy="8" r="1.7" fill="white" />
              </g>
            ))}
          </svg>
          {items.map((a, i) => (
            <div
              key={a.id}
              className="ds-segment"
              data-activity={a.id}
              style={{ transform: 'rotate(' + i * degrees + 'deg)' }}
            >
              <Toy activity={a} />
            </div>
          ))}
          <div className="ds-sheen" />
        </div>
        <button
          type="button"
          className="ds-hub"
          aria-label="Spin the wheel"
          onClick={onSpin}
          disabled={!wheelSize || spinning || disabled}
        >
          Spin
        </button>
        <svg className="ds-pointer" viewBox="0 0 64 85" aria-hidden>
          <path
            fill="#072f22"
            d="M32 4Q66 4 61 34C59 53 43 70 34 82Q32 85 29 82C17 67 6 51 3 34Q-3 4 32 4Z"
          />
          <path
            fill="var(--forest)"
            d="M32 1Q66 1 61 31C59 50 43 67 34 79Q32 82 29 79C17 64 6 48 3 31Q-3 1 32 1Z"
          />
          <circle cx="32" cy="29" r="17" fill="#08251d" />
          <circle cx="32" cy="27" r="15" fill="var(--lime)" />
          <circle cx="27" cy="23" r="5" fill="#f7ffc9" />
        </svg>
      </div>
      <div className="ds-wheel-shade" />
    </div>
  )
}
function Builder({
  pool,
  items,
  auto,
  close,
  apply,
}: {
  pool: Activity[]
  items: Activity[]
  auto: boolean
  close: () => void
  apply: (ids: string[]) => void
}) {
  const [draft, update] = useState<string[]>(auto ? [] : items.map((a) => a.id))
  const [search, query] = useState('')
  return (
    <Sheet label="Make your wheel" onClose={close}>
      <p>Choose up to eight of the ideas that match your filters.</p>
      <input
        className="ds-search"
        aria-label="Search wheel ideas"
        type="search"
        placeholder="Search ideas"
        value={search}
        onChange={(e) => query(e.target.value)}
      />
      <div className="ds-builder">
        {pool
          .filter((a) => a.title.toLowerCase().includes(search.toLowerCase()))
          .map((a) => {
            const picked = draft.includes(a.id)
            return (
              <button
                type="button"
                aria-pressed={picked}
                key={a.id}
                disabled={!picked && draft.length >= 8}
                onClick={() => update(picked ? draft.filter((id) => id !== a.id) : [...draft, a.id])}
              >
                <Toy activity={a} />
                <span>{a.title}</span>
                {picked && <CheckIcon weight="bold" />}
              </button>
            )
          })}
        {!pool.some((a) => a.title.toLowerCase().includes(search.toLowerCase())) && (
          <p>No ideas match this search.</p>
        )}
      </div>
      <div className="ds-actions">
        <button
          className="ds-btn ds-primary"
          type="button"
          disabled={!draft.length}
          onClick={() => apply(draft)}
        >
          Use {draft.length} of 8 slots
        </button>
        <button className="ds-btn" type="button" onClick={() => update([])}>
          Clear picks
        </button>
      </div>
    </Sheet>
  )
}
export function Roulette(props: DiscoveryProps & { shareWheel?: (items: Activity[]) => void }) {
  const [filters, change] = useState(() => defaults({ ...props, participants: undefined }))
  const [excluded, exclude] = useState<string[]>([])
  const [custom, customize] = useState<string[] | null>(null)
  const [builder, build] = useState(false)
  const c = criteria(filters, props)
  const candidates = recommend({ ...c, exclude: [...excluded, ...(c.exclude ?? [])] })
  const eligible = candidates.map((r) => r.activity)
  const pool = custom ? custom.flatMap((id) => eligible.filter((a) => a.id === id)) : eligible
  const key = [custom ? 'custom' : 'auto', c.minPeople, c.maxPeople, ...pool.map((a) => a.id)].join('|')
  const [wheel, setWheel] = useState<{ key: string; items: Activity[] }>(() => ({
    key,
    items: wheelSlice(pool),
  }))
  const [spinning, spin] = useState(false)
  const [rotation, rotate] = useState(0)
  const [result, pick] = useState<Activity>()
  const timeout = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timeout.current), [])
  const auto = !custom
  if (wheel.key !== key) {
    clearTimeout(timeout.current)
    setWheel({ key, items: auto ? wheelSlice(pool) : pool })
    pick(undefined)
    spin(false)
  }
  const items = wheel.items
  const reason = result && candidates.find((x) => x.activity.id === result.id)?.reason
  function roll() {
    if (!items.length || spinning) return
    const index = Math.floor(Math.random() * items.length)
    pick(undefined)
    spin(true)
    rotate(wheelTarget(rotation, index, items.length))
    timeout.current = window.setTimeout(
      () => {
        pick(items[index])
        spin(false)
        window.dispatchEvent(new Event('freewhen:celebrate'))
      },
      reduceMotion() ? 0 : 2910,
    )
  }
  function shuffle() {
    if (spinning) return
    customize(null)
    setWheel({ key, items: wheelSlice(eligible) })
    pick(undefined)
  }
  function remove() {
    if (!result) return
    exclude([...excluded, result.id])
    if (custom) customize(custom.filter((id) => id !== result.id))
    pick(undefined)
  }
  function reset() {
    change(defaults({ ...props, participants: undefined }))
    customize(null)
    exclude([])
  }
  return (
    <section
      className={'ds-block ds-roulette' + (props.app ? ' ds-app' : '')}
      id="roulette"
      aria-labelledby="ds-roulette-heading"
    >
      <div className="wrap ds-layout">
        <div className="ds-roulette-copy">
          <div className="kicker">
            <DiceFiveIcon weight="fill" size={25} />
            Adventure Roulette
          </div>
          <h2 id="ds-roulette-heading">
            No plans?
            <br />
            Take a spin.
          </h2>
          <fieldset disabled={spinning}>
            <legend className="visually-hidden">Wheel preferences</legend>
            <Filters
              state={filters}
              set={(x) => {
                change(x)
                pick(undefined)
              }}
              count={props.participants?.length}
            />
          </fieldset>
          <div className="ds-roulette-buttons">
            <button
              type="button"
              className="ds-btn ds-spin-button"
              onClick={roll}
              disabled={spinning || !items.length}
            >
              {spinning ? 'Spinning…' : result ? 'Spin again' : 'Surprise us!'}
              <ArrowsClockwiseIcon weight="bold" />
            </button>
            <button
              type="button"
              className="ds-more"
              onClick={() => build(true)}
              disabled={spinning || !eligible.length}
            >
              <PencilSimpleIcon weight="bold" />
              {custom ? 'Edit wheel' : 'Custom wheel'}
            </button>
          </div>
          {props.shareWheel && (
            <button
              className="ds-btn"
              type="button"
              disabled={spinning || items.length < 2 || items.length > 8}
              onClick={() => props.shareWheel?.(items)}
            >
              Share wheel with selected friends
            </button>
          )}
          <div className="ds-filter-summary">
            <span role="status">
              {pool.length
                ? auto
                  ? items.length + ' of ' + eligible.length + ' eligible ideas'
                  : 'Custom · ' + pool.length + ' eligible picks'
                : 'No matching ideas. Try wider filters.'}
            </span>
            <button type="button" disabled={spinning} onClick={reset}>
              Reset
            </button>
          </div>
          {props.windowLabel && <div className="ds-explain">Shared time · {props.windowLabel}</div>}
          {excluded.length > 0 && (
            <button type="button" className="ds-restart" disabled={spinning} onClick={() => exclude([])}>
              Restore {excluded.length} removed
            </button>
          )}
        </div>
        <div className="ds-machine">
          <WheelPanel items={items} rotation={rotation} spinning={spinning} onSpin={roll} />
          <div className="ds-wheel-list">
            <details>
              <summary>
                On the wheel <CaretDownIcon weight="bold" />
              </summary>
              <ol>
                {items.map((a) => (
                  <li key={a.id}>
                    <Toy activity={a} />
                    {a.title}
                  </li>
                ))}
              </ol>
              {items.length === 0 && <p>No eligible ideas</p>}
            </details>
            {(eligible.length > 8 || custom) && (
              <button type="button" disabled={spinning} onClick={shuffle}>
                <ShuffleIcon weight="bold" />
                {custom ? 'Automatic wheel' : 'Shuffle ideas'}
              </button>
            )}
          </div>
        </div>
      </div>
      {builder && (
        <Builder
          pool={eligible}
          items={items}
          auto={auto}
          close={() => build(false)}
          apply={(ids) => {
            customize(ids)
            pick(undefined)
            build(false)
          }}
        />
      )}
      {result && (
        <Sheet label="Your next adventure" onClose={() => pick(undefined)}>
          <div className="ds-win">
            <Toy activity={result} />
            <div>
              <h3>{result.title}</h3>
              <p>{result.description}</p>
            </div>
          </div>
          <Facts a={result} />
          <p className="ds-explain">
            <b>Est. {estimate(result)} per person</b> · {reason}
          </p>
          <details>
            <summary>How to do it</summary>
            <Details a={result} />
          </details>
          <Actions a={result} props={props} onPlan={() => pick(undefined)} />
          <div className="ds-actions">
            <button type="button" onClick={roll} className="ds-more">
              <ArrowsClockwiseIcon weight="bold" /> Spin again
            </button>
            <button type="button" onClick={remove} className="ds-more">
              <MinusCircleIcon weight="bold" />
              Remove this idea
            </button>
          </div>
        </Sheet>
      )}
    </section>
  )
}

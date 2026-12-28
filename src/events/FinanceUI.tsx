import { useContext, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react'
import { PencilSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Hub } from '../app/context'
import { categories, digits, money, usage } from './money'
import type { Session } from './shared'

const categoryColors = ['#c1fa4c', '#ff976a', '#83dcf5', '#ffe580', '#ffb795', '#71e5a7']

export function percentText(n: number) {
  // Never round a pending goal up to 100% or hide a small overrun.
  if (n > 0 && n < 0.1) return '<0.1%'
  if (n > 100 && n < 100.1) return '>100%'
  return Math.floor(n * 10) / 10 + '%'
}

export function Count({ value, currency }: { value: number; currency: string }) {
  const { me } = useContext(Hub) ?? {}
  const allow = me?.privacy.motion !== false
  const format = useMemo(() => {
    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency })
    const divisor = 10 ** digits(currency)
    return (n: number) => formatter.format(n / divisor)
  }, [currency])
  const [count, setCount] = useState(value)
  const previous = useRef(value)
  useEffect(() => {
    const from = previous.current
    if (
      !allow ||
      document.hidden ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      value <= from
    ) {
      previous.current = value
      setCount(value)
      return
    }
    const start = performance.now()
    let timer = 0
    function frame(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / 650))
      const next = Math.round(from + (value - from) * (1 - Math.pow(1 - t, 3)))
      previous.current = next
      setCount(next)
      if (t < 1) timer = requestAnimationFrame(frame)
    }
    timer = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(timer)
  }, [value, allow])
  return (
    <span className="lg-count">
      <span aria-hidden="true">{format(count)}</span>
      <span className="visually-hidden">{format(value)}</span>
    </span>
  )
}

export function CoinBurst({ large = false }: { large?: boolean }) {
  return (
    <span className={'lg-burst' + (large ? ' lg-burst-goal' : '')} aria-hidden>
      {Array.from({ length: large ? 16 : 7 }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--angle': (i / (large ? 16 : 7)) * 360 + 'deg',
              '--reach': -(large ? 74 : 35) * (1 + (i % 3) / 4) + 'px',
              '--delay': (i % 4) * 37 + 'ms',
            } as CSSProperties
          }
        >
          {i % 3 === 0 ? <img src="/art/toys/coin.webp" alt="" /> : <b />}
        </i>
      ))}
    </span>
  )
}

// A compact concerned pose, reserved for actual overspending.
function Concerned() {
  const id = useId()
  return (
    <svg
      width="52"
      height="53"
      viewBox="0 0 88 90"
      className="lg-concern"
      role="img"
      aria-label="Concerned Limy"
    >
      <defs>
        <radialGradient id={id} cx=".32" cy=".28" r=".84">
          <stop stopColor="#e9ff8d" />
          <stop offset=".58" stopColor="#b5f42a" />
          <stop offset="1" stopColor="#78af13" />
        </radialGradient>
      </defs>
      <g transform="rotate(-9 42 50)">
        <path d="M44 21Q34 1 20 6Q22 26 44 21" fill="#38c87a" />
        <path d="M43 22Q45 1 68 3Q64 23 43 22" fill="#89df4e" />
        <path
          d="M43 17C23 17 8 35 8 52C8 74 21 83 43 83C66 83 79 73 79 52C79 34 62 17 43 17"
          fill={'url(#' + id + ')'}
        />
        <g strokeWidth="4.4" stroke="#ff7139" fill="#4b241b" strokeLinejoin="round">
          <path d="M8 41Q28 36 39 41Q37 58 24 59Q12 60 8 41Z M47 41Q61 36 78 41Q75 60 61 59Q49 59 47 41ZM39 44Q43 42 47 44" />
        </g>
        <g strokeLinecap="round" fill="none" strokeWidth="3.5">
          <path stroke="#fffdf8" d="M18 46l6-2M57 46l6-2" />
          <path stroke="#153c2e" d="M24 34q7-1 10-6M52 28q3 5 10 6M34 70q9-10 18 0" />
        </g>
      </g>
      <path d="M77 13C74 19 69 23 71 28C73 33 82 31 82 25Q82 21 77 13Z" fill="#83dcf5" />
    </svg>
  )
}

type BudgetProps = {
  session: Session
  paid: number
  planned: number
  spending: Record<string, number>
  edit: () => void
}
export function BudgetSummary({ session: s, paid, planned, spending, edit }: BudgetProps) {
  const { event: e, host, cancelled } = s
  const { me } = useContext(Hub) ?? {}
  const format = (n: number) => money(n, e.currency)
  const { remaining, over, fill, percent, level } = usage(paid, e)
  const previous = useRef(paid)
  const [deposit, setDeposit] = useState(0)
  useEffect(() => {
    if (paid > previous.current && !over) setDeposit((k) => k + 1)
    previous.current = paid
  }, [paid, over])
  const available = e.budget - paid - planned
  return (
    <article className="ev-finance lg-spent" data-level={level} aria-label="Event budget">
      <div className="ev-line">
        <div>
          <small>Total spent · {e.currency}</small>
          <h2>
            <Count value={paid} currency={e.currency} />
            {deposit > 0 && !over && (
              <img key={deposit} className="lg-paid-coin" alt="" src="/art/toys/coin.webp" />
            )}
          </h2>
        </div>
        <div>
          <small>{remaining === null ? 'No budget set' : 'Event budget'}</small>
          {remaining !== null && <h3>{format(e.budget)}</h3>}
          {host && !cancelled && (
            <button className="ev-link" onClick={edit}>
              <PencilSimpleIcon />
              {remaining === null ? 'Set budget' : 'Edit budget'}
            </button>
          )}
        </div>
      </div>
      {remaining !== null ? (
        <div className="lg-meter-area">
          <div className="ev-line" aria-live="polite">
            {over > 0 ? (
              <strong className="lg-over">
                <WarningCircleIcon weight="fill" aria-hidden />
                {format(over)} over budget
              </strong>
            ) : (
              <strong>{format(remaining)} left</strong>
            )}
            <small>{percent === null ? 'Zero budget' : percentText(percent) + ' spent'}</small>
          </div>
          <div
            className="ev-meter"
            role="meter"
            aria-label="Spending progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fill}
            aria-valuetext={format(paid) + ' spent on a ' + format(e.budget) + ' budget'}
          >
            <i style={{ width: fill + '%' }} />
          </div>
          {over > 0 ? (
            <div className="lg-exceeded">
              {me?.privacy.companion !== false && <Concerned />}
              <small>Check the costs with your crew or revise the budget.</small>
            </div>
          ) : (
            e.budget > 0 && (
              <small>About {format(Math.round(e.budget / e.participants.length))} per invitee</small>
            )
          )}
        </div>
      ) : (
        <small className="lg-no-budget">
          Record costs freely, or {host ? 'set' : 'ask the organizer to set'} a limit to track spending.
        </small>
      )}
      {(paid > 0 || planned > 0) && (
        <div className="ev-row lg-cost-key">
          {categories.map(
            (key, i) =>
              spending[key] > 0 && (
                <small key={key}>
                  <i style={{ background: categoryColors[i] }} />
                  {key} {format(spending[key])}
                </small>
              ),
          )}
          {planned > 0 && (
            <small className="lg-projected">
              Estimates · {format(planned)}
              {remaining !== null
                ? ' · ' + format(Math.abs(available)) + (available < 0 ? ' over' : ' left') + ' if paid'
                : ''}
            </small>
          )}
        </div>
      )}
    </article>
  )
}

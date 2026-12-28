import { useId, useRef, useState, type InputHTMLAttributes } from 'react'
import {
  CalendarDotsIcon,
  CaretLeftIcon,
  CaretRightIcon,
  MinusIcon,
  PlusIcon,
  ClockIcon,
} from '@phosphor-icons/react'
import { shift, weekday } from '../time/overlap'
import { timeInput } from '../events/calendar'
import './controls.css'

export const shortcuts = (day: string) => [
  ['Today', day],
  ['Tomorrow', shift(day, 1)],
  ['This weekend', shift(day, Math.max(0, 5 - weekday(day)))],
]
const pad = (n: number) => String(n).padStart(2, '0')
const dateOf = (day: string) => new Date(day + 'T12:00:00Z')
const readable = (day: string, full = true) =>
  dateOf(day).toLocaleDateString('en-US', {
    day: full ? 'numeric' : undefined,
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
const monthOf = (day: string, offset = 0) => {
  const date = dateOf(day.slice(0, 7) + '-01')
  date.setUTCMonth(date.getUTCMonth() + offset)
  return date.toISOString().slice(0, 10)
}
// Keep the native field as the single form value for validation, autofill and direct keyboard entry.
function commit(node: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(node, value)
  node.dispatchEvent(new Event('input', { bubbles: true }))
  if (!node.closest('.no-motion') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    node.animate(
      [
        { opacity: 0.6, transform: 'translateY(2px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 150 },
    )
}
type FieldProps = InputHTMLAttributes<HTMLInputElement> & { zone?: string }
export function Control({ zone, ...props }: FieldProps) {
  const input = useRef<HTMLInputElement>(null!)
  if (props.type === 'number') {
    const nudge = (n: number) => {
      const el = input.current
      const before = el.value
      if (el.step === 'any') {
        const newValue = Number(before || 0) + n
        const lower = el.min === '' ? -Infinity : Number(el.min)
        const upper = el.max === '' ? Infinity : Number(el.max)
        commit(el, String(Math.min(upper, Math.max(lower, Number(newValue.toFixed(6))))))
        return
      }
      el.stepUp(n)
      if (el.value !== before) commit(el, el.value)
    }
    return (
      <span className="lg-number">
        {!props.readOnly && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Decrease"
            disabled={props.disabled}
            onClick={() => nudge(-1)}
          >
            <MinusIcon weight="bold" />
          </button>
        )}
        <input ref={input} {...props} />
        {!props.readOnly && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Increase"
            disabled={props.disabled}
            onClick={() => nudge(1)}
          >
            <PlusIcon weight="bold" />
          </button>
        )}
      </span>
    )
  }
  return <DateField {...props} zone={zone} />
}
function DateField({ zone, ...props }: FieldProps) {
  const input = useRef<HTMLInputElement>(null!),
    panel = useRef<HTMLSpanElement>(null!),
    button = useRef<HTMLButtonElement>(null!)
  const id = useId(),
    hasDay = props.type !== 'time',
    hasClock = props.type !== 'date'
  const [open, setOpen] = useState(false),
    [day, setDay] = useState(''),
    [focus, move] = useState(''),
    [clock, time] = useState('18:00')
  const today = timeInput(Date.now(), zone).slice(0, 10),
    month = monthOf(focus || today)
  const min = String(props.min ?? '').slice(0, 10),
    max = String(props.max ?? '').slice(0, 10)
  const blocked = (v: string) => Boolean((min && v < min) || (max && v > max))
  const hide = () => {
    panel.current.hidePopover()
    button.current.focus()
  }
  function show() {
    if (open) {
      hide()
      return
    }
    const field = input.current.value
    const date =
      (hasDay && field.slice(0, 10)) || (min && min > today ? min : max && max < today ? max : today)
    setDay(date)
    move(date)
    time((hasDay ? field.slice(11) : field) || '18:00')
    panel.current.showPopover()
    setOpen(true)
    requestAnimationFrame(() => {
      const node = panel.current
      if (!node) return
      const r = input.current.getBoundingClientRect()
      node.style.left = Math.max(8, Math.min(r.left, innerWidth - node.offsetWidth - 8)) + 'px'
      node.style.top =
        Math.max(
          8,
          Math.min(
            innerHeight - node.offsetHeight - 8,
            r.bottom + node.offsetHeight + 12 < innerHeight ? r.bottom + 6 : r.top - node.offsetHeight - 6,
          ),
        ) + 'px'
      node.querySelector<HTMLElement>('[tabindex="0"],select')?.focus({ preventScroll: true })
    })
  }
  function pick(date: string) {
    setDay(date)
    move(date)
    if (!hasClock) {
      commit(input.current, date)
      hide()
    }
  }
  return (
    <span className="lg-date">
      <input {...props} ref={input} />
      {typeof HTMLElement.prototype.showPopover === 'function' && (
        <>
          <button
            type="button"
            ref={button}
            disabled={props.readOnly || props.disabled}
            aria-expanded={open}
            aria-controls={id}
            aria-haspopup="dialog"
            aria-label={hasDay ? 'Open calendar' : 'Choose time'}
            onClick={show}
          >
            {hasDay ? <CalendarDotsIcon weight="bold" /> : <ClockIcon weight="bold" />}
          </button>
          <span
            ref={panel}
            id={id}
            role="dialog"
            aria-label={hasDay ? 'Pick a date' : 'Pick a time'}
            popover="auto"
            className="lg-calendar"
            onToggle={(e) => setOpen(e.currentTarget.matches(':popover-open'))}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                hide()
              }
            }}
            onClick={(e) => {
              if (!(e.target as Element).closest('button, select, option')) e.preventDefault()
            }}
          >
            {open && (
              <>
                {hasDay && (
                  <>
                    <span className="lg-month">
                      <button
                        type="button"
                        aria-label="Previous month"
                        disabled={!!min && month <= monthOf(min)}
                        onClick={() => move(monthOf(month, -1))}
                      >
                        <CaretLeftIcon />
                      </button>
                      <b aria-live="polite">{readable(month, false)}</b>
                      <button
                        type="button"
                        aria-label="Next month"
                        disabled={!!max && month >= monthOf(max)}
                        onClick={() => move(monthOf(month, 1))}
                      >
                        <CaretRightIcon />
                      </button>
                    </span>
                    <span className="lg-weeks" key={month}>
                      {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((w) => (
                        <small key={w}>{w}</small>
                      ))}
                      {Array.from({ length: 42 }, (_, i) => shift(month, i - weekday(month))).map((d, i) =>
                        monthOf(d) !== month ? (
                          i < 7 ? (
                            <span key={d} />
                          ) : null
                        ) : (
                          <button
                            key={d}
                            type="button"
                            data-day={d}
                            aria-label={readable(d)}
                            aria-pressed={day === d}
                            aria-current={d === today ? 'date' : undefined}
                            disabled={blocked(d)}
                            tabIndex={focus === d || (blocked(focus) && d === min) ? 0 : -1}
                            onClick={() => pick(d)}
                            onKeyDown={(e) => {
                              const delta = (
                                { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1 } as Record<
                                  string,
                                  number
                                >
                              )[e.key]
                              if (!delta) return
                              e.preventDefault()
                              const next = shift(d, delta)
                              if (blocked(next)) return
                              move(next)
                              requestAnimationFrame(() =>
                                panel.current
                                  ?.querySelector<HTMLElement>('[data-day="' + next + '"]')
                                  ?.focus(),
                              )
                            }}
                          >
                            {+d.slice(8)}
                          </button>
                        ),
                      )}
                    </span>
                    <span className="lg-shortcuts">
                      {shortcuts(today).map(([label, value]) => (
                        <button
                          disabled={blocked(value)}
                          type="button"
                          key={label}
                          onClick={() => pick(value)}
                        >
                          {label}
                        </button>
                      ))}
                    </span>
                  </>
                )}
                {hasClock && (
                  <>
                    <span className="lg-clock">
                      {[24, 60].map((length, i) => (
                        <select
                          key={length}
                          aria-label={i ? 'Minutes' : 'Hours'}
                          value={clock.split(':')[i]}
                          onChange={(e) =>
                            time(i ? clock.slice(0, 3) + e.target.value : e.target.value + clock.slice(2))
                          }
                        >
                          {Array.from({ length }, (_, j) => (
                            <option key={j}>{pad(j)}</option>
                          ))}
                        </select>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          commit(input.current, (hasDay ? day + 'T' : '') + clock)
                          hide()
                        }}
                      >
                        Done
                      </button>
                    </span>
                    <span className="lg-shortcuts">
                      {['09:00', '12:00', '18:00', '20:00'].map((v) => (
                        <button type="button" key={v} aria-pressed={clock === v} onClick={() => time(v)}>
                          {v}
                        </button>
                      ))}
                    </span>
                  </>
                )}
              </>
            )}
          </span>
        </>
      )}
    </span>
  )
}

export function BudgetPicker({
  value,
  onChange,
  currency = 'USD',
  label = 'Budget',
  max = 100000,
  whole = false,
}: {
  value: string
  onChange: (v: string) => void
  currency?: string
  label?: string
  max?: number
  whole?: boolean
}) {
  const field = useRef<HTMLInputElement>(null!)
  const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 0 })
  return (
    <div className="lg-budget">
      <div>
        <b>{label}</b>
        <strong key={value + currency}>
          {value === '' ? 'Optional' : +value === 0 ? 'Free' : fmt.format(+value)}
        </strong>
      </div>
      <input
        type="range"
        aria-label={label + ' slider'}
        min={0}
        max={Math.min(max, Math.max(100, Math.ceil(+value / 50) * 50))}
        value={+value || 0}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="lg-shortcuts">
        {[0, 10, 25, 50].map((v) => (
          <button
            type="button"
            key={v}
            aria-pressed={value !== '' && +value === v}
            onClick={() => onChange(String(v))}
          >
            {v ? fmt.format(v) : 'Free'}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            field.current.focus()
            field.current.select()
          }}
        >
          Custom
        </button>
      </div>
      <input
        ref={field}
        aria-label={label + ' amount'}
        placeholder={'Custom amount · ' + currency}
        type="number"
        min={0}
        max={max}
        step={whole ? 1 : 'any'}
        inputMode={whole ? 'numeric' : 'decimal'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

import { Fragment, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { CheckIcon, CursorClickIcon } from '@phosphor-icons/react'
import { dateOf, days, hours, slot, type Participant } from './schedule'

interface GridProps {
  monday: string
  people: Participant[]
  activeId: number
  onChange: (slots: number[]) => void
}

interface Stroke {
  pointer: number
  add: boolean
  selected: Set<number>
  last: number
}

function columnOf(time: number) {
  return Math.floor(time / hours.length)
}

function rowOf(time: number) {
  return time % hours.length
}

function heatLevel(count: number, total: number) {
  if (count === 0) return 0
  if (count === total) return 4
  return Math.min(3, Math.max(1, Math.round((count * 4) / total)))
}

export function AvailabilityGrid({ monday, people, activeId, onChange }: GridProps) {
  const hint = useId()
  const current = people.find((person) => person.id === activeId)!
  const [focus, setFocus] = useState(0)
  const paint = useRef<Stroke | null>(null)
  const container = useRef<HTMLDivElement>(null)

  function toggle(time: number) {
    onChange(
      current.free.includes(time)
        ? current.free.filter((entry) => entry !== time)
        : [...current.free, time],
    )
  }

  function start(event: PointerEvent<HTMLButtonElement>, time: number) {
    if (!event.isPrimary || event.button !== 0 || paint.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.focus({ preventScroll: true })
    const stroke = {
      pointer: event.pointerId,
      selected: new Set(current.free),
      add: !current.free.includes(time),
      last: time,
    }
    paint.current = stroke
    fill(stroke, time)
  }

  function fill(stroke: Stroke, time: number) {
    const column = columnOf(stroke.last)
    const row = rowOf(stroke.last)
    const dx = columnOf(time) - column
    const dy = rowOf(time) - row
    // Fill skipped squares even when a quick swipe delivers sparse pointer events.
    const steps = Math.max(1, Math.abs(dx), Math.abs(dy))
    for (let i = 1; i <= steps; i++) {
      const cell = slot(Math.round(column + (i * dx) / steps), Math.round(row + (i * dy) / steps))
      if (stroke.add) stroke.selected.add(cell)
      else stroke.selected.delete(cell)
    }
    stroke.last = time
    onChange([...stroke.selected])
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const stroke = paint.current
    if (!stroke || stroke.pointer !== event.pointerId) return
    const cell = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-slot]')
    if (!cell || !event.currentTarget.contains(cell)) return
    const time = Number(cell.dataset.slot)
    if (time !== stroke.last) fill(stroke, time)
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    if (paint.current?.pointer === event.pointerId) paint.current = null
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, day: number, row: number) {
    const horizontal = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const vertical = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (!horizontal && !vertical) return
    event.preventDefault()
    const x = day + horizontal
    const y = row + vertical
    if (x < 0 || x >= days.length || y < 0 || y >= hours.length) return
    const next = slot(x, y)
    container.current?.querySelector<HTMLButtonElement>('[data-slot="' + next + '"]')?.focus()
    if (event.shiftKey && current.free.includes(next) !== current.free.includes(slot(day, row)))
      toggle(next)
  }

  return (
    <>
      <div
        className="fw-week"
        ref={container}
        role="group"
        aria-label="Availability, one hour per square"
        aria-describedby={hint}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
      >
        <span />
        {days.map((day, column) => (
          <span key={day} className="fw-day" aria-hidden="true">
            {day.slice(0, 3)}
            <strong>{dateOf(monday, column).getDate()}</strong>
          </span>
        ))}
        {hours.map((hour, row) => (
          <Fragment key={hour}>
            <span className="fw-hour" aria-hidden="true">
              {hour} PM
            </span>
            {days.map((day, column) => {
              const time = slot(column, row)
              const count = people.filter((person) => person.free.includes(time)).length
              const checked = current.free.includes(time)
              const label =
                day + ', ' + hour + '–' + (hour + 1) + ' PM, ' + count + ' of ' + people.length + ' free'
              return (
                <button
                  type="button"
                  key={day}
                  data-slot={time}
                  data-heat={heatLevel(count, people.length)}
                  className="fw-cell"
                  aria-pressed={checked}
                  aria-label={label}
                  title={label}
                  tabIndex={focus === time ? 0 : -1}
                  onFocus={() => setFocus(time)}
                  onPointerDown={(event) => start(event, time)}
                  onKeyDown={(event) => navigate(event, column, row)}
                  onClick={(event) => {
                    if (event.detail === 0) toggle(time)
                  }}
                >
                  {checked && <CheckIcon size={17} weight="bold" aria-hidden="true" />}
                </button>
              )
            })}
          </Fragment>
        ))}
      </div>
      <div className="fw-grid-note">
        <span>
          <CursorClickIcon weight="bold" size={17} aria-hidden="true" />
          Drag to mark hours
        </span>
        <span aria-label="Darker green means more people are free">
          Fewer{' '}
          <span className="fw-ramp" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((level) => (
              <i key={level} data-heat={level} />
            ))}
          </span>{' '}
          More
        </span>
      </div>
      <span id={hint} className="fw-sr">
        Use arrow keys to move. Press Space to toggle availability. Shift and arrows extend a selection.
      </span>
    </>
  )
}

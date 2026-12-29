import { at } from '../paths'
import { Control } from '../components/Controls'
import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { CaretLeftIcon, CaretRightIcon, CheckIcon } from '@phosphor-icons/react'
import {
  available,
  daySlots,
  displayTime,
  local,
  overlap,
  shift,
  step,
  weekday,
  windowLabel,
} from './overlap'
import { parseTime } from '../events/calendar'
import { toggle, visible } from '../data/model'
import { useApp } from '../app/context'
import { Button, Empty, Heading, Panel, People } from '../app/ui'
const clock = (slot: number) =>
  String(Math.floor(slot / 4)).padStart(2, '0') + ':' + String((slot % 4) * 15).padStart(2, '0')
const hour = (n: number) =>
  String(Math.floor(n / 4) % 12 || 12) + (n % 4 ? ':' + String((n % 4) * 15) : '') + (n < 48 ? ' AM' : ' PM')
function wall(day: string, slot: number, zone: string) {
  try {
    return parseTime(day + 'T' + clock(slot), zone)
  } catch {
    return null
  }
}
export function CalendarPage() {
  const { db, me, update, plan } = useApp()
  const today = local(Date.now(), me.zone).day
  const [first, setFirst] = useState(today)
  const [days, span] = useState(7)
  const [offset, move] = useState(0)
  const [gap, interval] = useState(4)
  const [period, setPeriod] = useState(3)
  const [duration, setDuration] = useState(60)
  const [weekly, repeat] = useState(true)
  const [selected, select] = useState<string[]>(() => {
    const circle = db.circles.find(
      (c) => c.id === new URLSearchParams(location.search).get('circle') && c.members.includes(me.id),
    )
    return db.profiles
      .filter((p) => p.id !== me.id)
      .filter((p) => circle?.members.includes(p.id) && visible(db, p, me.id, 'availability'))
      .map((p) => p.id)
  })
  const [required, requirePeople] = useState<string[]>([])
  const [min, setMin] = useState(selected.length + 1)
  const allowed = useMemo(
    () => db.profiles.filter((p) => p.id !== me.id && visible(db, p, me.id, 'availability')),
    [db, me.id],
  )
  const team = useMemo(() => allowed.filter((p) => selected.includes(p.id)), [allowed, selected])
  const changeTeam = (ids: string[]) => {
    select(ids)
    requirePeople(required.filter((id) => ids.includes(id)))
    setMin(ids.length + 1)
  }
  const dates = Array.from({ length: Math.min(7, days - offset) }, (_, i) => shift(first, i + offset))
  const rows = Array.from({ length: 24 / gap }, (_, i) => period * 24 + i * gap)
  const matches = useMemo(() => {
    const from = wall(first, 0, me.zone),
      end = wall(shift(first, days), 0, me.zone)
    if (!from || !end) return []
    return overlap(
      [me, ...team],
      Math.max(Date.now(), from),
      end,
      [me.id, ...required.filter((id) => team.some((p) => p.id === id))],
      Math.min(team.length + 1, min),
      duration,
    )
  }, [first, days, me, team, required, min, duration])
  const cells = useMemo(
    () =>
      dates.map((day) =>
        rows.map((q) => {
          const t = wall(day, q, me.zone),
            set = daySlots(me, day)
          const mine = Array.from({ length: gap }, (_, i) => set.includes(q + i))
          const count =
            t === null ? 0 : team.filter((p) => mine.every((_, i) => available(p, t + i * step))).length
          const on = mine.every(Boolean)
          return { t, count, on, partial: !on && mine.some(Boolean), q, day }
        }),
      ),
    [first, days, offset, period, gap, me, team],
  )
  const paint = useRef<{ pointer: number; add: boolean; keys: Set<string>; last: [number, number] } | null>(
    null,
  )
  const [strokes, preview] = useState<Set<string>>(new Set())
  const key = (x: number, y: number) => x + ',' + y
  function start(e: PointerEvent<HTMLButtonElement>, x: number, y: number) {
    if (e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.focus({ preventScroll: true })
    const keys = new Set([key(x, y)])
    paint.current = { pointer: e.pointerId, add: !cells[x][y].on, keys, last: [x, y] }
    preview(keys)
  }
  function brush(e: PointerEvent) {
    const s = paint.current
    if (!s || s.pointer !== e.pointerId) return
    const address = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-quarter]')
      ?.dataset.quarter
    if (!address) return
    const [x, y] = address.split(',').map(Number),
      [a, b] = s.last
    const steps = Math.max(Math.abs(x - a), Math.abs(y - b))
    if (!steps) return
    for (let i = 1; i <= steps; i++) {
      const u = Math.round(a + (i * (x - a)) / steps),
        v = Math.round(b + (i * (y - b)) / steps)
      if (cells[u][v].t !== null) s.keys.add(key(u, v))
    }
    s.last = [x, y]
    preview(new Set(s.keys))
  }
  function apply(keys: Set<string>, add: boolean) {
    update((_, p) => {
      for (const address of keys) {
        const [x, y] = address.split(',').map(Number),
          { day, q } = cells[x][y]
        const values = new Set(weekly ? p.weekly : daySlots(p, day))
        for (let i = 0; i < gap; i++) {
          const n = (weekly ? weekday(day) * 96 : 0) + q + i
          if (add) values.add(n)
          else values.delete(n)
        }
        if (weekly) p.weekly = [...values]
        else p.exceptions[day] = [...values]
      }
    })
  }
  function finish(cancel = false) {
    const s = paint.current
    if (s && !cancel) apply(s.keys, s.add)
    paint.current = null
    preview(new Set())
  }
  return (
    <>
      <Heading label={me.zone.replaceAll('_', ' ')}>Find your time</Heading>
      <div className="ap-calendar">
        <Panel>
          <div className="ap-row">
            <h2>Availability</h2>
            <div className="ap-pills">
              {['Weekly', 'Specific dates'].map((s, i) => (
                <button key={s} aria-pressed={weekly === (i === 0)} onClick={() => repeat(!i)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <p>
            {weekly
              ? 'Drag to set your repeating week. A dated override wins until you reset it.'
              : 'Edit just the dates shown here. Reset an override to use your usual week.'}
          </p>
          <div className="ap-fields">
            <label>
              From
              <Control
                zone={me.zone}
                type="date"
                value={first}
                min={today}
                max={shift(today, 365)}
                onChange={(e) => {
                  if (e.target.value >= today && e.target.value <= shift(today, 365)) {
                    move(0)
                    setFirst(e.target.value)
                  }
                }}
              />
            </label>
            <label>
              Search range
              <select
                value={days}
                onChange={(e) => {
                  span(+e.target.value)
                  move(0)
                }}
              >
                {[3, 7, 14, 28].map((i) => (
                  <option key={i} value={i}>
                    {i} days
                  </option>
                ))}
              </select>
            </label>
            <label>
              Interval
              <select value={gap} onChange={(e) => interval(+e.target.value)}>
                {[4, 2, 1].map((i) => (
                  <option key={i} value={i}>
                    {i * 15} min
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="ap-row">
            <select aria-label="Part of day" value={period} onChange={(e) => setPeriod(+e.target.value)}>
              {['12–6 AM', '6 AM–noon', 'Noon–6 PM', '6 PM–midnight'].map((a, i) => (
                <option value={i} key={a}>
                  {a}
                </option>
              ))}
            </select>
            <div className="ap-actions">
              <Button
                tone="soft"
                aria-label="Previous days"
                disabled={offset === 0}
                onClick={() => move(offset - 7)}
              >
                <CaretLeftIcon />
              </Button>
              <Button
                tone="soft"
                aria-label="Next days"
                disabled={offset + 7 >= days}
                onClick={() => move(offset + 7)}
              >
                <CaretRightIcon />
              </Button>
            </div>
          </div>
          <div
            className="ap-matrix"
            style={{ gridTemplateColumns: '54px repeat(' + dates.length + ',minmax(28px,1fr))' }}
            onPointerMove={brush}
            onPointerUp={() => finish()}
            onLostPointerCapture={() => finish(true)}
            onPointerCancel={() => finish(true)}
          >
            <span />
            {dates.map((day) => (
              <div key={day}>
                {new Date(day + 'T12:00').toLocaleDateString('en-US', { weekday: 'short' })}
                <strong>{day.slice(-2)}</strong>
                {me.exceptions[day] && (
                  <button
                    className="ap-text"
                    aria-label={'Reset override ' + day}
                    onClick={() =>
                      update((_, p) => {
                        delete p.exceptions[day]
                      })
                    }
                  >
                    Reset
                  </button>
                )}
              </div>
            ))}
            {rows.map((q, y) => [
              <span key={q}>{hour(q)}</span>,
              ...dates.map((day, x) => {
                const cell = cells[x][y],
                  chosen = strokes.has(key(x, y)) ? !!paint.current?.add : cell.on
                const total = cell.count + Number(chosen),
                  full = total === team.length + 1
                return (
                  <button
                    key={day + '-' + q}
                    type="button"
                    data-quarter={key(x, y)}
                    className={full ? 'all' : total ? 'some' : ''}
                    disabled={!cell.t || Boolean(weekly && me.exceptions[day])}
                    aria-label={
                      day +
                      ' ' +
                      hour(q) +
                      ', ' +
                      total +
                      ' of ' +
                      (team.length + 1) +
                      ' free' +
                      (cell.partial ? ', partially selected' : '')
                    }
                    aria-pressed={chosen}
                    onPointerDown={(e) => start(e, x, y)}
                    onClick={(e) => {
                      if (e.detail === 0) apply(new Set([key(x, y)]), !cell.on)
                    }}
                    onKeyDown={(e) => {
                      const xy: Record<string, number[]> = {
                        ArrowRight: [1, 0],
                        ArrowLeft: [-1, 0],
                        ArrowDown: [0, 1],
                        ArrowUp: [0, -1],
                      }
                      if (!xy[e.key]) return
                      e.preventDefault()
                      const [dx, dy] = xy[e.key],
                        to = key(x + dx, y + dy),
                        next = document.querySelector<HTMLButtonElement>('[data-quarter="' + to + '"]')
                      if (next && !next.disabled) {
                        next.focus()
                        if (e.shiftKey) apply(new Set([to]), cell.on)
                      }
                    }}
                  >
                    {chosen ? <CheckIcon weight="bold" size={14} /> : cell.partial ? '½' : ''}
                    {team.length > 0 && total > 0 && <b>{total}</b>}
                  </button>
                )
              }),
            ])}
          </div>
          <small>
            Check = your hours · Number = people free · Dark green = everyone. Arrow keys move, Space toggles.
          </small>
        </Panel>
        <div className="ap-stack">
          <Panel>
            <h2>Invite friends</h2>
            {allowed.length ? (
              <People people={allowed} selected={selected} onChange={changeTeam} />
            ) : (
              <p>No friends are sharing hours with you yet. Find a time for yourself or invite friends.</p>
            )}
            <div className="ap-pills">
              {db.circles
                .filter((c) => c.members.includes(me.id))
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() =>
                      changeTeam(allowed.filter((p) => c.members.includes(p.id)).map((p) => p.id))
                    }
                  >
                    {c.name}
                  </button>
                ))}
            </div>
            {team.length > 0 && (
              <>
                <small>Must attend</small>
                <div className="ap-pills">
                  {team.map((p) => (
                    <button
                      key={p.id}
                      aria-pressed={required.includes(p.id)}
                      onClick={() => requirePeople(toggle(required, p.id))}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="ap-fields">
              <label>
                At least
                <select value={Math.min(min, 1 + team.length)} onChange={(e) => setMin(+e.target.value)}>
                  {Array.from({ length: team.length + 1 }, (_, i) => (
                    <option value={i + 1} key={i}>
                      {i + 1} total
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Duration
                <select value={duration} onChange={(e) => setDuration(+e.target.value)}>
                  {[15, 30, 45, 60, 90, 120, 180, 240].map((m) => (
                    <option key={m} value={m}>
                      {m} min
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </Panel>
          <Panel className="ap-lemon">
            <h2>Best windows</h2>
            {matches.map((m, i) => (
              <div className="ap-option" key={m.start}>
                <b title={displayTime(m.start, me.zone)}>{windowLabel(m, me.zone)}</b>
                <small>
                  {m.ids.length} of {team.length + 1} available · {Math.round((m.end - m.start) / 60000)} min
                </small>
                <Button
                  tone={i === 0 ? 'ink' : 'white'}
                  onClick={() =>
                    plan({ when: m.start, minutes: duration, people: m.ids.filter((id) => id !== me.id) })
                  }
                >
                  Plan this time
                </Button>
                {i === 0 && m.ids.length > 1 && (
                  <Button
                    tone="white"
                    onClick={() => {
                      sessionStorage.setItem('fw.window', JSON.stringify({ ...m, user: me.id }))
                      location.assign(at('/app/vibe-match?window=1'))
                    }}
                  >
                    Match activities
                  </Button>
                )}
              </div>
            ))}
            {!matches.length && <Empty title="No overlap yet">Mark hours or try a shorter meeting.</Empty>}
          </Panel>
        </div>
      </div>
    </>
  )
}

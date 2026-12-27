import { useEffect, useRef, useState } from 'react'
import { BroadcastIcon, CaretDownIcon, ClockIcon, StopCircleIcon } from '@phosphor-icons/react'
import { Avatar, friendNames } from '../components/Avatar'
import { activities, ActivityIcon, type Activity } from './ActivityIcon'
import './FreeNow.css'

const durations = new Map([
  [15, '15 min'],
  [30, '30 min'],
  [60, '1 hour'],
  [120, '2 hours'],
  [180, '3 hours'],
])
const statusKey = 'freewhen.free-now'
const samples = [
  { activity: 'Coffee', seconds: 25 * 60 + 41 },
  { activity: 'Gaming', seconds: 54 * 60 + 15 },
  { activity: 'Food', seconds: 39 * 60 + 32 },
] as const

type Status = { activity: Activity; minutes: number; expires: number }
type FriendStatus = Pick<Status, 'activity' | 'expires'> & { index: number; name: string }

function loadStatus(): Status {
  try {
    const stored = JSON.parse(sessionStorage.getItem(statusKey) ?? 'null')
    if (
      stored &&
      activities.includes(stored.activity) &&
      durations.has(stored.minutes) &&
      Number.isFinite(stored.expires) &&
      stored.expires > Date.now() &&
      stored.expires <= Date.now() + stored.minutes * 60_000
    )
      return stored
  } catch {
    // The demo also works in memory when storage is restricted.
  }
  return { activity: 'Coffee', minutes: 60, expires: 0 }
}

function timeLeft(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(seconds / 3600)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${hours ? hours + ':' : ''}${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}

function Orbit() {
  return (
    <svg aria-hidden="true" className="fn-orbit" viewBox="0 0 640 640" fill="none">
      <g stroke="currentColor" opacity=".28" transform="rotate(-35 320 320)">
        <ellipse cx="320" cy="320" rx="276" ry="276" />
        <ellipse cx="320" cy="320" rx="214" ry="214" />
        <ellipse cx="320" cy="320" rx="148" ry="148" />
        <ellipse cx="320" cy="320" rx="340" ry="165" strokeDasharray="6 8" strokeWidth="2" />
      </g>
      <g fill="currentColor" className="fn-orbit__lights">
        <path d="M100 203Q100 224 120 224Q100 226 100 247Q97 226 77 224Q97 223 100 203Z" />
        <path d="M72 185Q73 197 84 197Q72 198 72 210Q70 197 59 197Q71 196 72 185Z" />
        <path
          d="M532 439Q532 471 566 471Q532 473 532 507Q529 473 497 471Q529 470 532 439Z"
          fill="var(--orange)"
        />
        <circle cx="589" cy="260" r="7" />
        <circle cx="268" cy="591" r="6" />
        <circle cx="149" cy="103" r="6" fill="var(--orange)" />
      </g>
    </svg>
  )
}

function StatusBoard({ status }: { status: Status }) {
  const board = useRef<HTMLDivElement>(null)
  const [start] = useState(Date.now)
  const [now, setNow] = useState(start)

  // Use wall-clock times so inactive tabs and offscreen boards can skip updates.
  useEffect(() => {
    let visible = false
    let timer: number | undefined
    const tick = () => setNow(Date.now())
    const update = () => {
      window.clearInterval(timer)
      if (visible && !document.hidden) {
        tick()
        timer = window.setInterval(tick, 1000)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    if (board.current) observer.observe(board.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  const friends: FriendStatus[] = samples.map(({ activity, seconds }, index) => ({
    activity,
    index,
    name: friendNames[index],
    expires: start + seconds * 1000,
  }))
  if (status.expires) {
    friends.push({ activity: status.activity, index: -1, name: 'You', expires: status.expires })
  }
  return (
    <div className="fn-board" ref={board} data-reveal="">
      <Orbit />
      <ul className="fn-stack" aria-label="Availability in the demo" data-active={Boolean(status.expires)}>
        {friends.map(({ activity, name, index, expires }) => {
          const remaining = index < 0 ? Math.min(expires - now, status.minutes * 60_000) : expires - now
          return (
            <li key={name} className="fn-card" data-expired={remaining <= 0}>
              <span className="fn-portrait">
                {index < 0 ? <ActivityIcon activity="Anything" /> : <Avatar index={index} size={95} />}
                <span className="fn-dot" />
              </span>
              <span className="fn-details">
                <strong>{name}</strong>
                <span>
                  {remaining > 0 ? (
                    <>
                      <ActivityIcon activity={activity} />
                      {activity}
                    </>
                  ) : (
                    'Busy now'
                  )}
                </span>
              </span>
              {remaining > 0 && (
                <span className="fn-timer" role="timer">
                  <ClockIcon weight="bold" aria-hidden="true" />
                  {timeLeft(remaining)} left
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function FreeNow() {
  const [status, setStatus] = useState(loadStatus)
  const active = Boolean(status.expires)
  useEffect(()=>{
    const choose = (e: Event) => {
      const activity=(e as CustomEvent<Activity>).detail
      if(activities.includes(activity)) setStatus(prev=>({...prev,activity}))
    }
    window.addEventListener('freewhen:activity',choose)
    return ()=>window.removeEventListener('freewhen:activity',choose)
  },[])

  useEffect(() => {
    try {
      if (status.expires) sessionStorage.setItem(statusKey, JSON.stringify(status))
      else sessionStorage.removeItem(statusKey)
    } catch {
      // Session storage is optional.
    }
    if (!status.expires) return
    const expire = () => {
      if (status.expires <= Date.now()) setStatus((prev) => ({ ...prev, expires: 0 }))
    }
    const timer = window.setTimeout(expire, Math.max(0, status.expires - Date.now()))
    document.addEventListener('visibilitychange', expire)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', expire)
    }
  }, [status])

  function changeDuration(minutes: number) {
    setStatus({ ...status, minutes, expires: active ? Date.now() + minutes * 60_000 : 0 })
  }

  return (
    <section id="features" className="free-now" aria-labelledby="free-now-title">
      <div className="wrap fn-layout">
        <div className="fn-copy">
          <div className="fn-kicker" data-reveal="">
            <span className="fn-dot" /> Free now
          </div>
          <h2 id="free-now-title" data-reveal="">
            <span>
              Bored?
              <svg viewBox="0 0 66 65" fill="none" aria-hidden="true">
                <path
                  d="M6 33Q7 21 14 6M27 42Q42 27 54 21M34 58Q44 55 61 57"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="8"
                />
              </svg>
            </span>
            <br />
            Someone’s free.
          </h2>
          <p className="fn-lead" data-reveal="">
            See who’s around and let your friends know what you’re up for, right now.
          </p>
          <div className="fn-controls" data-reveal="">
            <div className="fn-activities" role="group" aria-label="Pick an activity">
              {activities.map((activity) => (
                <button
                  key={activity}
                  type="button"
                  aria-pressed={status.activity === activity}
                  onClick={() => setStatus({ ...status, activity })}
                >
                  <ActivityIcon activity={activity} />
                  {activity}
                </button>
              ))}
            </div>
            <div className="fn-actions">
              <label className="fn-duration">
                <ClockIcon aria-hidden="true" weight="bold" />
                <select
                  aria-label={active ? 'Restart the timer for' : 'Free for'}
                  value={status.minutes}
                  onChange={(event) => changeDuration(Number(event.currentTarget.value))}
                >
                  {[...durations].map(([minutes, label]) => (
                    <option key={minutes} value={minutes}>
                      {label}
                    </option>
                  ))}
                </select>
                <CaretDownIcon aria-hidden="true" weight="bold" />
              </label>
              <button
                className="fn-toggle"
                type="button"
                onClick={() =>
                  setStatus({ ...status, expires: active ? 0 : Date.now() + status.minutes * 60_000 })
                }
              >
                {active ? (
                  <StopCircleIcon weight="bold" aria-hidden="true" />
                ) : (
                  <BroadcastIcon weight="bold" aria-hidden="true" />
                )}
                {active ? 'End status' : 'I’m Free'}
              </button>
            </div>
            <p className="fn-note" role="status">
              {active
                ? `Local demo · ${status.activity} until ${new Date(status.expires).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Only you can see this.`
                : 'Local demo · Only you can see your status.'}
            </p>
          </div>
        </div>
        <StatusBoard status={status} />
      </div>
    </section>
  )
}

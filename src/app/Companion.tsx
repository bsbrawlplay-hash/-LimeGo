import { useEffect, useRef, useState } from 'react'
import { LimySticker } from '../events/Sticker'
import { CompanionLook } from '../memories/CompanionLook'
import { useApp } from './context'
import { reaction, type Reaction } from './reactions'
export function Companion() {
  const { db, me, path } = useApp()
  const [moment, set] = useState<Reaction>()
  const previous = useRef(db)
  useEffect(() => {
    const next = reaction(previous.current, db, me.id, Date.now())
    previous.current = db
    if (next) set(next)
  }, [db, me.id])
  useEffect(() => {
    if (!moment) return
    const timer = window.setTimeout(() => set(undefined), 5200)
    return () => clearTimeout(timer)
  }, [moment])
  if (!me.privacy.companion) return null
  const event = db.events.find(
    (e) => path === '/event/' + e.id && e.participants.some((p) => p.id === me.id),
  )
  const soon =
    event?.status === 'upcoming' &&
    event.start > Date.now() &&
    event.start - Date.now() < 3600000 &&
    event.rsvp[me.id] === 'going'
  const cue =
    moment ??
    (soon && me.privacy.notifications
      ? { pose: 'Late' as const, text: 'Starting within the hour', travel: false }
      : undefined)
  return (
    <div className="ap-moment" role="status">
      {cue && (
        <span key={cue.text}>
          {cue.travel || cue.pose === 'Cool' ? (
            <CompanionLook
              travel={cue.travel}
              accessory={cue.pose === 'Celebrate' ? 'Camera' : me.accessory}
            />
          ) : (
            <LimySticker pose={cue.pose} size={60} />
          )}
          <b>{cue.text}</b>
        </span>
      )}
    </div>
  )
}

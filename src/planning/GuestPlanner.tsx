import { at } from '../paths'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  LinkSimpleIcon,
  PlusIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Avatar, friendNames } from '../components/Avatar'
import { AvailabilityGrid } from './AvailabilityGrid'
import { Portraits, Result, Sunny } from './Results'
import {
  bestTime,
  dateLabel,
  friendCount,
  guestId,
  newRoom,
  sampleFriend,
  timeLabel,
  weekLabel,
  type Match,
  type Room,
} from './schedule'
import { hostNameLimit, openPlanner, roomHash, roomNameLimit, saveDraft } from './room'

type Stage = 'setup' | 'hours' | 'done'
type EditorProps = {
  room: Room
  update: (patch: Partial<Room>) => void
}

function CopyLink({ room }: { room: Room }) {
  const url = new URL(location.href)
  url.search = ''
  url.hash = roomHash(room)
  const [last, setLast] = useState<{ href: string; ok: boolean }>()
  const current = last?.href === url.href ? last : undefined
  useEffect(() => {
    if (!last?.ok) return
    const timer = setTimeout(() => setLast(undefined), 2300)
    return () => clearTimeout(timer)
  }, [last])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url.href)
      setLast({ href: url.href, ok: true })
    } catch {
      setLast({ href: url.href, ok: false })
    }
  }
  if (current && !current.ok) {
    return (
      <label className="fw-copy-field">
        Copy this link
        <input readOnly value={url.href} autoFocus onFocus={(event) => event.target.select()} />
      </label>
    )
  }
  return (
    <button type="button" className="fw-copy" onClick={copy} aria-live="polite">
      {current?.ok ? <CheckIcon weight="bold" /> : <LinkSimpleIcon weight="bold" />}
      {current?.ok ? 'Copied!' : 'Copy link'}
    </button>
  )
}

function Setup({
  room,
  update,
  next,
  shared,
  invalid,
}: EditorProps & {
  next: () => void
  shared: boolean
  invalid: boolean
}) {
  function toggle(id: number) {
    const exists = room.people.some((person) => person.id === id)
    update({
      people: exists
        ? room.people.filter((person) => person.id !== id)
        : [...room.people, sampleFriend(id)],
    })
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!room.name.trim() || room.people.length < 2) return
        update({ name: room.name.trim(), host: room.host.trim() })
        next()
      }}
    >
      {invalid && (
        <p className="fw-link-warning" role="alert">
          This room link is incomplete. You can try a new demo here.
        </p>
      )}
      <a className="fw-app-link" href={at('/app/rooms')}>Prefer your own guests? Open Quick rooms ↗</a>
      <div className="fw-room-fields">
        <label>
          Room name
          <input
            required
            maxLength={roomNameLimit}
            placeholder="Sunset picnic"
            value={room.name}
            onChange={(event) => update({ name: event.target.value })}
          />
        </label>
        <label>
          Your name <span>(optional)</span>
          <input
            maxLength={hostNameLimit}
            placeholder="You"
            value={room.host}
            onChange={(event) => update({ host: event.target.value })}
          />
        </label>
      </div>
      <fieldset className="fw-friend-picker">
        <legend>Add demo friends</legend>
        <div>
          {friendNames.slice(0, friendCount).map((name, id) => {
            const chosen = room.people.some((person) => person.id === id)
            return (
              <button type="button" key={name} aria-pressed={chosen} onClick={() => toggle(id)}>
                <Avatar index={id} size={40} />
                {name}
                {chosen ? <CheckIcon weight="bold" /> : <PlusIcon weight="bold" />}
              </button>
            )
          })}
        </div>
      </fieldset>
      <p className="fw-room-note">
        {room.people.length === 1
          ? 'Choose at least one friend.'
          : 'Each friend starts with sample hours you can edit.'}{' '}
        {shared ? 'Changes to this copy disappear when you close it.' : 'This demo stays in your browser.'}
      </p>
      <button type="submit" className="fw-forward" disabled={!room.name.trim() || room.people.length < 2}>
        Choose times <ArrowRightIcon weight="bold" />
      </button>
    </form>
  )
}

function Hours({ room, update, confirm }: EditorProps & { confirm: () => void }) {
  const [active, setActive] = useState(guestId)
  const match = bestTime(room.people)
  return (
    <>
      <div className="fw-room-dates">
        <strong>{weekLabel(room.monday)}</strong>
        <span>Local time</span>
      </div>
      <div className="fw-editing" role="group" aria-label="Whose hours to edit">
        {room.people.map(({ id }) => (
          <button type="button" key={id} aria-pressed={active === id} onClick={() => setActive(id)}>
            {id === guestId ? (
              <span>{room.host || 'You'}</span>
            ) : (
              <>
                <Avatar index={id} size={24} />
                <span>{friendNames[id]}</span>
              </>
            )}
          </button>
        ))}
      </div>
      <AvailabilityGrid
        key={active}
        people={room.people}
        monday={room.monday}
        activeId={active}
        onChange={(free) =>
          update({
            people: room.people.map((person) => (person.id === active ? { id: active, free } : person)),
          })
        }
      />
      <Result people={room.people} match={match} />
      <div className="fw-room-actions">
        <CopyLink room={room} />
        <button type="button" className="fw-forward" disabled={!match} onClick={confirm}>
          Confirm plan <ArrowRightIcon weight="bold" />
        </button>
      </div>
    </>
  )
}

function Confirmed({ room, match, restart }: { room: Room; match: Match; restart: () => void }) {
  const attendees = match.ids.map((id) => (id === guestId ? room.host || 'You' : friendNames[id]))
  return (
    <div className="fw-confirmed">
      <div className="fw-ticket">
        <Sunny />
        <h3>{room.name}</h3>
        <p>
          {dateLabel(room.monday, match.day)} · {timeLabel(match)}
        </p>
        <Portraits ids={match.ids} host={room.host || 'You'} />
        <span>{attendees.join(' · ')}</span>
      </div>
      <p className="fw-room-note">Sample plan confirmed. No invitations were sent.</p>
      <a className="fw-app-link" href={at('/app/plans')} onClick={()=>sessionStorage.setItem('fw.intent',JSON.stringify({kind:'plan',title:room.name}))}>Use this title in a real plan ↗</a>
      <div className="fw-room-actions">
        <CopyLink room={room} />
        <button type="button" className="fw-forward" onClick={restart}>
          New room <PlusIcon weight="bold" />
        </button>
      </div>
    </div>
  )
}

export function GuestPlanner({ onClose }: { onClose: () => void }) {
  const [initial] = useState(openPlanner)
  const [room, setRoom] = useState(initial.room)
  const [stage, setStage] = useState<Stage>(
    room.confirmed ? 'done' : initial.shared && !initial.invalid ? 'hours' : 'setup',
  )
  const [closing, setClosing] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const title = useId()

  useLayoutEffect(() => {
    const sheet = dialog.current!
    const overflow = document.documentElement.style.overflow
    sheet.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      sheet.close()
      document.documentElement.style.overflow = overflow
    }
  }, [])

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (dialog.current) dialog.current.scrollTop = 0
  }, [stage])

  useEffect(() => {
    if (!initial.shared) saveDraft(room)
  }, [room, initial.shared])

  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(onClose, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180)
    return () => clearTimeout(timer)
  }, [closing, onClose])

  function update(patch: Partial<Room>) {
    setRoom((previous) => ({ ...previous, ...patch }))
  }

  function back() {
    update({ confirmed: false })
    setStage(stage === 'done' ? 'hours' : 'setup')
  }

  return createPortal(
    <dialog
      className="fw-planner"
      data-stage={stage}
      data-closing={closing}
      data-lenis-prevent=""
      ref={dialog}
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault()
        setClosing(true)
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) setClosing(true)
      }}
    >
      <div className="fw-sheet">
        <header className="fw-planner-heading">
          {stage !== 'setup' && (
            <button
              type="button"
              className="fw-icon-action"
              onClick={back}
              aria-label={stage === 'done' ? 'Edit times' : 'Edit room'}
            >
              <ArrowLeftIcon size={20} weight="bold" />
            </button>
          )}
          <span className="fw-caption">
            {initial.shared ? (
              'Shared copy'
            ) : (
              <>
                Guest<span> planner</span>
              </>
            )}{' '}
            · Local demo
          </span>
          <button
            type="button"
            className="fw-icon-action"
            onClick={() => setClosing(true)}
            aria-label="Close planner"
          >
            <XIcon size={19} weight="bold" />
          </button>
        </header>
        <div key={stage} className="fw-stage">
          <h2 ref={heading} tabIndex={-1} id={title}>
            {stage === 'setup' ? 'Who’s coming?' : stage === 'hours' ? room.name : 'It’s a plan!'}
          </h2>
          {stage === 'setup' && (
            <Setup
              room={room}
              update={update}
              next={() => setStage('hours')}
              shared={initial.shared}
              invalid={initial.invalid}
            />
          )}
          {stage === 'hours' && (
            <Hours
              room={room}
              update={update}
              confirm={() => {
                update({ confirmed: true })
                setStage('done')
              }}
            />
          )}
          {stage === 'done' && (
            <Confirmed
              room={room}
              match={bestTime(room.people)!}
              restart={() => {
                setRoom(newRoom())
                setStage('setup')
              }}
            />
          )}
          {stage !== 'setup' && (
            <p className="fw-snapshot-note">
              Anyone with the link can view a copy. Changes don’t sync
              {initial.shared ? ' or save here' : ''}.
            </p>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  )
}

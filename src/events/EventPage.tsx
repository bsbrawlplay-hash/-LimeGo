import { Control } from '../components/Controls'
import { useEffect, useState } from 'react'
import {
  ArrowLeftIcon,
  PencilSimpleIcon,
  CalendarPlusIcon,
  LinkSimpleIcon,
  SealCheckIcon,
  CalendarDotsIcon,
  ClockIcon,
  MapPinIcon,
  ArrowUpRightIcon,
  UserPlusIcon,
  TrashIcon,
  FlagPennantIcon,
  MegaphoneIcon,
  ArrowRightIcon,
  CameraIcon,
  CopySimpleIcon,
} from '@phosphor-icons/react'
import { Glide } from '../components/Glide'
import { Weather } from './Weather'
import { Avatar } from '../components/Avatar'
import {
  canAccess,
  canManage,
  countdown,
  formatDuration,
  hasLedgerHistory,
  removeParticipant,
  rsvpTo,
  unreadCount,
  type Cover,
  type RSVP,
} from './domain'
import { eventICS, download, parseTime, timeInput } from './calendar'
import { hasBudget, money, summarize } from './money'
import { Modal, Choice, Empty, stamp, tabs, type EventPageProps, type Session, type Tab } from './shared'
import { Postcard } from './Cover'
import { Chat } from './Chat'
import { Polls, Checklist } from './Organize'
import { Expenses } from './Expenses'
import './events.css'

const responses: Record<RSVP, string> = { going: 'Going', maybe: 'Maybe', declined: 'Can’t make it' }
export function EventPage(props: EventPageProps) {
  if (!canAccess(props.event, props.viewer.id))
    return (
      <section className="ev-page">
        <Empty icon={<FlagPennantIcon />} title="Invitation needed">
          Ask the organizer to add you to this plan.
        </Empty>
        <button className="ev-btn" onClick={props.onBack}>
          Back to plans
        </button>
      </section>
    )
  return <Details key={props.event.id + ':' + props.viewer.id} {...props} />
}

function Details(props: EventPageProps) {
  const { event: e, onChange, viewer, viewerZone, initialTab = 'Overview' } = props
  const [tab, go] = useState<Tab>(initialTab)
  const [now, setNow] = useState(Date.now)
  const [check, setCheck] = useState<{ question: string; button: string; action: () => void }>()
  const [modal, open] = useState<'edit' | 'invite' | 'share'>()
  const [copied, setCopied] = useState(false)
  const [copyHelp, setCopyHelp] = useState(false)
  const host = canManage(e, viewer.id),
    active = e.status === 'upcoming',
    cancelled = e.status === 'cancelled'
  const name = (id: string) => e.participants.find((p) => p.id === id)?.name ?? 'Former participant'
  const session: Session = {
    ...props,
    name,
    host,
    active,
    cancelled,
    now,
    go,
    confirm: (question, button, action) => setCheck({ question, button, action }),
  }
  const unread = unreadCount(e, viewer.id)
  const shareLink = new URL(
    '/event/' + encodeURIComponent(e.id) + '?' + (props.mode ?? 'local') + '=1',
    location.origin,
  ).href
  const going = e.participants.filter((p) => e.rsvp[p.id] === 'going').length
  useEffect(() => {
    let timer = 0
    const update = () => {
      clearInterval(timer)
      if (!document.hidden) {
        setNow(Date.now())
        timer = window.setInterval(() => setNow(Date.now()), 1000)
      }
    }
    document.addEventListener('visibilitychange', update)
    update()
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  useEffect(() => {
    if (tab === 'Chat' && unread) onChange({ ...e, seen: { ...e.seen, [viewer.id]: Date.now() } })
  }, [e, tab, unread, viewer.id, onChange])
  function close() {
    open(undefined)
    setCopied(false)
    setCopyHelp(false)
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(shareLink)
      setCopied(true)
    } catch {
      setCopyHelp(true)
    }
  }
  return (
    <section className="ev-page" aria-label="Event details">
      <div className="ev-line ev-toolbar">
        <button className="ev-link" onClick={props.onBack}>
          <ArrowLeftIcon weight="bold" />
          Plans
        </button>
        <div className="ev-row">
          {host && active && (
            <button className="ev-choice" onClick={() => open('edit')}>
              <PencilSimpleIcon weight="bold" />
              Edit plan
            </button>
          )}
          {active && (
            <button
              className="ev-choice"
              onClick={() => download('LimeGo.ics', eventICS(e), 'text/calendar')}
            >
              <CalendarPlusIcon weight="bold" />
              Export calendar
            </button>
          )}
          {!cancelled && (
            <button className="ev-choice" onClick={() => open('share')}>
              <LinkSimpleIcon weight="bold" />
              Share
            </button>
          )}
        </div>
      </div>
      <div className={'ev-banner ev-' + e.cover + (tab === 'Overview' ? '' : ' compact')}>
        <Postcard image={e.cover} />
        <div className="ev-banner-copy">
          <div className="ev-meta">
            <span className="ev-kicker">
              <ClockIcon weight="bold" />
              {countdown(e, now)}
            </span>
            <span>
              {going} of {e.participants.length} going
            </span>
          </div>
          <h1>{e.title}</h1>
          <div className="ev-row">
            <CalendarDotsIcon weight="bold" />
            {stamp(e.start, viewerZone, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              timeZoneName: 'short',
            })}{' '}
            · {formatDuration(e.duration)}
          </div>
        </div>
      </div>
      <nav className="ev-tabs" aria-label="Plan sections">
        <Glide value={tab} />
        {tabs.map((t) => (
          <button key={t} aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
            {t}
            {t === 'Chat' && unread > 0 && <b aria-label={unread + ' unread'}>{unread}</b>}
          </button>
        ))}
      </nav>
      <div key={tab} className="ev-fade">
        {tab === 'Overview' && <Overview session={session} invite={() => open('invite')} />}
        {tab === 'Chat' && <Chat session={session} />}
        {tab === 'Polls' && <Polls session={session} />}
        {tab === 'Checklist' && <Checklist session={session} />}
        {tab === 'Expenses' && <Expenses session={session} />}
        {tab === 'Memories' && <Memories session={session} />}
      </div>
      {modal === 'edit' && host && active && <Edit session={session} close={close} />}
      {modal === 'invite' && host && active && <Invite session={session} close={close} />}
      {modal === 'share' && (
        <Modal title="Share this plan" close={close}>
          <p>
            {props.mode === 'cloud'
              ? 'Only invited accounts can open this link.'
              : 'This local link opens for invited profiles on this browser only.'}{' '}
            No event details are included in the link.
          </p>
          <label>
            Plan link
            <input
              type="url"
              readOnly
              value={shareLink}
              onFocus={(event) => event.currentTarget.select()}
            />
          </label>
          {copyHelp && <p role="status">Select the link above and copy it manually.</p>}
          <button className="ev-btn" onClick={copy}>
            <CopySimpleIcon weight="bold" />
            {copied ? 'Copied!' : 'Copy link'}
          </button>
        </Modal>
      )}
      {check && (
        <Modal title={check.question} close={() => setCheck(undefined)}>
          <div className="ev-row">
            <button className="ev-btn ev-quiet" onClick={() => setCheck(undefined)}>
              Go back
            </button>
            <button
              className="ev-btn"
              onClick={() => {
                check.action()
                setCheck(undefined)
              }}
            >
              {check.button}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}

function Overview({ session: s, invite }: { session: Session; invite: () => void }) {
  const { event: e, onChange, host, name, active, viewer, viewerZone, go } = s
  const done = e.tasks.filter((t) => t.done).length
  const { paid } = summarize(e)
  const news = e.messages.filter((m) => m.announcement && !s.blocked?.includes(m.author)).at(-1)
  const end = e.start + e.duration * 60000
  const multiDay = timeInput(e.start, viewerZone).slice(0, 10) !== timeInput(end, viewerZone).slice(0, 10)
  return (
    <div className="ev-split">
      <div className="ev-stack">
        {news && (
          <button className="ev-bulletin" onClick={() => go('Chat')}>
            <strong>
              <MegaphoneIcon weight="bold" /> Organizer update
            </strong>
            <p>{news.text}</p>
          </button>
        )}
        <article className="ev-panel ev-facts">
          <h2>Game plan</h2>
          {e.description && <p className="ev-text">{e.description}</p>}
          <div>
            <ClockIcon weight="bold" />
            <div>
              <strong>
                {stamp(e.start, viewerZone, { hour: 'numeric', minute: '2-digit' })} –{' '}
                {stamp(end, viewerZone, {
                  ...(multiDay ? { month: 'short', day: 'numeric' } : {}),
                  hour: 'numeric',
                  minute: '2-digit',
                  timeZoneName: 'short',
                })}
              </strong>
              <p>{viewerZone || Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
            </div>
          </div>
          <div>
            <MapPinIcon weight="bold" />
            <div>
              <strong>{e.location || 'Meeting point undecided'}</strong>
              {e.location && (
                <div className="ev-row">
                  {[
                    ['Google Maps', 'https://www.google.com/maps/dir/?api=1&destination='],
                    ['Apple Maps', 'https://maps.apple.com/?daddr='],
                  ].map(([label, prefix]) => (
                    <a
                      key={label}
                      className="ev-link"
                      href={prefix + encodeURIComponent(e.location)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {label}
                      <ArrowUpRightIcon />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </article>
        <div className="ev-jumps">
          <button onClick={() => go('Checklist')}>
            <strong>
              Checklist <ArrowRightIcon />
            </strong>
            <b>{e.tasks.length ? done + ' / ' + e.tasks.length : 'Add items'}</b>
            <span>{e.tasks.length ? e.tasks.length - done + ' left to do' : 'What to bring'}</span>
          </button>
          <button onClick={() => go('Expenses')}>
            <strong>
              Expenses <ArrowRightIcon />
            </strong>
            <b>{money(paid, e.currency)}</b>
            <span>{hasBudget(e) ? 'of ' + money(e.budget, e.currency) + ' budget' : 'Total paid'}</span>
          </button>
        </div>
        {host && active && (
          <div className="ev-line">
            <button
              className="ev-btn"
              onClick={() =>
                s.confirm('Finish this adventure?', 'Complete event', () => {
                  onChange({ ...e, status: 'completed' })
                  go('Memories')
                  window.dispatchEvent(new Event('freewhen:celebrate'))
                })
              }
            >
              <SealCheckIcon weight="bold" />
              Complete event
            </button>
            <button
              className="ev-link ev-warn"
              onClick={() =>
                s.confirm('Cancel this event for everyone?', 'Cancel event', () =>
                  onChange({ ...e, status: 'cancelled' }),
                )
              }
            >
              Cancel event
            </button>
          </div>
        )}
        {e.status === 'completed' && (
          <button className="ev-btn" onClick={s.onPassport}>
            Open passport <ArrowRightIcon />
          </button>
        )}
      </div>
      <div className="ev-stack">
        <Weather start={e.start} zone={viewerZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone} />
        {active && (
          <div className="ev-panel ev-rsvp">
            <h3>Can you make it?</h3>
            <div className="ev-row">
              {(Object.keys(responses) as RSVP[]).map((value) => (
                <Choice
                  key={value}
                  selected={e.rsvp[viewer.id] === value}
                  value={responses[value]}
                  onClick={() => onChange(rsvpTo(e, viewer.id, value))}
                />
              ))}
            </div>
          </div>
        )}
        <div className="ev-panel">
          <div className="ev-line">
            <h3>The crew</h3>
            {active && host && (
              <button className="ev-link" onClick={invite}>
                <UserPlusIcon weight="bold" />
                Invite
              </button>
            )}
          </div>
          {e.participants.map((p) => (
            <div className="ev-person" key={p.id}>
              <Avatar index={p.avatar} size={38} />
              <strong>
                {name(p.id)}
                {p.id === e.owner && <small>Organizer</small>}
              </strong>
              <span>{responses[e.rsvp[p.id]] ?? 'Invited'}</span>
              {active && host && p.id !== e.owner && (
                <button
                  className="ev-round"
                  aria-label={'Remove ' + p.name}
                  title={hasLedgerHistory(e, p.id) ? 'Included in the expense history' : 'Remove from plan'}
                  disabled={hasLedgerHistory(e, p.id)}
                  onClick={() =>
                    s.confirm('Remove ' + p.name + ' from the plan?', 'Remove', () =>
                      onChange(removeParticipant(e, viewer.id, p.id)),
                    )
                  }
                >
                  <TrashIcon />
                </button>
              )}
            </div>
          ))}
          {host && active && e.participants.some((p) => p.id !== e.owner && hasLedgerHistory(e, p.id)) && (
            <small>People with recorded expenses or transfers stay on this plan.</small>
          )}
        </div>
      </div>
    </div>
  )
}

function Invite({ session: s, close }: { session: Session; close: () => void }) {
  const people = s.people.filter((p) => !canAccess(s.event, p.id) && !s.blocked?.includes(p.id))
  const [chosen, set] = useState<string[]>([])
  return (
    <Modal title="Invite friends" close={close}>
      <p>
        {people.length
          ? 'Choose friends to add to this plan. Local invitations stay in this browser.'
          : 'Everyone available is already invited. Add more people in Friends.'}
      </p>
      {people.map((p) => (
        <label className="ev-invite" key={p.id}>
          <Avatar index={p.avatar} size={40} />
          {p.name}
          <input
            type="checkbox"
            checked={chosen.includes(p.id)}
            onChange={(e) => set(e.target.checked ? [...chosen, p.id] : chosen.filter((id) => id !== p.id))}
          />
        </label>
      ))}
      <button
        className="ev-btn"
        disabled={!chosen.length && !!people.length}
        onClick={() => {
          if (chosen.length)
            s.onChange({
              ...s.event,
              participants: [
                ...s.event.participants,
                ...people
                  .filter((p) => chosen.includes(p.id))
                  .map(({ id, name, avatar }) => ({ id, name, avatar })),
              ],
            })
          close()
        }}
      >
        {people.length ? 'Add to plan' : 'Close'}
      </button>
    </Modal>
  )
}

function Edit({ session: s, close }: { session: Session; close: () => void }) {
  const { event: e, viewerZone } = s
  const [error, setError] = useState('')
  const [cover, setCover] = useState(e.cover)
  const start = timeInput(e.start, viewerZone)
  return (
    <Modal title="Edit plan" close={close}>
      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          const fields = new FormData(ev.currentTarget),
            get = (k: string) => String(fields.get(k) ?? '').trim()
          try {
            if (!get('title')) throw Error('Give the event a name.')
            s.onChange({
              ...e,
              title: get('title'),
              description: get('description'),
              location: s.locationAllowed === false && get('keep') ? e.location : get('location'),
              duration: Number(get('duration')),
              start: get('start') === start ? e.start : parseTime(get('start'), viewerZone),
              cover,
            })
            close()
          } catch (error) {
            setError((error as Error).message)
          }
        }}
      >
        <label>
          Event title
          <input name="title" required defaultValue={e.title} maxLength={90} />
        </label>
        <label>
          Description
          <textarea name="description" defaultValue={e.description} maxLength={1600} rows={3} />
        </label>
        <div className="ev-fields">
          <label>
            Start in {viewerZone || 'local time'}
            <Control zone={viewerZone} type="datetime-local" required name="start" defaultValue={start} />
          </label>
          <label>
            Minutes
            <Control
              zone={viewerZone}
              type="number"
              min={1}
              max={525600}
              step={1}
              required
              name="duration"
              defaultValue={e.duration}
            />
          </label>
        </div>
        {s.locationAllowed !== false ? (
          <label>
            Meeting point
            <input name="location" maxLength={220} defaultValue={e.location} />
          </label>
        ) : (
          <>
            <small>Meeting point sharing is off in Settings.</small>
            {e.location && (
              <label>
                <input name="keep" type="checkbox" defaultChecked />
                Keep existing meeting point
              </label>
            )}
          </>
        )}
        <div className="ev-row">
          {(['Coast', 'Camp', 'Supper'] as Cover[]).map((c) => (
            <Choice key={c} value={c} selected={c === cover} onClick={() => setCover(c)} />
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="ev-btn">
          Save changes
        </button>
      </form>
    </Modal>
  )
}

function Memories({ session: s }: { session: Session }) {
  const [caption, setCaption] = useState((s.host ? s.event.caption : undefined) ?? '')
  const [editing, setEditing] = useState(false)
  if (s.event.status !== 'completed')
    return (
      <Empty icon={<CameraIcon />} title="A page for your story">
        {s.cancelled
          ? 'This event was cancelled.'
          : 'When the organizer completes the event, you’ll find its passport memory here.'}
      </Empty>
    )
  return (
    <div className="ev-panel ev-memo">
      <img src="/art/Suitcase.png" alt="" />
      <div>
        <h2>One for the books.</h2>
        <p>
          {stamp(s.event.start, s.viewerZone, { month: 'long', day: 'numeric', year: 'numeric' })} ·{' '}
          {formatDuration(s.event.duration)}
        </p>
        {editing ? (
          <form
            onSubmit={(ev) => {
              ev.preventDefault()
              s.onChange({ ...s.event, caption: caption.trim() })
              setEditing(false)
            }}
          >
            <label>
              {s.shareMemories
                ? 'Shared with this crew'
                : 'Private until you enable memory sharing in Settings'}
              <textarea value={caption} maxLength={500} onChange={(ev) => setCaption(ev.target.value)} />
            </label>
            <button type="submit" className="ev-btn">
              Save caption
            </button>
          </form>
        ) : (
          <>
            <p className="ev-text">{s.host || s.shareMemories ? s.event.caption : ''}</p>
            <div className="ev-row">
              <button className="ev-btn" onClick={s.onPassport}>
                Open passport <ArrowRightIcon />
              </button>
              {s.host && (
                <button className="ev-link" onClick={() => setEditing(true)}>
                  {s.event.caption ? 'Edit caption' : 'Add crew caption'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

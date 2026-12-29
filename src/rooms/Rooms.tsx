import { share } from '../paths'
import { Control } from '../components/Controls'
import { Fragment, useMemo, useState } from 'react'
import { ArrowRightIcon, PlusIcon, LockIcon } from '@phosphor-icons/react'
import { type AppState, go, useApp, useTime } from '../app/context'
import { Button, Confirm, Empty, Heading, Modal, Panel, Route, Share } from '../app/ui'
import { Avatar } from '../components/Avatar'
import { activities } from '../discovery/catalog'
import { roomAccess, toggle, type Profile, type QuickRoom, type RoomMember } from '../data/model'
import { local, displayTime, shift } from '../time/overlap'
import { hour, matches, roomSlots, tally } from './domain'
const participant = ({ id, name, avatar }: Profile): RoomMember => ({ id, name, avatar, hours: [] })
const title = (id: string) => activities.find((a) => a.id === id)?.title ?? 'Your idea'
const active = (r: QuickRoom, now: number) => !r.closed && r.expires > now
function CreateRoom({ close }: { close: () => void }) {
  const { me, update } = useApp()
  const today = local(Date.now(), me.zone).day
  const [first, start] = useState(today),
    [last, end] = useState(shift(today, 6))
  const [options, change] = useState<string[]>([]),
    [error, fail] = useState('')
  return (
    <Modal title="Gather the crew" close={close}>
      <form
        className="ap-form"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget),
            field = (k: string) => String(data.get(k) ?? '').trim()
          if (!field('name')) return fail('Give the room a name.')
          if (+field('low') > +field('high')) return fail('Budget maximum must cover the minimum.')
          const days = 1 + Math.round((Date.parse(last) - Date.parse(first)) / 86400000)
          const room: QuickRoom = {
            id: crypto.randomUUID(),
            owner: me.id,
            name: field('name'),
            description: field('description'),
            options,
            zone: me.zone,
            first,
            days,
            duration: +field('duration'),
            low: +field('low'),
            high: +field('high'),
            expires: Date.now() + hour * Number(field('expiry')),
            members: [participant(me)],
            token: crypto.randomUUID(),
            closed: false,
          }
          update(
            (d) => d.rooms.unshift(room),
            'Room created',
            () => {
              close()
              go('/room/' + room.id)
            },
          )
        }}
      >
        <label>
          Room name
          <input name="name" maxLength={70} required autoFocus placeholder="A day at the beach" />
        </label>
        <label>
          Description
          <textarea name="description" rows={2} maxLength={500} />
        </label>
        <div className="ap-fields">
          <label>
            First day
            <Control
              zone={me.zone}
              type="date"
              required
              min={today}
              value={first}
              onChange={(e) => {
                const t = e.target.value
                if (t) {
                  start(t)
                  if (t > last || last > shift(t, 6)) end(shift(t, 6))
                }
              }}
            />
          </label>
          <label>
            Last day
            <Control
              zone={me.zone}
              type="date"
              required
              min={first}
              max={shift(first, 6)}
              value={last}
              onChange={(e) => end(e.target.value)}
            />
          </label>
        </div>
        <div className="ap-fields">
          <label>
            Minimum time
            <select name="duration">
              {[1, 2, 3, 4, 6].map((i) => (
                <option key={i} value={i * 60}>
                  {i} hr
                </option>
              ))}
            </select>
          </label>
          <label>
            Close voting after
            <select name="expiry" defaultValue={168}>
              {[1, 12, 24, 48, 72, 168, 336].map((i) => (
                <option key={i} value={i}>
                  {i < 24 ? i + ' hr' : i / 24 + ' days'}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="ap-fields">
          <label>
            USD min per guest
            <Control zone={me.zone} name="low" required type="number" min={0} max={100000} defaultValue={0} />
          </label>
          <label>
            USD max per guest
            <Control
              zone={me.zone}
              name="high"
              required
              type="number"
              min={0}
              max={100000}
              defaultValue={me.budget}
            />
          </label>
        </div>
        <label>
          Activity ballot · optional
          <select
            value=""
            disabled={options.length >= 6}
            onChange={(e) => change([...options, e.target.value])}
          >
            <option value="" disabled>
              Add up to six ideas
            </option>
            {activities
              .filter((a) => !options.includes(a.id))
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} · up to ${a.maxBudget}
                </option>
              ))}
          </select>
        </label>
        <div className="ap-pills">
          {options.map((id) => (
            <button type="button" onClick={() => change(toggle(options, id))} key={id}>
              {title(id)} ×
            </button>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <Button type="submit">Create room</Button>
      </form>
    </Modal>
  )
}
export function Rooms() {
  const { db, me, mode } = useApp(),
    now = useTime()
  const mine = db.rooms.filter(
    (r) =>
      !me.blocked.includes(r.owner) &&
      !db.profiles.find((p) => p.id === r.owner)?.blocked.includes(me.id) &&
      roomAccess(r, me.id, '', now),
  )
  const [open, show] = useState(false)
  return (
    <>
      <Heading
        label="Meet in the middle"
        action={
          <Button onClick={() => show(true)}>
            <PlusIcon />
            New room
          </Button>
        }
      >
        Quick rooms
      </Heading>
      <Panel className="ap-lemon">
        <h2>One grid for everyone.</h2>
        <p>
          {mode === 'cloud'
            ? 'Invite people with your private room link. Guests can join without an account and share only the hours they mark here.'
            : 'Pass this browser around. Each guest can add a local profile from the profile menu, then join with the invite link. Links only work in this browser.'}
        </p>
      </Panel>
      <Panel>
        {mine.length ? (
          mine.map((r) => (
            <Route key={r.id} className="ap-row ap-option" to={'/room/' + r.id}>
              <div>
                <h3>{r.name}</h3>
                <small>
                  {r.owner === me.id ? 'Hosting' : 'Joined'} · {r.members.length} people ·{' '}
                  {active(r, now)
                    ? 'Closes ' + displayTime(r.expires, me.zone)
                    : r.closed
                      ? 'Closed'
                      : 'Expired'}
                </small>
              </div>
              <ArrowRightIcon size={25} />
            </Route>
          ))
        ) : (
          <Empty title="No rooms yet">Start with up to seven days and a few ideas to vote on.</Empty>
        )}
      </Panel>
      {open && <CreateRoom close={() => show(false)} />}
    </>
  )
}
export function Room({ id }: { id: string }) {
  const app = useApp()
  const { db, me } = app,
    now = useTime(10000)
  const room = db.rooms.find((r) => r.id === id)
  const token = new URLSearchParams(location.search).get('invite') ?? ''
  if (
    !room ||
    me.blocked.includes(room.owner) ||
    db.profiles.find((p) => p.id === room.owner)?.blocked.includes(me.id) ||
    !roomAccess(room, me.id, token, now)
  )
    return (
      <Panel>
        <Empty
          title="This room isn’t available"
          action={
            <Route className="ap-text" to="/app/rooms">
              Back to rooms
            </Route>
          }
        >
          Check the invitation, workspace and expiry with your host.
        </Empty>
      </Panel>
    )
  return <RoomGrid room={room} now={now} app={app} />
}
export function RoomGrid({
  room: r,
  now,
  app,
  guest,
}: {
  room: QuickRoom
  now: number
  app: Pick<AppState, 'me' | 'mode' | 'update' | 'plan'>
  guest?: boolean
}) {
  const { me, mode, update, plan } = app
  const host = r.owner === me.id,
    mine = r.members.find((m) => m.id === me.id),
    live = active(r, now)
  const { slots, dates } = useMemo(() => roomSlots(r.first, r.days, r.zone), [r.first, r.days, r.zone])
  const [period, setPeriod] = useState(2),
    [confirm, ask] = useState('')
  const edit = (fn: (d: QuickRoom) => void, msg?: string) =>
    update((d) => {
      const room = d.rooms.find((x) => x.id === r.id)
      if (!room || !active(room, Date.now())) throw Error('Voting has ended.')
      fn(room)
    }, msg)
  const mark = (fn: (m: RoomMember) => void) =>
    edit((d) => {
      const member = d.members.find((m) => m.id === me.id)!
      member.name = me.name
      member.avatar = me.avatar
      fn(member)
    })
  const link =
    share('/room/' + r.id + '?invite=') +
    r.token +
    (mode === 'cloud' ? '&cloud=1' : mode === 'demo' ? '&demo=1' : '&local=1')
  const scores = tally(r),
    windows = matches(r, now)
  const winner = scores[0]?.votes > 0 || scores.length === 1 ? scores[0].id : undefined
  return (
    <>
      <Route to="/app/rooms" className="ap-text">
        ← All rooms
      </Route>
      <Heading
        label={
          live
            ? 'Voting until ' + displayTime(r.expires, me.zone)
            : r.closed
              ? 'Room closed'
              : 'Voting expired'
        }
        action={
          host && live ? (
            <Share
              url={link}
              title="Invite a guest"
              detail={
                mode === 'cloud'
                  ? 'Anyone with this link can join before voting closes. Only account holders can receive a private event invitation.'
                  : 'Use this link in another local profile in the same browser. This room does not sync between devices.'
              }
            />
          ) : undefined
        }
      >
        {r.name}
      </Heading>
      <p>
        {r.description && r.description + ' · '}
        {r.duration / 60} hr minimum · ${r.low}–${r.high} each
      </p>
      {!live ? (
        <Panel>
          {r.eventId ? (
            <Route className="ap-text" to={'/event/' + r.eventId}>
              Open confirmed plan →
            </Route>
          ) : (
            <h2>Voting has ended.</h2>
          )}
        </Panel>
      ) : !mine ? (
        <Panel>
          <h2>Join as {me.name}?</h2>
          <p>
            Your display name, avatar, marked hours and vote will be visible to this room. Your regular
            schedule stays separate.
          </p>
          <Button onClick={() => edit((d) => d.members.push(participant(me)), 'You joined the room')}>
            Join room
          </Button>
        </Panel>
      ) : (
        <div className="ap-calendar">
          <div className="ap-stack">
            <Panel>
              <h2>When can you make it?</h2>
              <small>
                Host time · {r.zone}. Mark every hour you can join. Counts include the whole room.
              </small>
              <div className="ap-pills">
                {['Midnight', 'Morning', 'Afternoon', 'Evening'].map((t, i) => (
                  <button type="button" key={t} aria-pressed={period === i} onClick={() => setPeriod(i)}>
                    {t}
                  </button>
                ))}
              </div>
              <div
                className="ap-matrix"
                style={{ gridTemplateColumns: '54px repeat(' + dates.length + ', minmax(36px,1fr))' }}
              >
                <span />
                {dates.map((d) => (
                  <div key={d}>
                    {new Date(d + 'T12:00Z').toLocaleDateString('en-US', {
                      timeZone: 'UTC',
                      weekday: 'short',
                    })}
                    <strong>{+d.slice(-2)}</strong>
                  </div>
                ))}
                {Array.from({ length: 6 }, (_, i) => period * 6 + i).map((h) => (
                  <Fragment key={h}>
                    <span>
                      {h % 12 || 12} {h < 12 ? 'AM' : 'PM'}
                    </span>
                    {slots.map((day, i) => {
                      const t = day[h],
                        yes = t !== null && mine.hours.includes(t)
                      const names = r.members
                        .filter((m) => t !== null && m.hours.includes(t))
                        .map((m) => m.name)
                      return (
                        <button
                          key={i}
                          disabled={t === null || t < now}
                          title={names.join(', ')}
                          aria-pressed={yes}
                          className={yes ? 'all' : names.length ? 'some' : ''}
                          aria-label={dates[i] + ' ' + h + ':00 · ' + names.length + ' available'}
                          onClick={() =>
                            t !== null &&
                            mark((m) => {
                              m.hours = toggle(m.hours, t)
                            })
                          }
                        >
                          {names.length || '–'}
                        </button>
                      )
                    })}
                  </Fragment>
                ))}
              </div>
              <small>Forest marks your selections. Light green means other guests are free.</small>
            </Panel>
            {scores.length > 0 && (
              <Panel>
                <h2>Pick an activity</h2>
                <div className="ap-pills">
                  {scores.map((s) => (
                    <button
                      key={s.id}
                      aria-pressed={mine.vote === s.id}
                      onClick={() =>
                        mark((m) => {
                          if (m.vote === s.id) delete m.vote
                          else m.vote = s.id
                        })
                      }
                    >
                      {title(s.id)} · {s.votes}
                    </button>
                  ))}
                </div>
                <small>
                  One vote per guest. Tap again to withdraw. Ties follow the host’s original order.
                </small>
              </Panel>
            )}
          </div>
          <div className="ap-stack">
            <Panel className="ap-lemon">
              <h2>Best times</h2>
              <small>Shown in {me.zone} · Host required</small>
              {windows.length ? (
                windows.map(({ start, people }) => (
                  <div className="ap-option" key={start}>
                    <b>{displayTime(start, me.zone)}</b>
                    <small>{people.map((p) => p.name).join(', ')}</small>
                    {host && (
                      <Button
                        tone="white"
                        onClick={() =>
                          plan({
                            title: r.name,
                            fromRoom: r.id,
                            when: start,
                            minutes: r.duration,
                            people: people.map((p) => p.id),
                            activityId: winner,
                            description: r.description,
                            budget: r.high * people.length,
                          })
                        }
                      >
                        Make event
                      </Button>
                    )}
                  </div>
                ))
              ) : (
                <p>Mark enough consecutive hours together to find a time.</p>
              )}
            </Panel>
            <Panel>
              <h2>Guests · {r.members.length}</h2>
              {r.members.map((m) => (
                <div className="ap-row" key={m.id}>
                  <div className="ap-person">
                    <Avatar index={m.avatar} />
                    <b>{m.name}</b>
                  </div>
                  {m.id === r.owner ? (
                    <small>Host</small>
                  ) : (
                    host && (
                      <button className="ap-text" onClick={() => ask(m.id)}>
                        Remove
                      </button>
                    )
                  )}
                </div>
              ))}
              {host ? (
                <>
                  <Button tone="soft" onClick={() => ask('rotate')}>
                    Replace invitation
                  </Button>
                  <Button tone="red" onClick={() => ask('close')}>
                    <LockIcon />
                    Close room
                  </Button>
                </>
              ) : (
                <Button tone="soft" onClick={() => ask(me.id)}>
                  Leave room
                </Button>
              )}
            </Panel>
          </div>
        </div>
      )}
      {confirm && (
        <Confirm
          title={
            confirm === 'rotate'
              ? 'Replace invitation?'
              : confirm === 'close'
                ? 'Close voting?'
                : host
                  ? 'Remove this guest?'
                  : 'Leave room?'
          }
          close={() => ask('')}
          accept={() => {
            edit((d) => {
              if (confirm === 'close') d.closed = true
              else {
                if (host) d.token = crypto.randomUUID()
                if (confirm !== 'rotate') d.members = d.members.filter((m) => m.id !== confirm)
              }
            })
            if (!host && !guest) go('/app/rooms')
          }}
        >
          {confirm === 'close'
            ? 'Guests will lose access to this room.'
            : host
              ? 'The old invitation will stop working. Other joined guests keep access.'
              : 'Your vote and marked times will be removed.'}
        </Confirm>
      )}
    </>
  )
}

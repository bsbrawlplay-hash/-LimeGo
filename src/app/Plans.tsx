import { useState } from 'react'
import { ArrowUpRightIcon, PlusIcon } from '@phosphor-icons/react'
import { Avatar } from '../components/Avatar'
import { parseTime, timeInput } from '../events/calendar'
import { canAccess, countdown, createEvent, rsvpTo, unreadCount, type PlanEvent } from '../events/domain'
import { parseAmount } from '../events/money'
import { activities } from '../discovery/catalog'
import { displayTime } from '../time/overlap'
import { useApp, go, useTime, type PlanSeed } from './context'
import { Button, Empty, Modal, Heading, People, Panel, Route } from './ui'
import { DropIns } from './Social'
export function CreatePlan({ seed, close }: { seed: PlanSeed; close: () => void }) {
  const { me, db, update, friends } = useApp()
  const activity = activities.find((a) => a.id === seed.activityId)
  const options = db.profiles.filter(
    (p) =>
      p.id !== me.id &&
      !p.blocked.includes(me.id) &&
      !me.blocked.includes(p.id) &&
      (friends.some((q) => q.id === p.id) || seed.people?.includes(p.id)),
  )
  const [invited, invite] = useState(options.filter((p) => seed.people?.includes(p.id)).map((p) => p.id))
  const [currency, select] = useState('USD'),
    [problem, fail] = useState('')
  const [amount, estimate] = useState(
    String(seed.budget ?? (activity?.maxBudget ?? 0) * (invited.length + 1)),
  )
  const [when, setWhen] = useState(() =>
    timeInput(seed.when ?? Math.ceil((Date.now() + 3600000) / 1800000) * 1800000, me.zone),
  )
  return (
    <Modal title="Make a plan" close={close}>
      <form
        className="ap-form"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const field = (key: string) => String(data.get(key) ?? '').trim()
          try {
            const start = parseTime(when, me.zone)
            if (!field('title')) throw Error('Give this plan a title.')
            const budget = parseAmount(amount, currency)
            if (budget === null || budget === undefined || budget < 0) throw Error('Enter a valid budget.')
            const event = createEvent({
              title: field('title'),
              owner: me,
              description: field('description'),
              activityId: seed.activityId,
              participants: options.filter((p) => invited.includes(p.id)),
              start,
              duration: +field('duration'),
              location: field('location'),
              budget,
              currency,
              checklist: field('suggestions') ? activity?.checklist : undefined,
            })
            update(
              (d) => {
                if (
                  seed.fromDrop &&
                  !d.drops.some(
                    (r) =>
                      r.id === seed.fromDrop &&
                      r.owner === me.id &&
                      r.expires > Date.now() &&
                      r.start > Date.now(),
                  )
                )
                  throw Error('This invitation has expired or been cancelled.')
                if (
                  seed.fromRoom &&
                  !d.rooms.some(
                    (r) =>
                      r.id === seed.fromRoom && r.owner === me.id && !r.closed && r.expires > Date.now(),
                  )
                )
                  throw Error('This room is no longer open.')
                d.events.unshift(event)
                if (seed.fromDrop) d.drops = d.drops.filter((drop) => drop.id !== seed.fromDrop)
                const room = d.rooms.find((r) => r.id === seed.fromRoom)
                if (room) {
                  room.eventId = event.id
                  room.closed = true
                }
                const wish = d.buckets.flatMap((b) => b.items).find((item) => item.id === seed.wish)
                if (wish) wish.eventId = event.id
              },
              'Plan created',
              () => {
                close()
                go('/event/' + event.id)
              },
            )
          } catch (err) {
            fail((err as Error).message)
          }
        }}
      >
        <label>
          Event title
          <input
            name="title"
            placeholder="Saturday picnic"
            required
            maxLength={70}
            autoFocus
            defaultValue={seed.title ?? activity?.title}
          />
        </label>
        <div className="ap-fields">
          <label>
            Start · {me.zone}
            <input required type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </label>
          <label>
            Minutes
            <input
              type="number"
              min="1"
              max="10080"
              name="duration"
              required
              defaultValue={seed.minutes ?? activity?.minutes ?? 60}
            />
          </label>
        </div>
        <label>
          Description
          <textarea
            name="description"
            rows={2}
            maxLength={1500}
            defaultValue={seed.description ?? activity?.description}
          />
        </label>
        {me.privacy.location ? (
          <label>
            Meeting point
            <input
              name="location"
              defaultValue={seed.location}
              placeholder="A place everyone knows"
              maxLength={110}
            />
          </label>
        ) : (
          <small>Location sharing is off. You can change it in Settings.</small>
        )}
        <div className="ap-fields">
          <label>
            Estimated total
            <input
              inputMode="decimal"
              name="total"
              required
              value={amount}
              onChange={(e) => estimate(e.target.value)}
            />
          </label>
          <label>
            Currency
            <select value={currency} onChange={(e) => select(e.target.value)}>
              {['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'EGP', 'AED', 'SAR', 'JPY', 'INR', 'KWD'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <b>Invite people · {invited.length} selected</b>
        {options.length ? (
          <People
            people={options}
            selected={invited}
            onChange={(ids) => {
              invite(ids)
              if (activity && currency === 'USD') estimate(String(activity.maxBudget * (ids.length + 1)))
            }}
          />
        ) : (
          <small>Start solo and add friends to your plan later.</small>
        )}
        {activity && (
          <>
            <small>
              Suggested for {activity.minPeople}–{activity.maxPeople} people · Est. USD {activity.minBudget}
              –{activity.maxBudget} each
            </small>
            <label className="ap-toggle">
              <input type="checkbox" name="suggestions" defaultChecked />
              Use the suggested checklist
            </label>
          </>
        )}
        {problem && <p role="alert">{problem}</p>}
        <Button type="submit">Create plan</Button>
      </form>
    </Modal>
  )
}
export function PlanRow({ event: e, chat = false }: { event: PlanEvent; chat?: boolean }) {
  const { me } = useApp()
  const count = unreadCount(e, me.id)
  return (
    <Route className="ap-event" to={'/event/' + e.id + (chat ? '?tab=chat' : '')}>
      <div className="ap-date">
        {new Date(e.start).toLocaleDateString('en-US', { timeZone: me.zone, month: 'short' })}
        <strong>
          {new Date(e.start).toLocaleDateString('en-US', { timeZone: me.zone, day: 'numeric' })}
        </strong>
      </div>
      <div>
        <h3>{e.title}</h3>
        <small>
          {chat
            ? count
              ? count + ' unread'
              : 'Open chat'
            : displayTime(e.start, me.zone) + ' · ' + countdown(e, Date.now())}
        </small>
      </div>
      <div className="portrait-stack">
        {e.participants.slice(0, 4).map((p) => (
          <Avatar key={p.id} index={p.avatar} />
        ))}
      </div>
      <ArrowUpRightIcon weight="bold" size={21} />
    </Route>
  )
}
export function Plans({ inbox = false }: { inbox?: boolean }) {
  const { db, me, update, plan } = useApp(),
    now = useTime()
  const mine = db.events.filter((e) => canAccess(e, me.id)).sort((a, b) => a.start - b.start)
  const waiting = mine.filter(
    (e) => !e.rsvp[me.id] && e.status === 'upcoming' && e.start + e.duration * 60000 > now,
  )
  const [tab, setTab] = useState('Upcoming')
  const items = mine.filter((e) =>
    tab === 'Upcoming'
      ? e.status === 'upcoming' && e.start + e.duration * 60000 > now
      : tab === 'Past'
        ? e.status === 'upcoming' && e.start + e.duration * 60000 <= now
        : e.status === tab.toLowerCase(),
  )
  return (
    <>
      <Heading
        label={inbox ? 'Invitations & conversations' : 'Your calendar'}
        action={
          <Button onClick={() => plan()}>
            <PlusIcon weight="bold" />
            New plan
          </Button>
        }
      >
        {inbox ? 'Inbox' : 'Your plans'}
      </Heading>
      {inbox ? (
        <>
          <div className="ap-columns">
            <Panel>
              <h2>Invitations</h2>
              {waiting.map((e) => (
                <div className="ap-option" key={e.id}>
                  <b>
                    {e.title} · {displayTime(e.start, me.zone)}
                  </b>
                  <div className="ap-actions">
                    {(['going', 'maybe', 'declined'] as const).map((r, i) => (
                      <Button
                        key={r}
                        tone={i ? 'soft' : 'lime'}
                        onClick={() =>
                          update((d) => {
                            const index = d.events.findIndex((p) => p.id === e.id)
                            d.events[index] = rsvpTo(d.events[index], me.id, r)
                          })
                        }
                      >
                        {['Going', 'Maybe', 'Can’t go'][i]}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
              {!waiting.length && <p>All caught up on event invitations.</p>}
              {db.links.some((l) => !l.accepted && l.to === me.id) && (
                <Route to="/app/friends" className="ap-text">
                  Review friend requests
                </Route>
              )}
              {db.circles.some((c) => c.invited.includes(me.id)) && (
                <Route to="/app/circles" className="ap-text">
                  Review Circle invitations
                </Route>
              )}
            </Panel>
            <DropIns />
          </div>
          <Panel>
            <h2>Event chats</h2>
            {mine.length ? (
              mine.map((e) => <PlanRow key={e.id} event={e} chat />)
            ) : (
              <p>Conversations will appear here when you have plans.</p>
            )}
          </Panel>
        </>
      ) : (
        <>
          <div className="ap-pills">
            {['Upcoming', 'Past', 'Completed', 'Cancelled'].map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
          <Panel>
            {items.length ? (
              items.map((e) => <PlanRow key={e.id} event={e} />)
            ) : (
              <Empty
                title={'No ' + tab.toLowerCase() + ' plans'}
                action={
                  <Route className="ap-text" to="/app/discover">
                    Find an adventure
                  </Route>
                }
              />
            )}
          </Panel>
          <DropIns />
        </>
      )}
    </>
  )
}

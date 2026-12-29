import { lazy, useState } from 'react'
import { Glide } from '../components/Glide'
import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { Avatar } from '../components/Avatar'
import { canAccess, countdown, rsvpTo, unreadCount, type PlanEvent } from '../events/domain'
import { displayTime } from '../time/overlap'
import { useApp, useTime } from './context'
import { Button, Empty, Heading, Panel, Route } from './ui'
import { DropIns } from './Social'
export { CreatePlan } from './QuickPlan'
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
const Messages = lazy(() => import('./Messages'))
export function Plans({ inbox = false }: { inbox?: boolean }) {
  const { db, me, update, mode } = useApp(),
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
      <Heading label={inbox ? 'Invitations & conversations' : 'Your calendar'}>
        {inbox ? 'Inbox' : 'Your plans'}
      </Heading>
      {inbox ? (
        <>
          {mode === 'cloud' && <Messages key={location.search} />}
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
          <div className="ap-pills lg-segments">
            <Glide value={tab} />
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
        </>
      )}
    </>
  )
}

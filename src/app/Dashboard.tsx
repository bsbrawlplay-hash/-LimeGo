import { useState } from 'react'
import { ArrowRightIcon, BroadcastIcon, ClockIcon, PlusIcon } from '@phosphor-icons/react'
import { useApp, useTime } from './context'
import { Button, CardLink, Empty, Panel, Route } from './ui'
import { isFree, visible, canSeeBucket } from '../data/model'
import { PlanRow } from './Plans'
import { FreePicker, ProfileRow } from './Social'
import { canAccess } from '../events/domain'
import { recommend } from '../discovery/engine'
import { displayTime, local } from '../time/overlap'
import { CompanionLook } from '../memories/CompanionLook'
import { Sun } from '../components/Brand'

export function Dashboard() {
  const { me, db, mode, plan, friends } = useApp()
  const [status, show] = useState(false)
  const now = useTime(15000),
    hour = local(now, me.zone).slot / 4
  const greeting = hour < 5 ? 'Still up' : hour < 12 ? 'Morning' : hour < 18 ? 'Hey' : 'Evening'
  const available = friends.filter((p) => visible(db, p, me.id, 'now') && isFree(p, now))
  const mine = db.events.filter((e) => canAccess(e, me.id))
  const upcoming = mine
    .filter(
      (e) => e.status === 'upcoming' && e.start + e.duration * 60000 > now && e.rsvp[me.id] !== 'declined',
    )
    .sort((a, b) => a.start - b.start)
  const pending =
    upcoming.filter((e) => !e.rsvp[me.id]).length +
    db.links.filter((l) => l.to === me.id && !l.accepted).length +
    db.circles.filter((c) => c.invited.includes(me.id)).length +
    db.drops.filter((d) => d.invited.includes(me.id) && !d.joined.includes(me.id) && d.expires > now).length
  const finished = mine.filter((e) => e.status === 'completed' && e.rsvp[me.id] === 'going')
  const wishes = db.buckets
    .filter((b) => canSeeBucket(db, b, me.id))
    .flatMap((b) => b.items)
    .filter((w) => !w.done)
  const preferred = me.preferences
  const suggestion = recommend({
    preferred,
    budget: me.budget,
    previous: finished.map((e) => e.activityId ?? ''),
    exclude: me.rejected,
  })[0]
  const msg =
    upcoming[0]?.start - now < 86400000
      ? 'Next up · ' + upcoming[0].title
      : available.length
        ? available.length + (available.length === 1 ? ' friend is free now!' : ' friends are free now!')
        : 'What’s the vibe today?'
  return (
    <>
      <section className="ap-welcome">
        <div>
          <span className="ap-label">
            <Sun />
            {new Date(now).toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              timeZone: me.zone,
            })}
          </span>
          <h1>
            {greeting}, {me.name.split(' ')[0]}!
          </h1>
          <p>{msg}</p>
          <div className="ap-actions">
            <Button tone="ink" onClick={() => show(true)}>
              <BroadcastIcon weight="bold" />
              {isFree(me, now) ? 'Free until ' + displayTime(me.free!.until, me.zone, false) : 'I’m Free'}
            </Button>
            <Button tone="white" onClick={() => plan()}>
              <PlusIcon weight="bold" />
              New plan
            </Button>
          </div>
        </div>
        {me.privacy.companion && (
          <CompanionLook
            className="ap-companion"
            accessory={me.accessory}
            travel={Boolean(upcoming.length)}
          />
        )}
      </section>
      <div className="ap-columns">
        <Panel>
          <div className="ap-row">
            <h2>Coming up</h2>
            <Route className="ap-text" to="/app/plans">
              All plans <ArrowRightIcon />
            </Route>
          </div>
          {upcoming.length ? (
            upcoming.slice(0, 3).map((e) => <PlanRow key={e.id} event={e} />)
          ) : (
            <Empty
              title="Your calendar is clear."
              action={
                <Route className="ap-text" to="/app/calendar">
                  <ClockIcon /> Set your availability
                </Route>
              }
            >
              Mark the hours you’re free to start finding a time together.
            </Empty>
          )}
          {!!pending && me.privacy.notifications && (
            <Route to="/app/inbox" className="ap-notice">
              {pending} pending {pending === 1 ? 'invitation' : 'invitations'}{' '}
              <ArrowRightIcon weight="bold" />
            </Route>
          )}
        </Panel>
        <Panel>
          <div className="ap-row">
            <h2>Free now</h2>
            <Route className="ap-text" to="/app/friends">
              Friends <ArrowRightIcon />
            </Route>
          </div>
          {available.length ? (
            available.slice(0, 3).map((p) => (
              <ProfileRow p={p} key={p.id}>
                <Button tone="soft" onClick={() => plan({ title: p.free?.activity, people: [p.id] })}>
                  Plan
                </Button>
              </ProfileRow>
            ))
          ) : (
            <Empty
              title="A quiet moment"
              action={
                <Route className="ap-text" to="/app/friends">
                  {friends.length ? 'See your friends' : 'Find friends'}
                </Route>
              }
            >
              No shared statuses right now.
            </Empty>
          )}
          <Route to="/app/inbox" className="ap-text">
            Create a Drop-In invitation
          </Route>
        </Panel>
      </div>
      <div className="ap-row">
        <h2>Pick your next adventure</h2>
        <Route to="/app/discover" className="ap-text">
          Explore all <ArrowRightIcon />
        </Route>
      </div>
      <div className="ap-shortcuts">
        <CardLink
          title="Vibe Match"
          to="/app/vibe-match"
          body="Swipe together."
          art="Star"
          color="var(--blue)"
        />
        <CardLink
          title="Roulette"
          to="/app/roulette"
          body="Take a spin."
          art="Drink"
          color="var(--peach)"
        />
        <CardLink
          title="Bucket lists"
          to="/app/bucket-list"
          body={wishes[0]?.title ?? 'Collect ideas.'}
          art="Suitcase"
          color="var(--lime)"
        />
      </div>
      <div className="ap-columns">
        {suggestion && (
          <Panel>
            <div className="ap-label">An idea for two</div>
            <h2>{suggestion.activity.title}</h2>
            <p>{suggestion.activity.description}</p>
            <small>
              {suggestion.reason} · Est. ${suggestion.activity.maxBudget} max each
            </small>
            <Route className="ap-text" to={'/app/discover?activity=' + suggestion.activity.id}>
              Explore idea
            </Route>
          </Panel>
        )}
        <Panel>
          <div className="ap-label">Recently completed</div>
          {finished.length ? (
            finished
              .sort((a, b) => b.start - a.start)
              .slice(0, 2)
              .map((e) => <PlanRow key={e.id} event={e} />)
          ) : (
            <p>Completed adventures will earn a stamp in your Memory Passport.</p>
          )}
          <Route to="/app/passport" className="ap-text">
            Open passport
          </Route>
        </Panel>
      </div>
      {mode === 'local' && (
        <small>
          Local workspace · To experiment with a fictional crew, choose Sample crew from the profile menu.
        </small>
      )}
      {status && <FreePicker close={() => show(false)} />}
    </>
  )
}

import { useState } from 'react'
import { ArrowRightIcon, BroadcastIcon, ClockIcon, PlusIcon, HeartIcon } from '@phosphor-icons/react'
import { useApp, useTime } from './context'
import { Button, Panel, Route } from './ui'
import { isFree, visible, toggle } from '../data/model'
import { PlanRow } from './Plans'
import { FreePicker, ProfileRow } from './Social'
import { canAccess } from '../events/domain'
import { Toy } from '../discovery/Art'
import { toyId, toyTone } from '../discovery/toys'
import { recommend } from '../discovery/engine'
import { displayTime, local } from '../time/overlap'
import { CompanionLook } from '../memories/CompanionLook'
import { Sun } from '../components/Brand'

export function Dashboard() {
  const { me, db, update, plan, friends } = useApp()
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
  const seen = new Set<string>()
  const picks = recommend({
    preferred: me.preferences,
    minPeople: 2,
    saved: me.saved,
    budget: me.budget,
    previous: finished.map((e) => e.activityId ?? ''),
    exclude: me.rejected,
  }).filter(({ activity }) => {
    const id = toyId(activity)
    if (seen.size >= 4 || seen.has(id)) return false
    seen.add(id)
    return true
  })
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
            {greeting}, {me.name}!
          </h1>

          <div className="ap-actions">
            <Button tone="ink" onClick={() => plan()}>
              <PlusIcon weight="bold" />
              Make a plan
            </Button>
            <Button tone="white" onClick={() => show(true)}>
              <BroadcastIcon weight="bold" />
              {isFree(me, now) ? 'Free until ' + displayTime(me.free!.until, me.zone, false) : 'I’m Free'}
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
      <div className="ap-columns lg-next">
        <Panel>
          <div className="ap-row">
            <h2>Coming up</h2>
            <Route className="ap-text" to="/app/plans">
              All plans <ArrowRightIcon />
            </Route>
          </div>
          {upcoming.length ? (
            upcoming.slice(0, 2).map((e) => <PlanRow key={e.id} event={e} />)
          ) : (
            <Route className="lg-quiet" to="/app/calendar">
              <ClockIcon weight="bold" />
              Calendar clear. <b>Set your availability</b>
            </Route>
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
            available.slice(0, 2).map((p) => (
              <ProfileRow p={p} key={p.id}>
                <Button tone="soft" onClick={() => plan({ title: p.free?.activity, people: [p.id] })}>
                  Plan
                </Button>
              </ProfileRow>
            ))
          ) : (
            <Route className="lg-quiet" to={friends.length ? '/app/drop-in' : '/app/friends'}>
              <BroadcastIcon weight="bold" />
              {friends.length ? 'No one’s free yet.' : 'Planning together?'}{' '}
              <b>{friends.length ? 'Send a Drop-In' : 'Find friends'}</b>
            </Route>
          )}
        </Panel>
      </div>
      <section className="lg-home-picks">
        <div className="ap-row">
          <h2>Limy’s picks</h2>
          <Route to="/app/discover" className="ap-text">
            Discover all <ArrowRightIcon />
          </Route>
        </div>
        <div className="lg-pick-list">
          {picks.map(({ activity: a }) => {
            const saved = me.saved.includes(a.id)
            return (
              <article key={a.id}>
                <Route to={'/app/discover?activity=' + a.id}>
                  <div style={{ background: toyTone(a) }}>
                    <Toy activity={a} />
                  </div>
                  <h3>{a.title}</h3>
                </Route>
                <button
                  className="lg-like"
                  aria-label={'Save ' + a.title}
                  aria-pressed={saved}
                  onClick={() =>
                    update(
                      (_, p) => {
                        p.saved = toggle(p.saved, a.id)
                      },
                      saved ? 'Removed from saved ideas' : 'Idea saved',
                    )
                  }
                >
                  <HeartIcon weight={saved ? 'fill' : 'bold'} />
                </button>
                <footer>
                  <small>
                    {a.minutes} min · {a.maxBudget ? 'Up to $' + a.maxBudget : 'Free'}
                  </small>
                  <button
                    className="lg-add"
                    aria-label={'Plan ' + a.title}
                    onClick={() => plan({ activityId: a.id })}
                  >
                    <PlusIcon weight="bold" />
                  </button>
                </footer>
              </article>
            )
          })}
        </div>
        {!picks.length && (
          <Route to="/app/discover" className="ap-text">
            Explore the full activity library
          </Route>
        )}
      </section>
      {status && <FreePicker close={() => show(false)} />}
    </>
  )
}

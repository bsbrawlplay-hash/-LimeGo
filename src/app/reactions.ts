import { friendsOf, isFree, visible, type Workspace } from '../data/model.ts'
import { canAccess, type Sticker } from '../events/domain.ts'
export type Reaction = { pose: Sticker; text: string; travel?: boolean }
// Prioritize personal milestones above group updates. Initial load is silent.
export function reaction(
  previous: Workspace,
  current: Workspace,
  id: string,
  now: number,
): Reaction | undefined {
  const before = previous.profiles.find((p) => p.id === id),
    me = current.profiles.find((p) => p.id === id)
  if (!me?.privacy.companion || !before || previous === current) return
  const plans = current.events.filter((e) => canAccess(e, id))
  const earlier = (key: string) => previous.events.find((e) => e.id === key)
  const stamped = plans.find(
    (e) => e.rsvp[id] === 'going' && e.status === 'completed' && earlier(e.id)?.status === 'upcoming',
  )
  if (stamped) return { pose: 'Celebrate', text: 'New passport stamp!', travel: true }
  if (me.vibes > before.vibes) return { pose: 'Dance', text: 'You found a match!' }
  if (me.accessory !== before.accessory) return { pose: 'Cool', text: 'A fresh look for Limy!' }
  if (!me.privacy.notifications) return
  const all = plans.find(
    (e) =>
      e.status === 'upcoming' &&
      e.participants.length > 1 &&
      e.participants.every((p) => e.rsvp[p.id] === 'going') &&
      earlier(e.id)?.participants.some((p) => earlier(e.id)?.rsvp[p.id] !== 'going'),
  )
  if (all) return { pose: 'Dance', text: 'Everyone’s in for ' + all.title + '!' }
  if (plans.some((e) => e.owner === id && !earlier(e.id) && e.status === 'upcoming'))
    return { pose: 'Packed', text: 'A new plan on the calendar!', travel: true }
  const free = friendsOf(current, id).find((p) => {
    const old = previous.profiles.find((q) => q.id === p.id)
    return (
      visible(current, p, id, 'now') &&
      isFree(p, now) &&
      old &&
      (!isFree(old, now) || !visible(previous, old, id, 'now'))
    )
  })
  if (free) return { pose: 'Happy', text: free.name + ' is free now!' }
}

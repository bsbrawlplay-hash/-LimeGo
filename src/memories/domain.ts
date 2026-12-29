import { canSeeBucket, visible, type Bucket, type Profile, type Wish, type Workspace } from '../data/model.ts'
import { canAccess, type PlanEvent } from '../events/domain.ts'
import { activities, type Activity } from '../discovery/catalog.ts'
import { eligible } from '../discovery/engine.ts'
import { local, overlap, step, weekday } from '../time/overlap.ts'

export const catalog = new Map(activities.map((a) => [a.id, a]))
export const activityOf = (idea: Wish | PlanEvent) => catalog.get(idea.activityId ?? '')

export function crewIds(db: Workspace, bucket: Bucket) {
  // A collaborator cannot see all of the owner’s friendship edges. Keep the full
  // audience here so missing profiles suppress a match rather than shrink the group.
  const members = bucket.circle
    ? (db.circles.find((c) => c.id === bucket.circle)?.members ?? [])
    : bucket.friends
  return [...new Set([bucket.owner, ...members])]
}

export function matchesFilter(idea: Wish, category: string, budget: string) {
  const a = activityOf(idea)
  if (category && category !== (a?.category ?? 'Custom')) return false
  return !budget || (!!a && a.maxBudget <= Number(budget))
}

function period(slot: number) {
  return slot < 24 || slot >= 88 ? 'Night' : slot < 48 ? 'Morning' : slot < 68 ? 'Afternoon' : 'Evening'
}

// Missing or hidden schedules invalidate an everyone-free recommendation.
// Only apply availability exceptions and dayparts in the relevant local zones.
export function suggestDates(db: Workspace, me: Profile, bucket: Bucket, ideas: Wish[], now: number) {
  if (!canSeeBucket(db, bucket, me.id)) return []
  const ids = crewIds(db, bucket)
  const members = db.profiles.filter((p) => ids.includes(p.id) && visible(db, p, me.id, 'availability'))
  if (members.length !== ids.length) return []
  const suggestions = ideas
    .filter((item) => !item.done && !item.eventId)
    .map((item) => ({ item, activity: activityOf(item) }))
    .filter(({ activity: a }) => !a || eligible(a, { minPeople: members.length, budget: me.budget }))
    .sort((a, b) => b.item.votes.length - a.item.votes.length)
  if (!suggestions.length) return []
  const windows = overlap(members, now + step, now + 14 * 86400000, ids, ids.length, 15, 40)
  const conflicts = db.events.filter(
    (e) =>
      e.status === 'upcoming' &&
      canAccess(e, me.id) &&
      e.start + e.duration * 60000 > now &&
      confirmed(e).some((p) => ids.includes(p.id)),
  )
  const startFor = (a: Activity | undefined, { start, end }: { start: number; end: number }) => {
    const duration = (a?.minutes ?? 60) * 60000
    for (let t = start; t + duration <= end; t += step) {
      if (conflicts.some((e) => t < e.start + e.duration * 60000 && t + duration > e.start)) continue
      if (!a || a.times.includes(period(local(t, me.zone).slot))) return t
    }
  }
  const slots: { item: Wish; start: number; people: string[] }[] = []
  for (const { item, activity } of suggestions) {
    for (const window of windows) {
      const start = startFor(activity, window)
      if (start !== undefined) slots.push({ item, start, people: ids.filter((id) => id !== me.id) })
    }
    if (slots.length) break
  }
  return slots.sort((a, b) => a.start - b.start).slice(0, 3)
}

export const confirmed = (e: PlanEvent) => e.participants.filter((p) => e.rsvp[p.id] === 'going')
export function journal(db: Workspace, me: Profile) {
  return db.events
    .filter((e) => e.status === 'completed' && canAccess(e, me.id) && e.rsvp[me.id] === 'going')
    .sort((a, b) => b.start - a.start)
}
export function captionFor(db: Workspace, me: Profile, e: PlanEvent) {
  if (!canAccess(e, me.id) || e.status !== 'completed') return ''
  const owner = db.profiles.find((p) => p.id === e.owner)
  return e.owner === me.id || owner?.privacy.memories ? (e.caption?.trim() ?? '') : ''
}

export function monthOf(e: PlanEvent, zone: string) {
  return local(e.start, zone).day.slice(0, 7)
}

function top(values: string[]) {
  const counts = new Map<string, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  const n = Math.max(0, ...counts.values())
  const leaders = Array.from(counts.keys()).filter((value) => counts.get(value) === n)
  if (!leaders.length) return ''
  return leaders.length === 1 ? leaders[0] : leaders.length + ' tied'
}
export function summary(events: PlanEvent[], zone: string) {
  const grouped = events.filter((e) => confirmed(e).length > 1)
  return {
    count: events.length,
    together: grouped.reduce((total, e) => total + e.duration, 0),
    activity: top(events.map((e) => activityOf(e)?.title || e.title)),
    category: top(events.flatMap((e) => activityOf(e)?.category ?? [])),
    month: top(
      events.map((e) =>
        new Date(e.start).toLocaleString('en-US', { timeZone: zone, month: 'short', year: 'numeric' }),
      ),
    ),
  }
}

export function stampFor(e: PlanEvent) {
  const a = activityOf(e)
  const name = a?.title ?? e.title
  const match = [
    [/sunset/i, 'Sunset Hunter', 'sun'],
    [/beach|surf|seaside|coast/i, 'Beach Explorer', 'waves'],
    [/ferry|paddle|sail|lake|water/i, 'Wave Rider', 'waves'],
    [/bike|cycle|cycling/i, 'Two Wheels', 'ball'],
    [/park|forest|hike/i, 'Trail Scout', 'leaf'],
    [/pizza/i, 'Pizza Society', 'pizza'],
    [/bowling/i, 'Bowling Club', 'ball'],
    [/picnic/i, 'Picnic Pioneer', 'leaf'],
    [/coffee|café|cafe/i, 'Coffee Club', 'coffee'],
    [/road trip|train|travel/i, 'Travel Crew', 'plane'],
    [/game|gaming/i, 'Game Club', 'star'],
    [/creative|photography|sketch|paint/i, 'Creative Soul', 'sun'],
    [/nature|walk|camp|outdoor/i, 'Trail Scout', 'leaf'],
  ] as const
  const found = match.find(([re]) => re.test(name + ' ' + (a?.category ?? '')))
  const seed = Array.from(e.id).reduce((k, c) => (k * 31 + c.charCodeAt(0)) >>> 0, 0)
  return {
    label: found?.[1] ?? 'Adventure Club',
    art: found?.[2] ?? 'star',
    color: ['#bf441d', '#176ba0', '#457624'][seed % 3],
    angle: (seed % 19) - 9,
  }
}

export function achievements(db: Workspace, me: Profile) {
  const done = journal(db, me)
  const lists = db.buckets.filter((b) => canSeeBucket(db, b, me.id))
  return [
    { title: 'First Adventure', goal: 'Complete a plan', accessory: 'Camera', earned: done.length > 0 },
    {
      title: 'Weekend Explorer',
      goal: 'Finish a weekend adventure',
      accessory: 'Bucket hat',
      earned: done.some((e) => weekday(local(e.start, me.zone).day) >= 5),
    },
    {
      title: 'First Group Plan',
      goal: 'Finish a plan with a friend',
      accessory: 'Twin cherries',
      earned: done.some((e) => confirmed(e).length > 1),
    },
    {
      title: 'Bucket List Beginner',
      goal: 'Tick off a list idea',
      accessory: 'Beach umbrella',
      earned: lists.some((b) => b.items.some((i) => i.done)),
    },
    {
      title: 'First Vibe Match',
      goal: 'Find a match with friends',
      accessory: 'Heart pin',
      earned: me.vibes > 0,
    },
    {
      title: 'Travel Companion',
      goal: 'Complete a travel activity',
      accessory: 'Plane pin',
      earned: done.some((e) => activityOf(e)?.category === 'Travel'),
    },
    { title: 'Five Adventures', goal: 'Complete five plans', accessory: 'Crown', earned: done.length >= 5 },
  ].map((badge) => (db.rewards ? { ...badge, earned: db.rewards.includes(badge.title) } : badge))
}

import type { Person, PlanEvent } from '../events/domain.ts'
import type { Schedule } from '../time/overlap.ts'
import { preset } from '../time/overlap.ts'
export type Visibility = 'Only me' | 'Friends' | 'Selected' | 'Circles'
export type Privacy = {
  availability: Visibility
  now: Visibility
  selected: string[]
  circleIds?: string[]
  requests: boolean
  circles: boolean
  secret: boolean
  notifications: boolean
  location: boolean
  memories: boolean
  motion: boolean
  sound: boolean
  companion: boolean
}
export type Profile = Person &
  Schedule & {
    bio?: string
    username: string
    preferences: string[]
    budget: number
    privacy: Privacy
    blocked: string[]
    free?: { activity: string; until: number; minutes?: number }
    saved: string[]
    rejected: string[]
    notes: Record<string, string>
    accessory: string
    vibes: number
  }
export type FriendLink = { from: string; to: string; accepted: boolean }
export type Circle = {
  admins?: string[]
  id: string
  name: string
  owner: string
  members: string[]
  invited: string[]
  color: string
  preferences: string[]
}
export type Drop = {
  id: string
  owner: string
  title: string
  activity: string
  area: string
  start: number
  expires: number
  budget: number
  capacity: number
  invited: string[]
  joined: string[]
}
export type Interest = { id: string; from: string; to: string; activity: string; expires: number }
export type Wish = {
  id: string
  title: string
  activityId?: string
  notes: string
  votes: string[]
  done: boolean
  eventId?: string
}
export type Bucket = {
  id: string
  title: string
  owner: string
  circle?: string
  friends: string[]
  items: Wish[]
}
export type RoomMember = Person & { hours: number[]; vote?: string }
export type QuickRoom = {
  id: string
  owner: string
  name: string
  description: string
  options: string[]
  zone: string
  first: string
  days: number
  duration: number
  low: number
  high: number
  expires: number
  members: RoomMember[]
  token: string
  closed: boolean
  eventId?: string
}
export type Wheel = {
  created: string
  id: string
  host: string
  people: string[]
  deck: string[]
  turn: number
  winner: number | null
  starts: number | null
}
export type Workspace = {
  revision?: number
  rewards?: string[]
  threads?: { target: string; circle: boolean; last: string; unread: number }[]
  alerts?: { id: string; kind: string; path: string; opened: boolean; at: string }[]
  wheels?: Wheel[]
  version: 2
  profiles: Profile[]
  links: FriendLink[]
  circles: Circle[]
  events: PlanEvent[]
  drops: Drop[]
  interests: Interest[]
  buckets: Bucket[]
  rooms: QuickRoom[]
}
export const emptyWorkspace = (): Workspace => ({
  version: 2,
  profiles: [],
  links: [],
  circles: [],
  events: [],
  drops: [],
  interests: [],
  buckets: [],
  rooms: [],
})
export function profile(
  name: string,
  username: string,
  avatar: number,
  zone: string,
  when: string,
  id = crypto.randomUUID() as string,
): Profile {
  return {
    id,
    name,
    username,
    avatar,
    zone,
    weekly: preset(when),
    exceptions: {},
    preferences: [],
    budget: 25,
    privacy: {
      availability: 'Friends',
      now: 'Friends',
      selected: [],
      requests: true,
      circles: true,
      secret: false,
      notifications: true,
      location: false,
      memories: false,
      motion: true,
      sound: false,
      companion: true,
    },
    blocked: [],
    saved: [],
    rejected: [],
    accessory: 'Classic',
    notes: {},
    vibes: 0,
  }
}
export function demoWorkspace(names: readonly string[], zone: string) {
  const db = emptyWorkspace()
  db.profiles = ['Jamie', ...names].map((name, i) => {
    const p = profile(
      name,
      name.toLowerCase(),
      i ? i - 1 : 5,
      zone,
      i === 4 ? 'Weekends' : 'Evenings',
      'sample-' + i,
    )
    p.privacy.secret = true
    if (i === 1 || i === 2)
      p.free = { activity: i === 1 ? 'Coffee' : 'Gaming', until: Date.now() + i * 3600000 }
    return p
  })
  const self = db.profiles[0]
  db.links = db.profiles.slice(1, 5).map((p) => ({ from: self.id, to: p.id, accepted: true }))
  db.links.push({ from: 'sample-5', to: self.id, accepted: false })
  db.circles.push({
    id: 'sample-circle',
    name: 'The Weekend Crew',
    owner: self.id,
    members: db.profiles.slice(0, 4).map((p) => p.id),
    invited: [],
    preferences: [],
    color: 'var(--blue)',
  })
  return db
}
export function paired(a: string, b: string, row: Pick<FriendLink, 'from' | 'to'>) {
  return (row.from === a && row.to === b) || (row.from === b && row.to === a)
}
export function connected(db: Workspace, a: string, b: string) {
  const p = db.profiles.find((p) => p.id === a),
    q = db.profiles.find((p) => p.id === b)
  return (
    !!p &&
    !!q &&
    !p.blocked.includes(b) &&
    !q.blocked.includes(a) &&
    db.links.some((r) => r.accepted && paired(a, b, r))
  )
}
export const friendsOf = (db: Workspace, id: string) => db.profiles.filter((p) => connected(db, id, p.id))
export function visible(db: Workspace, p: Profile, viewer: string, key: 'availability' | 'now') {
  const rule = p.privacy[key]
  return (
    viewer === p.id ||
    (rule === 'Circles' &&
      !p.blocked.includes(viewer) &&
      !db.profiles.find((q) => q.id === viewer)?.blocked.includes(p.id) &&
      db.circles.some(
        (c) =>
          c.members.includes(viewer) &&
          c.members.includes(p.id) &&
          (p.privacy.circleIds === undefined || p.privacy.circleIds.includes(c.id)),
      )) ||
    (connected(db, p.id, viewer) &&
      (rule === 'Friends' || (rule === 'Selected' && p.privacy.selected.includes(viewer))))
  )
}
export function isFree(p: Profile, now = Date.now()) {
  return !!p.free && p.free.until > now
}
export function block(db: Workspace, me: Profile, id: string) {
  if (!me.blocked.includes(id)) me.blocked.push(id)
  db.links = db.links.filter((l) => !paired(me.id, id, l))
  db.interests = db.interests.filter((l) => !paired(me.id, id, l))
  db.drops.forEach((d) => {
    if (d.owner === me.id || d.owner === id) {
      const other = d.owner === id ? me.id : id
      d.invited = d.invited.filter((k) => k !== other)
      d.joined = d.joined.filter((k) => k !== other)
    }
  })
  db.circles.forEach((c) => {
    if (c.owner === me.id || c.owner === id) {
      const other = c.owner === id ? me.id : id
      c.members = c.members.filter((k) => k !== other)
      c.invited = c.invited.filter((k) => k !== other)
    }
  })
}
export function secretMatch(db: Workspace, viewer: string, other: string, now: number) {
  if (
    !connected(db, viewer, other) ||
    !db.profiles.filter((p) => [viewer, other].includes(p.id)).every((p) => p.privacy.secret)
  )
    return null
  const live = db.interests.filter((r) => paired(viewer, other, r) && r.expires > now)
  const mine = live.find((r) => r.from === viewer),
    theirs = live.find((r) => r.from === other)
  if (!mine || !theirs) return null
  if (mine.activity === 'Anything') return theirs.activity
  return theirs.activity === 'Anything' || mine.activity === theirs.activity ? mine.activity : null
}
export function canJoin(d: Drop, id: string, now: number) {
  return (
    d.invited.includes(id) &&
    d.expires > now &&
    d.start > now &&
    !d.joined.includes(id) &&
    d.joined.length < d.capacity
  )
}
export function roomAccess(room: QuickRoom, user: string, token: string, now = Date.now()) {
  return (
    room.owner === user ||
    (!room.closed &&
      room.expires > now &&
      (room.members.some((m) => m.id === user) || Boolean(token && room.token === token)))
  )
}
export function canSeeBucket(db: Workspace, b: Bucket, user: string) {
  if (b.owner === user) return true
  if (
    db.profiles.some(
      (p) => (p.id === b.owner && p.blocked.includes(user)) || (p.id === user && p.blocked.includes(b.owner)),
    )
  )
    return false
  return b.circle
    ? db.circles.some((c) => c.id === b.circle && c.members.includes(user) && c.members.includes(b.owner))
    : b.friends.includes(user) && connected(db, b.owner, user)
}
export const toggle = <T>(list: T[], item: T): T[] =>
  list.includes(item) ? list.filter((i) => i !== item) : [...list, item]

import { test } from 'node:test'
import { deepEqual, equal, ok } from 'node:assert/strict'
import {
  block,
  canJoin,
  canSeeBucket,
  demoWorkspace,
  isFree,
  roomAccess,
  secretMatch,
  visible,
  type QuickRoom,
  type Drop,
} from './model.ts'
import { matches, hour, tally, roomSlots } from '../rooms/domain.ts'
const sample = () => demoWorkspace(['A', 'B', 'C', 'D', 'E'], 'UTC')
test('Mutual, unexpired and compatible interest requires both opt-ins and an active friendship', () => {
  const db = sample(),
    [a, b] = db.profiles
  db.interests.push({ id: 'i', from: a.id, to: b.id, expires: 9, activity: 'Coffee' })
  const inspect = () => secretMatch(db, b.id, a.id, 7)
  equal(inspect(), null)
  db.interests.push({ id: 'j', from: b.id, to: a.id, expires: 11, activity: 'Dinner' })
  equal(inspect(), null)
  db.interests[1].activity = 'Anything'
  equal(inspect(), 'Coffee')
  equal(secretMatch(db, a.id, b.id, 9), null)
  b.privacy.secret = false
  equal(inspect(), null)
  b.privacy.secret = true
  block(db, b, a.id)
  equal(inspect(), null)
  equal(db.interests.length, 0)
})
test('Status expiry, selective visibility, shared list permissions and blocks', () => {
  const db = sample(),
    [a, b, c] = db.profiles
  a.free = { until: 200, activity: 'Coffee' }
  a.privacy.now = 'Selected'
  a.privacy.selected = [b.id]
  ok(visible(db, a, b.id, 'now'))
  equal(visible(db, a, c.id, 'now'), false)
  equal(isFree(a, 200), false)
  equal(isFree(a, 199), true)
  const list = { id: 'b', title: 'Ideas', owner: a.id, friends: [b.id], items: [] }
  equal(canSeeBucket(db, list, b.id), true)
  block(db, a, b.id)
  equal(canSeeBucket(db, list, b.id), false)
  equal(visible(db, a, b.id, 'now'), false)
})
test('Drop-In rejects uninvited, late, duplicate and over-capacity joins', () => {
  const d: Drop = {
    id: 'i',
    owner: 'x',
    title: 'Walk',
    activity: 'Walk',
    area: '',
    budget: 0,
    start: 11,
    expires: 9,
    capacity: 1,
    invited: ['a', 'b'],
    joined: [],
  }
  ok(canJoin(d, 'a', 8))
  equal(canJoin(d, 'a', 9), false)
  equal(canJoin(d, 'stranger', 5), false)
  d.joined.push('b')
  equal(canJoin(d, 'a', 5), false)
  equal(canJoin(d, 'b', 5), false)
})
const room = (): QuickRoom => ({
  id: 'r',
  name: 'Games',
  description: '',
  owner: 'a',
  zone: 'UTC',
  first: '2028-01-01',
  days: 2,
  duration: 120,
  low: 0,
  high: 10,
  expires: hour * 10,
  closed: false,
  token: crypto.randomUUID(),
  options: ['a', 'b'],
  members: [
    { name: 'Host', avatar: 0, id: 'a', hours: [hour, 2 * hour, 3 * hour], vote: 'b' },
    { name: 'Guest', avatar: 1, id: 'b', hours: [2 * hour, 3 * hour] },
  ],
})
test('Access requires a live invitation or room membership, except for host history', () => {
  const r = room()
  equal(roomAccess(r, 'guest', '', 1), false)
  equal(roomAccess(r, 'guest', r.id, 1), false)
  ok(roomAccess(r, 'guest', r.token, 1))
  ok(roomAccess(r, 'b', '', 1))
  equal(roomAccess(r, 'b', r.token, r.expires), false)
  r.closed = true
  equal(roomAccess(r, 'b', r.token, 1), false)
  ok(roomAccess(r, 'a', '', r.expires))
})
test('Only contiguous room hours count, skipping past times and non-existent hours', () => {
  const r = room()
  deepEqual(
    matches(r, 0).map((w) => w.start),
    [hour * 2],
  )
  equal(matches(r, hour * 2 + 1).length, 0)
  deepEqual(tally(r)[0], { id: 'b', votes: 1 })
  equal(roomSlots('2026-03-08', 1, 'America/New_York').slots[0][2], null)
})

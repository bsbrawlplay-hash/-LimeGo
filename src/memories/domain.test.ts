import assert from 'node:assert/strict'
import { test } from 'node:test'
import { demoWorkspace, type Bucket, type Wish } from '../data/model.ts'
import { createEvent, type PlanEvent } from '../events/domain.ts'
import { activities } from '../discovery/catalog.ts'
import {
  achievements,
  captionFor,
  journal,
  matchesFilter,
  monthOf,
  stampFor,
  suggestDates,
  summary,
} from './domain.ts'

function sample() {
  const db = demoWorkspace(['Maya', 'Leo', 'Jules', 'Sam', 'Dani'], 'UTC')
  const [me, maya, leo] = db.profiles
  const a = activities.find((a) => a.title === 'Sunset Picnic')!
  const event: PlanEvent = {
    ...createEvent({
      title: 'Sunset with friends',
      owner: me,
      participants: [maya, leo],
      activityId: a.id,
      start: Date.UTC(2026, 7, 1, 0, 30),
      duration: 90,
    }),
    caption: 'Keep this with us',
    status: 'completed',
  }
  const wish: Wish = {
    id: 'item',
    title: a.title,
    activityId: a.id,
    votes: [maya.id],
    notes: '',
    done: false,
  }
  const list: Bucket = {
    id: 'list',
    owner: me.id,
    title: 'Summer',
    items: [wish],
    friends: [maya.id, leo.id],
  }
  db.buckets.push(list)
  db.events.push(event)
  return { db, me, maya, leo, event, list, wish }
}

test('passport and group minutes count confirmed attendance only', () => {
  const { db, me, maya, leo, event } = sample()
  assert.equal(journal(db, maya).length, 0)
  assert.equal(summary(journal(db, me), 'UTC').together, 0)
  event.rsvp[maya.id] = 'going'
  event.rsvp[leo.id] = 'maybe'
  assert.equal(journal(db, leo).length, 0)
  assert.equal(journal(db, maya).length, 1)
  assert.deepEqual(summary(journal(db, maya), 'UTC'), {
    activity: 'Sunset Picnic',
    category: 'Outdoor adventures',
    month: 'Aug 2026',
    count: 1,
    together: 90,
  })
  assert.equal(monthOf(event, 'America/New_York'), '2026-07')
  assert.equal(stampFor(event).label, 'Sunset Hunter')
  event.status = 'cancelled'
  assert.equal(journal(db, me).length, 0)
})

test('sharing captions requires the owner’s opt-in and event membership', () => {
  const { db, me, maya, event } = sample()
  assert.equal(captionFor(db, maya, event), '')
  assert.equal(captionFor(db, me, event), event.caption)
  me.privacy.memories = true
  assert.equal(captionFor(db, maya, event), event.caption)
  assert.equal(captionFor(db, db.profiles[4], event), '')
})

test('suggestions require shared availability for the full duration', () => {
  const { db, me, maya, leo, list, wish } = sample()
  const now = Date.UTC(2026, 7, 22, 8)
  assert.equal(suggestDates(db, me, list, list.items, now)[0].start, Date.UTC(2026, 7, 22, 18))
  maya.exceptions['2026-08-22'] = []
  assert.equal(suggestDates(db, me, list, list.items, now)[0].start, Date.UTC(2026, 7, 23, 18))
  leo.privacy.availability = 'Selected'
  assert.deepEqual(suggestDates(db, me, list, list.items, now), [])
  leo.privacy.selected.push(me.id)
  leo.weekly = leo.weekly.filter((t) => t % 96 < 76)
  assert.deepEqual(suggestDates(db, me, list, list.items, now), [])
  assert.equal(matchesFilter(wish, '', '5'), false)
  assert.equal(matchesFilter(wish, 'Outdoor adventures', '10'), true)
  assert.equal(matchesFilter(wish, 'Creative', ''), false)
})

test('an unseen collaborator never yields an incomplete group match', () => {
  const { db, me, list, leo } = sample()
  db.profiles = db.profiles.filter((p) => p.id !== leo.id)
  assert.deepEqual(suggestDates(db, me, list, list.items, Date.UTC(2026, 7, 22, 8)), [])
})

test('a known upcoming plan prevents a conflicting suggestion', () => {
  const { db, me, list, event } = sample()
  event.start = Date.UTC(2026, 7, 22, 18)
  event.status = 'upcoming'
  event.duration = 60
  assert.equal(
    suggestDates(db, me, list, list.items, Date.UTC(2026, 7, 22, 8))[0].start,
    Date.UTC(2026, 7, 22, 19),
  )
})

test('completed, planned or over-budget ideas never surface as unfinished matches', () => {
  const { db, me, list, wish } = sample()
  const run = () => suggestDates(db, me, list, list.items, Date.UTC(2026, 7, 22, 8))
  assert.ok(run().length)
  wish.done = true
  assert.deepEqual(run(), [])
  wish.done = false
  wish.eventId = 'linked'
  assert.deepEqual(run(), [])
  delete wish.eventId
  me.budget = 0
  assert.deepEqual(run(), [])
})

test('rewards derive from real list actions, attendance and Vibe Match results', () => {
  const { db, me, maya, wish, event } = sample()
  const earned = () =>
    achievements(db, me)
      .filter((r) => r.earned)
      .map((r) => r.title)
  assert.deepEqual(earned(), ['First Adventure', 'Weekend Explorer'])
  wish.done = true
  me.vibes++
  event.rsvp[maya.id] = 'going'
  assert.deepEqual(earned(), [
    'First Adventure',
    'Weekend Explorer',
    'First Group Plan',
    'Bucket List Beginner',
    'First Vibe Match',
  ])
})

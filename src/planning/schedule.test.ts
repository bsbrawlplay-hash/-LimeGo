import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { test } from 'node:test'
import {
  bestTime,
  guestId,
  newRoom,
  nextMonday,
  sampleWeek,
  slot,
  timeLabel,
  weekLabel,
} from './schedule.ts'
import { roomFromHash, roomHash } from './room.ts'

test('a real three-hour match is shown until the user changes the sample', () => {
  const people = sampleWeek()
  const first = bestTime(people)
  ok(first)
  equal(timeLabel(first), 'Saturday, 6–9 PM')
  equal(first.ids.length, 4)
  people[0].free = people[0].free.filter((time) => time !== slot(5, 2))
  const edited = bestTime(people)
  ok(edited)
  equal(timeLabel(edited), 'Saturday, 7–9 PM')
})

test('no match if the host cannot attend, even when friends agree', () => {
  equal(
    bestTime([
      { id: guestId, free: [0] },
      { id: 0, free: [1] },
      { id: 1, free: [1] },
    ]),
    null,
  )
})

test('adjacent hours with different groups or on different days stay separate', () => {
  const people = [
    { id: guestId, free: [4, 5, 6] },
    { id: 0, free: [4] },
    { id: 1, free: [5, 6] },
  ]
  deepStrictEqual(bestTime(people), { day: 0, start: 8, end: 9, ids: [guestId, 0] })
})

test('prefer the most attendees, then the longest shared block, then the earliest', () => {
  const people = [
    { id: guestId, free: [0, 2, 3, 4, 6, 7, 8, 11] },
    { id: 0, free: [0, 2, 3, 4, 6, 7, 8, 11] },
    { id: 1, free: [] as number[] },
  ]
  deepStrictEqual(bestTime(people), { day: 0, start: 6, end: 9, ids: [guestId, 0] })
  people[2].free = [11]
  deepStrictEqual(bestTime(people), { day: 1, start: 9, end: 10, ids: [guestId, 0, 1] })
})

test('sample weeks roll into the next year on local dates', () => {
  equal(nextMonday(new Date(2026, 11, 27)), '2026-12-28')
  equal(nextMonday(new Date(2026, 11, 28)), '2027-01-04')
  equal(weekLabel('2026-12-28'), 'Dec 28 – Jan 3')
})

test('a room snapshot carries edited schedules and international names', () => {
  const room = { ...newRoom(), name: 'Café à Montréal', host: '明', people: sampleWeek(), confirmed: true }
  deepStrictEqual(roomFromHash(roomHash(room)), room)
})

test('malformed fragments, fake confirmations and invalid slots cannot create a room', () => {
  const room = { ...newRoom(), name: 'Summer' }
  equal(roomFromHash('#room=***'), null)
  equal(roomFromHash(roomHash({ ...room, confirmed: true })), null)
  equal(roomFromHash(roomHash({ ...room, monday: '2026-02-30' })), null)
  room.people[0].free = [42]
  equal(roomFromHash(roomHash(room)), null)
})

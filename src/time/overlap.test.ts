import { test } from 'node:test'
import { deepEqual, equal } from 'node:assert/strict'
import { available, daySlots, local, overlap, preset, shift, step, weekday } from './overlap.ts'
const stamp = (iso: string) => Date.parse(iso + 'Z')
const start = stamp('2026-01-05T00:00')
const person = (id: string, weekly: number[], zone = 'UTC') => ({ id, weekly, exceptions: {}, zone })
test('Weekly presets and explicit empty exceptions on year boundaries', () => {
  const p = { ...person('a', preset('Evenings')), exceptions: { '2027-01-01': [] } }
  equal(available(p, stamp('2026-12-31T18:00')), true)
  equal(available(p, stamp('2027-01-01T18:00')), false)
  equal(available(p, stamp('2027-01-08T20:45')), true)
  equal(available(p, stamp('2027-01-08T21:00')), false)
  equal(weekday('2026-01-05'), 0)
  equal(shift('2028-02-28', 1), '2028-02-29')
  deepEqual(daySlots(p, '2027-01-01'), [])
})
test('Timezone conversion aligns a previous-day evening and a fractional offset', () => {
  const india = person('IN', [22, 23, 24, 25], 'Asia/Kolkata')
  const us = person('NY', [6 * 96 + 76, 6 * 96 + 77, 6 * 96 + 78, 6 * 96 + 79], 'America/New_York')
  deepEqual(local(start, india.zone), { day: '2026-01-05', slot: 22 })
  deepEqual(local(start, us.zone), { day: '2026-01-04', slot: 76 })
  deepEqual(overlap([india, us], start, start + 5 * step, ['IN'], 2, 60), [
    { start, end: start + 4 * step, ids: ['IN', 'NY'] },
  ])
})
test('US spring-forward gap and repeated hour count elapsed minutes once per instant', () => {
  const sunday = 6 * 96
  const ny = person(
    'ny',
    Array.from({ length: 12 }, (_, i) => sunday + 4 + i),
    'America/New_York',
  )
  const spring = stamp('2026-03-08T06:00')
  const fall = stamp('2026-11-01T05:00')
  equal(local(spring + 4 * step, ny.zone).slot, 12)
  equal(local(fall + 4 * step, ny.zone).slot, 4)
  equal(overlap([ny], spring, spring + 16 * step, [], 1, 121).length, 0)
  equal(overlap([ny], spring, spring + 16 * step, [], 1, 120)[0].end, spring + 8 * step)
  equal(overlap([ny], fall, fall + 16 * step, [], 1, 240)[0].end, fall + 16 * step)
})
test('No phantom hour when adjacent slots have different guests', () => {
  const team = [person('host', [0, 1, 2, 3]), person('b', [0, 1]), person('c', [2, 3])]
  equal(overlap(team, start, start + 4 * step, ['host'], 2, 60).length, 0)
  equal(overlap(team, start, start + 4 * step, ['host'], 2, 30).length, 2)
  equal(overlap(team, start, start + 4 * step, ['b', 'c'], 2, 15).length, 0)
  equal(overlap(team, start + 1, start + 4 * step, ['host', 'b'], 2, 30).length, 0)
})
test('Choose attendance first, then duration, then earliest non-overlapping alternatives', () => {
  const team = [
    person('h', [0, 1, 2, 3, 6, 7, 9, 10, 11]),
    person('b', [0, 1, 2, 3, 6, 7, 9, 10, 11]),
    person('c', [6, 7]),
  ]
  deepEqual(
    overlap(team, start, start + 12 * step, ['h'], 2, 30).map((w) => w.start),
    [start + 6 * step, start, start + 9 * step],
  )
})

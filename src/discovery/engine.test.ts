import { test } from 'node:test'
import assert from 'node:assert/strict'
import { activities, categories, moods, times, weather } from './catalog.ts'
import {
  castVote,
  eligible,
  estimate,
  newSession,
  rankVotes,
  recommend,
  validSession,
  wheelIndex,
  wheelSlice,
  wheelTarget,
  type Session,
  type Vote,
} from './engine.ts'

const deck = ['sunset-picnic', 'coffee-shop-adventure', 'photography-walk'].map(
  (id) => activities.find((a) => a.id === id)!,
)
const [picnic, coffee, photos] = deck
const crew = ['a', 'b', 'c'].map((id, avatar) => ({ id, name: id, avatar }))
function ballot(s: Session, votes: Vote[]) {
  for (const vote of votes) s = castVote(s, vote, crew.length)
  return s
}

test('at least 120 unique activities across 20 complete categories', () => {
  assert.ok(activities.length >= 120 && categories.length >= 20)
  for (const k of ['title', 'id', 'description'] as const)
    assert.equal(new Set(activities.map((a) => a[k])).size, activities.length)
  for (const a of activities) {
    assert.match(a.id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.equal(a.currency, 'USD')
    assert.ok(a.minBudget >= 0 && a.maxBudget >= a.minBudget)
    assert.ok(a.minutes > 0 && a.minPeople >= 2 && a.maxPeople >= a.minPeople)
    assert.ok(a.icon && a.safety && a.accessibility)
    assert.ok(a.materials.length && a.instructions.length >= 3 && a.checklist.length)
    assert.ok(a.moods.length && a.moods.every((m) => (moods as readonly string[]).includes(m)))
    assert.ok(a.times.length && a.times.every((t) => times.includes(t)))
    assert.ok(a.weather.length && a.weather.every((w) => weather.includes(w)))
  }
})

test('budget uses upper estimate and strict under bounds', () => {
  assert.equal(estimate(picnic, 4), '$20–40')
  assert.equal(estimate(photos), 'Free')
  assert.ok(eligible(picnic, { budget: 10 }))
  for (const budget of [9.99, -1, NaN]) assert.ok(!eligible(picnic, { budget }))
  const free = recommend({ budget: 0 })
  assert.ok(free.length > 1 && free.every(({ activity: a }) => a.minBudget === 0 && a.maxBudget === 0))
})

test('availability, setting, weather and group constrain suggestions before ranking', () => {
  const plan = {
    minPeople: 3,
    maxPeople: 5,
    minutes: 90,
    location: 'Outdoor',
    energy: 'Low',
    mood: 'Chill',
    time: 'Evening',
    weather: 'Clear',
  }
  assert.ok(eligible(picnic, plan))
  for (const invalid of [
    { minPeople: 1 },
    { minPeople: 2.5 },
    { maxPeople: 2 },
    { maxPeople: 13 },
    { minutes: 89 },
    { time: 'Morning' },
    { energy: 'High' },
    { mood: 'Active' },
    { weather: 'Rain' },
    { location: 'Indoor' },
  ]) {
    assert.ok(!eligible(picnic, { ...plan, ...invalid }))
  }
  assert.deepEqual(
    recommend(plan, deck).map((r) => r.activity.id),
    [picnic.id],
  )
  assert.deepEqual(recommend({ minPeople: 99 }), [])
  assert.deepEqual(recommend({ location: 'Outdoor', weather: 'Rain' }), [])
})

test('ranking accounts for personal taste, group preferences, prior plans, custom lists and exclusions', () => {
  const ranked = recommend(
    {
      memberPreferences: [['Photography'], ['Photography'], ['Coffee']],
      preferred: [coffee.category],
      previous: [coffee.id],
      exclude: [picnic.id],
      minutes: 90,
      budget: 10,
    },
    deck,
  )
  assert.deepEqual(
    ranked.map((r) => r.activity),
    [photos, coffee],
  )
  assert.match(ranked[0].reason, /2 preferences.*new to your crew.*within budget/)
  assert.equal(recommend({ preferred: [coffee.category] }, deck)[0].activity, coffee)
  assert.deepEqual(recommend({ custom: [] }, deck), [])
  assert.deepEqual(
    recommend({ custom: [picnic.id, coffee.id], exclude: [coffee.id] }).map((r) => r.activity),
    [picnic],
  )
})

test('Vibe Match requires all votes and explicit handoffs, without saving individual ballots', () => {
  let s = newSession(deck, crew)
  assert.throws(() => newSession(deck, [crew[0], crew[0]]))
  s = ballot(s, [1, 2, 1])
  assert.deepEqual(s.current, [])
  assert.equal(s.pass, true)
  assert.equal(castVote(s, 2, crew.length), s)
  assert.deepEqual(rankVotes(deck, crew, s), [])
  s = ballot({ ...s, pass: false }, [1, 2, 0])
  s = ballot({ ...s, pass: false }, [1, 0])
  assert.deepEqual(rankVotes(deck, crew, s), [])
  assert.ok(validSession(JSON.parse(JSON.stringify(s)), deck, crew))
  assert.ok(!validSession({ ...s, turn: crew.length }, deck, crew))
  s = castVote(s, 1, crew.length)
  const ranked = rankVotes(deck, crew, s)
  assert.deepEqual(
    ranked.map((r) => [r.activity.id, r.interested, r.points, r.unanimous]),
    [
      [picnic.id, 3, 3, true],
      [coffee.id, 2, 4, false],
      [photos.id, 2, 2, false],
    ],
  )
  assert.equal(castVote(s, 0, crew.length), s)
})

test('non-unanimous results are ordered by support, then enthusiasm', () => {
  const s = ballot(
    newSession(deck, crew, 0, [
      [0, 1, 2],
      [0, 0, 2],
    ]),
    [2, 1, 0],
  )
  const result = rankVotes(deck, crew, s)
  assert.ok(!result.some((r) => r.unanimous))
  assert.deepEqual(
    result.map((r) => r.activity),
    [photos, coffee, picnic],
  )
  const skips = ballot(
    newSession(deck, crew, 0, [
      [0, 0, 0],
      [0, 0, 0],
    ]),
    [0, 0, 0],
  )
  assert.ok(!rankVotes(deck, crew, skips).some((r) => r.interested > 0))
})

test('roulette selects eligible unique segments with no filler', () => {
  const criteria = { budget: 0, minutes: 60, minPeople: 2, exclude: [photos.id] }
  const pool = recommend(criteria).map((r) => r.activity)
  const order = pool.slice()
  const wheel = wheelSlice(pool, 8, () => 0.5)
  assert.deepEqual(pool, order)
  assert.equal(wheel.length, 8)
  assert.equal(new Set(wheel.map((a) => a.id)).size, 8)
  assert.ok(wheel.every((a) => eligible(a, criteria)))
  assert.equal(wheelSlice([]).length, 0)
  assert.deepEqual(wheelSlice([picnic]), [picnic])
})

test('pointer centers on the chosen segment across consecutive spins of every size', () => {
  let angle = 0
  for (let repeat = 0; repeat < 10; repeat++)
    for (let count = 1; count <= 8; count++)
      for (let i = 0; i < count; i++) {
        const target = wheelTarget(angle, i, count)
        assert.ok(target >= angle + 1440 - 1e-7)
        assert.equal(wheelIndex(target, count), i)
        assert.ok(Math.abs(Math.sin(((target + (i * 360) / count) * Math.PI) / 180)) < 1e-7)
        angle = target
      }
  assert.throws(() => wheelTarget(angle, 0, 0), RangeError)
  assert.throws(() => wheelTarget(angle, 2, 2), RangeError)
})

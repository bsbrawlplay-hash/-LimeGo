import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { activities } from './catalog.ts'
import { matches, parseIntent } from './limy.ts'
import { toyId, toyUrl } from './toys.ts'

test('Every activity has an available sticker, independent of its display name', () => {
  const expected: Record<string, string> = {
    'kart-racing-cup': 'go-kart',
    'living-room-fort': 'fort',
    'kite-day': 'kite',
    'jump-rope-jam': 'jump-rope',
    'volunteer-morning': 'volunteer',
    'seaside-yoga': 'yoga',
    'hammock-hour': 'hammock',
    'sunrise-breakfast': 'breakfast',
    'cookie-swap': 'cookies',
    'homemade-escape-room': 'escape-room',
    'home-quiz-league': 'quiz',
    'screen-free-reset': 'chat',
    'powerpoint-party': 'slides',
    'art-swap': 'painting',
    'thrift-store-challenge': 'shopping',
    'coffee-shop-adventure': 'coffee',
    'three-on-three-basketball': 'basketball',
    'table-tennis-around-the-world': 'ping-pong',
    'speed-chess-cafe': 'chess',
    'serve-and-volley': 'tennis',
    'go-fish': 'playing-cards',
    'drive-in-movie': 'movies',
    'statue-museum': 'party',
    'retro-console-night': 'gaming',
    'sunset-hiking': 'hiking',
  }
  for (const a of activities) {
    assert.ok(existsSync(new URL('../../public' + toyUrl(a), import.meta.url)), a.id)
    assert.equal(toyId(a), toyId({ ...a, title: 'Any translated title' }))
  }
  for (const [id, art] of Object.entries(expected)) {
    const a = activities.find((x) => x.id === id)
    assert.ok(a, id)
    assert.equal(toyId(a), art, id)
  }
  const top = matches({})
    .slice(0, 12)
    .map((r) => toyId(r.activity))
  assert.ok(top.every((id, i) => id !== top[i - 1]))
})

test('Activity requests keep explicit constraints and produce eligible cards', () => {
  const group = parseIntent("We're five friends, $10 each, outside tonight.")
  assert.deepEqual(group, { minPeople: 5, budget: 10, location: 'Outdoor', time: 'Evening' })
  const rainy = matches(parseIntent('Free activities for a rainy evening.'))
  assert.ok(
    rainy.length &&
      rainy.every(
        ({ activity: a }) => !a.maxBudget && a.weather.includes('Rain') && a.times.includes('Evening'),
      ),
  )
  const sport = matches(parseIntent('Basketball for four people.'))
  assert.ok(sport.length && sport.every(({ activity: a }) => a.minPeople <= 4 && a.maxPeople >= 4))
  const home = matches(parseIntent('Something funny to do at home for two hours.'))
  assert.ok(home.length && home.every(({ activity: a }) => a.minutes <= 120 && a.home && a.funny))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { canForecast, cities, citiesUrl, forecastUrl, hourly, sunlight } from './daylight.ts'
import { timeInput } from './calendar.ts'

test('daylight estimates straddle solar noon near the equator and handle polar days', () => {
  const noon = Date.parse('2025-03-20T12:00:00Z')
  const equator = sunlight(noon, 'UTC', { latitude: 0, longitude: 0 })
  assert.ok(equator.rise && Math.abs(noon - equator.rise - 6 * 3600000) < 15 * 60000)
  assert.ok(equator.set && Math.abs(equator.set - noon - 6 * 3600000) < 15 * 60000)
  assert.deepEqual(
    sunlight(Date.parse('2024-06-21T12:00Z'), 'Europe/Oslo', { latitude: 69.6, longitude: 18.9 }),
    {},
  )
  assert.deepEqual(sunlight(noon, 'UTC', { latitude: 92, longitude: 0 }), {})
})

test('matches local civil date across the date line and a daylight saving change', () => {
  const zone = 'Pacific/Kiritimati'
  const island = sunlight(Date.parse('2025-03-20T12:00Z'), zone, { latitude: 1.9, longitude: -157.4 })
  assert.ok(island.rise && island.set)
  assert.match(timeInput(island.rise, zone), /^2025-03-21T06/)
  assert.match(timeInput(island.set, zone), /^2025-03-21T18/)
  const eastern = 'America/New_York'
  const morning = sunlight(Date.parse('2024-03-10T12:00Z'), eastern, { latitude: 40.7, longitude: -74 })
  assert.ok(morning.rise)
  assert.match(timeInput(morning.rise, eastern), /^2024-03-10T07/)
})

test('city queries are encoded, coordinates rounded and event details excluded', () => {
  const search = new URL(citiesUrl(' A & B '))
  assert.equal(search.searchParams.get('name'), 'A & B')
  const rows = cities({
    results: [
      { name: 'Example', latitude: 10.12345, longitude: -10.12345, timezone: 'UTC' },
      { name: 'Out of bounds', latitude: 125, longitude: 0, timezone: 'UTC' },
      { name: 'Unsupported', latitude: 1, longitude: 1, timezone: 'Not/AZone' },
    ],
  })
  assert.equal(rows.length, 1)
  const url = new URL(forecastUrl(rows[0]))
  assert.equal(url.searchParams.get('latitude'), '10.12')
  assert.equal(url.searchParams.get('longitude'), '-10.12')
  assert.equal(url.searchParams.get('forecast_days'), '7')
  assert.equal(url.searchParams.get('timezone'), 'GMT')
  assert.doesNotMatch(url.href, /Example|2026|start_date|end_date|user|event|location|name/)
})

test('hourly data is matched by UTC epoch, accepts zero and rejects missing or invalid values', () => {
  const at = Date.parse('2024-11-03T06:00:00Z')
  const start = at + 30 * 60000
  const fixture = {
    hourly_units: { temperature_2m: '°C', wind_speed_10m: 'km/h' },
    hourly: { time: [at / 1000 - 3600, at / 1000], temperature_2m: [3, 0], wind_speed_10m: [4, 0] },
  }
  assert.deepEqual(hourly(fixture, start), { at, temperature: 0, wind: 0 })
  assert.equal(hourly(fixture, start + 3600000), undefined)
  assert.equal(hourly({ ...fixture, hourly_units: {} }, start), undefined)
  assert.equal(
    hourly({ ...fixture, hourly: { ...fixture.hourly, temperature_2m: [3, null] } }, start),
    undefined,
  )
  assert.equal(hourly(null, start), undefined)
  assert.equal(canForecast(at - 1000, at), false)
  assert.equal(canForecast(at + 6 * 86400000, at), true)
  assert.equal(canForecast(at + 7 * 86400000, at), false)
})

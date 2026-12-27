import { timeInput } from './calendar.ts'

export type Point = { latitude: number; longitude: number }
export type Town = Point & { name: string; zone: string }
export type Forecast = { at: number; temperature: number; wind: number }
const day = 86400000
const hour = 3600000
const rad = Math.PI / 180

function point(p: Point) {
  return (
    Number.isFinite(p.latitude) &&
    Math.abs(p.latitude) <= 90 &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.longitude) <= 180
  )
}

// NOAA fractional-year method. Calculate in UTC, then keep crossings on the
// requested civil date. A sunset may fall on a different UTC day from sunrise.
export function sunlight(start: number, zone: string, p: Point) {
  const result: { rise?: number; set?: number } = {}
  if (!point(p) || !Number.isFinite(start)) return result
  const date = timeInput(start, zone).slice(0, 10)
  const midnight = Date.parse(date + 'T00:00Z')
  const lat = p.latitude * rad
  for (const offset of [-1, 0, 1]) {
    const anchor = midnight + offset * day
    const year = new Date(anchor).getUTCFullYear()
    const jan = Date.UTC(year, 0, 1)
    const g = (2 * Math.PI * (anchor - jan)) / (Date.UTC(year + 1, 0, 1) - jan)
    const { cos, sin } = Math
    const equation =
      229.18 *
      (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g))
    const decl =
      0.006918 -
      0.399912 * cos(g) +
      0.070257 * sin(g) -
      0.006758 * cos(2 * g) +
      0.000907 * sin(2 * g) -
      0.002697 * cos(3 * g) +
      0.00148 * sin(3 * g)
    const ratio = (cos(90.833 * rad) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl))
    if (Math.abs(ratio) > 1) continue
    const arc = Math.acos(ratio) / rad
    for (const phase of ['rise', 'set'] as const) {
      const minutes = 720 - 4 * (p.longitude + (phase === 'rise' ? arc : -arc)) - equation
      const crossing = anchor + Math.round(minutes) * 60000
      if (timeInput(crossing, zone).startsWith(date)) result[phase] = crossing
    }
  }
  return result
}

export function canForecast(start: number, now = Date.now()) {
  return start >= now && start < (Math.floor(now / day) + 7) * day
}

export function citiesUrl(text: string) {
  return (
    'https://geocoding-api.open-meteo.com/v1/search?' +
    new URLSearchParams({
      name: text.trim(),
      count: '5',
      language: 'en',
      format: 'json',
    })
  )
}

export function cities(data: unknown): Town[] {
  if (!data || typeof data !== 'object' || !('results' in data) || !Array.isArray(data.results)) return []
  return data.results.slice(0, 5).flatMap((r) => {
    if (!r || !point(r) || typeof r.name !== 'string' || typeof r.timezone !== 'string') return []
    try {
      new Intl.DateTimeFormat('en', { timeZone: r.timezone })
    } catch {
      return []
    }
    const name = [r.name, r.admin1, r.country].filter((v) => typeof v === 'string' && v.length).join(', ')
    return [{ name, zone: r.timezone, latitude: r.latitude, longitude: r.longitude }]
  })
}

// Only send the selected city's approximate coordinates. Match the event
// against a fixed week of data in memory, leaving dates and identifiers private.
export function forecastUrl(p: Point) {
  if (!point(p)) throw new Error('Invalid city')
  return (
    'https://api.open-meteo.com/v1/forecast?' +
    new URLSearchParams({
      latitude: p.latitude.toFixed(2),
      longitude: p.longitude.toFixed(2),
      timeformat: 'unixtime',
      timezone: 'GMT',
      forecast_days: '7',
      hourly: 'temperature_2m,wind_speed_10m',
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
    })
  )
}

export function hourly(data: unknown, start: number): Forecast | undefined {
  const raw = data as { hourly?: Record<string, unknown>; hourly_units?: Record<string, string> }
  const h = raw?.hourly
  if (!h || !Array.isArray(h.time) || !Array.isArray(h.temperature_2m) || !Array.isArray(h.wind_speed_10m))
    return
  if (raw.hourly_units?.temperature_2m !== '°C' || raw.hourly_units?.wind_speed_10m !== 'km/h') return
  const at = Math.floor(start / hour) * hour
  const i = h.time.indexOf(at / 1000)
  const temperature = h.temperature_2m[i],
    wind = h.wind_speed_10m[i]
  if (i < 0 || !Number.isFinite(temperature) || !Number.isFinite(wind) || wind < 0) return
  return { at, temperature, wind }
}

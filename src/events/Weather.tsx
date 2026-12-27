import { useEffect, useRef, useState } from 'react'
import { CloudSunIcon, SunHorizonIcon, WindIcon } from '@phosphor-icons/react'
import {
  canForecast,
  cities,
  citiesUrl,
  forecastUrl,
  hourly,
  sunlight,
  type Forecast,
  type Town,
} from './daylight'
import './weather.css'

const enabled = import.meta.env.VITE_OPEN_METEO_ENABLED === 'true'
const unavailable = 'The forecast is unavailable. Try again later.'
type Props = { start: number; zone: string }

export function Weather({ start, zone }: Props) {
  return <Sky key={start + zone} start={start} zone={zone} />
}

function Sky({ start, zone }: Props) {
  const [query, edit] = useState('')
  const [towns, list] = useState<Town[]>([])
  const [place, select] = useState<Town>()
  const [result, show] = useState<Forecast>()
  const [note, report] = useState('')
  const [busy, setBusy] = useState(false)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])

  const online = enabled && canForecast(start)
  const sun = place && sunlight(start, place.zone, place)
  const formatter = new Intl.DateTimeFormat(undefined, {
    timeZone: place?.zone ?? zone,
    hour: 'numeric',
    minute: '2-digit',
  })
  const time = (t?: number) => (t == null ? 'Unavailable' : formatter.format(t))
  const date = new Intl.DateTimeFormat(undefined, {
    timeZone: place?.zone ?? zone,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(start)

  function reset() {
    controller.current?.abort()
    controller.current = null
    list([])
    select(undefined)
    show(undefined)
    report('')
    setBusy(false)
  }

  async function lookup(town?: Town) {
    if (!online || busy || query.trim().length < 2) return
    reset()
    select(town)
    const active = new AbortController()
    controller.current = active
    const timer = window.setTimeout(() => active.abort(), 9000)
    setBusy(true)
    try {
      const response = await fetch(town ? forecastUrl(town) : citiesUrl(query), {
        signal: active.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        redirect: 'error',
      })
      if (!response.ok) throw new Error()
      const data: unknown = await response.json()
      if (active !== controller.current) return
      if (town) {
        const entry = hourly(data, start)
        if (entry) show(entry)
        else report(unavailable)
      } else {
        const matches = cities(data)
        list(matches)
        if (!matches.length) report('No cities found. Try a nearby town.')
      }
    } catch {
      if (active === controller.current)
        report(town ? unavailable : 'City search is unavailable. Try again later.')
    } finally {
      window.clearTimeout(timer)
      if (active === controller.current) setBusy(false)
    }
  }

  return (
    <section className="ev-panel ev-weather" aria-label="Weather and daylight">
      <h3>
        <CloudSunIcon weight="duotone" aria-hidden /> Weather & daylight
      </h3>
      {online ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void lookup()
          }}
        >
          <small>
            Search sends the city you enter to Open-Meteo. Choose a result to share its approximate
            coordinates for a forecast. Skip street addresses.
          </small>
          <label>
            City
            <input
              autoComplete="off"
              type="search"
              value={query}
              placeholder="Town or city"
              maxLength={80}
              onChange={(e) => {
                reset()
                edit(e.target.value)
              }}
            />
          </label>
          <button className="ev-btn" disabled={busy || query.trim().length < 2}>
            Search cities
          </button>
          {towns.map((t, i) => (
            <button key={i} type="button" className="ev-choice" onClick={() => void lookup(t)}>
              {t.name}
            </button>
          ))}
        </form>
      ) : (
        <small>
          {!enabled
            ? 'Online forecasts are off.'
            : 'Forecasts are available for upcoming events in the next seven calendar days (UTC).'}
        </small>
      )}
      <details>
        <summary>
          <SunHorizonIcon weight="bold" aria-hidden /> Estimate daylight offline
        </summary>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const fields = new FormData(e.currentTarget)
            reset()
            select({
              name: 'Manual estimate',
              zone,
              latitude: Number(fields.get('lat')),
              longitude: Number(fields.get('lon')),
            })
          }}
        >
          <small>
            Use a nearby town’s approximate coordinates. They stay on this device. Times use {zone}.
          </small>
          <div className="ev-coordinate">
            <label>
              Latitude
              <input
                type="number"
                required
                step="any"
                name="lat"
                min={-90}
                max={90}
                placeholder="−90 to 90"
              />
            </label>
            <label>
              Longitude
              <input
                type="number"
                required
                step="any"
                name="lon"
                min={-180}
                max={180}
                placeholder="−180 to 180"
              />
            </label>
          </div>
          <button className="ev-btn ev-quiet">Calculate sun times</button>
        </form>
      </details>
      <div role="status" className="ev-weather-readout">
        {busy && <small>{place ? 'Checking the forecast…' : 'Looking for cities…'}</small>}
        {note && <small>{note}</small>}
        {place && sun && (
          <div>
            <strong>{place.name}</strong>
            <small>
              {date} · {place.zone}
            </small>
            {result && (
              <div>
                <b>Forecast at {time(result.at)}</b>
                <br />
                {result.temperature} °C · <WindIcon weight="bold" aria-hidden /> Wind {result.wind} km/h
              </div>
            )}
            <div>
              Sunrise <b>{time(sun.rise)}</b>
              <br />
              Sunset <b>{time(sun.set)}</b>
            </div>
            <small>Sun times are approximate. Near the poles, one or both may be unavailable.</small>
          </div>
        )}
      </div>
      {online && (
        <small>
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Weather by Open-Meteo
          </a>{' '}
          ·{' '}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            Places by GeoNames
          </a>{' '}
          ·{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer" target="_blank">
            CC BY 4.0
          </a>
        </small>
      )}
    </section>
  )
}

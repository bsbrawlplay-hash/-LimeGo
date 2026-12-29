import { routePath } from '../paths'
import { useRef, useState } from 'react'
import {
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BasketballIcon,
  CaretDownIcon,
  ClockIcon,
  CompassIcon,
  CurrencyDollarIcon,
  DotsThreeIcon,
  FunnelIcon,
  GameControllerIcon,
  HeartIcon,
  HouseIcon,
  MagnifyingGlassIcon,
  PizzaIcon,
  SparkleIcon,
  TreeIcon,
  UsersIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Route } from '../app/ui'
import { Control, BudgetPicker } from '../components/Controls'
import { activities, categories, moods, times, weather, type Activity } from './catalog'
import { Postcard } from './Art'
import { estimate, duration, eligible, type DiscoveryProps, type Criteria } from './engine'
import { alternatives, chips, collections, criteriaFor, matches, parseIntent } from './limy'
import { Actions, Details, Facts, Sheet, Select } from './Shared'
import './explore.css'

const tabs = [
  ['For you', SparkleIcon, {}],
  ['Sports', BasketballIcon, { category: 'Sports' }],
  ['Food', PizzaIcon, { category: 'Food & drinks' }],
  ['Gaming', GameControllerIcon, { category: 'Gaming' }],
  ['Outdoor', TreeIcon, { location: 'Outdoor' }],
  ['Indoor', HouseIcon, { location: 'Indoor' }],
  ['Adventures', CompassIcon, { category: 'Outdoor adventures' }],
] as const
const prompts = [
  'Something free',
  'Surprise me',
  'Under $10',
  'Tonight',
  'Something crazy',
  'Indoor activities',
  'Outdoors with friends',
]
const panels = ['People', 'Budget', 'Time', 'All filters']
const number = (v: string) => (v === '' ? undefined : Number(v))

function FilterPanel({
  title,
  filters,
  props,
  collection,
  apply,
  close,
}: {
  title: string
  filters: Criteria
  props: DiscoveryProps
  collection: number
  apply: (f: Criteria) => void
  close: () => void
}) {
  const [f, edit] = useState(filters)
  const all = title === panels[3]
  const count = activities.filter((a) => eligible(a, criteriaFor(f, props, collection))).length
  const update = (patch: Criteria) => edit({ ...f, ...patch })
  const choices = (
    key: 'mood' | 'category' | 'time' | 'weather' | 'location' | 'energy',
    label: string,
    items: readonly string[],
  ) => (
    <Select
      label={label}
      choices={[['', 'Any'], ...items]}
      value={f[key] ?? ''}
      set={(v) => update({ [key]: v || undefined })}
    />
  )
  const people = props.participants?.length
  return (
    <Sheet label={title} onClose={close}>
      <form
        className="lx-panel"
        onSubmit={(e) => {
          e.preventDefault()
          apply(f)
          close()
        }}
      >
        <div className="lx-fields">
          {(all || title === 'People') && (
            <label>
              Group size
              <Control
                aria-label="Group size"
                type="number"
                min={2}
                value={people || f.minPeople || ''}
                readOnly={!!people}
                placeholder="Any"
                onChange={(e) => update({ minPeople: number(e.target.value) })}
              />
            </label>
          )}
          {(all || title === 'Time') && (
            <label>
              Duration (minutes)
              <Control
                aria-label="Duration in minutes"
                type="number"
                min={1}
                value={f.minutes ?? ''}
                placeholder={props.minutes ? String(props.minutes) : 'Any'}
                onChange={(e) => update({ minutes: number(e.target.value) })}
              />
            </label>
          )}
          {all && (
            <>
              {choices('mood', 'Mood', moods)}
              {choices('energy', 'Energy', ['Low', 'Medium', 'High'])}
              {choices('location', 'Location', ['Indoor', 'Outdoor'])}
              {choices('category', 'Category', categories)}
              {choices('weather', 'Weather', weather)}
              {!props.timeOfDay && choices('time', 'Time of day', times)}
              <label>
                Keywords
                <input
                  type="search"
                  value={f.search ?? ''}
                  onChange={(e) => update({ search: e.target.value })}
                  placeholder="Any"
                />
              </label>
            </>
          )}
          {(all || title === 'Budget') && (
            <label>
              Minimum (USD)
              <Control
                aria-label="Minimum price"
                type="number"
                min={0}
                step="any"
                value={f.floor ?? ''}
                placeholder="Any"
                onChange={(e) => update({ floor: number(e.target.value) })}
              />
            </label>
          )}
        </div>
        {(all || title === 'Budget') && (
          <BudgetPicker
            label="Max per person"
            value={String(f.budget ?? '')}
            onChange={(v) => update({ budget: number(v) })}
          />
        )}
        {all && (
          <div className="lx-chips">
            {(['home', 'funny'] as const).map((k) => (
              <button key={k} type="button" aria-pressed={!!f[k]} onClick={() => update({ [k]: !f[k] })}>
                {k === 'home' ? 'At home' : 'Funny'}
              </button>
            ))}
          </div>
        )}
        <button className="ds-btn ds-primary" type="submit">
          Show {count} {count === 1 ? 'idea' : 'ideas'}
        </button>
        <button
          type="button"
          className="ds-restart"
          onClick={() =>
            edit(
              all
                ? {}
                : title === 'People'
                  ? { ...f, minPeople: undefined }
                  : title === 'Budget'
                    ? { ...f, floor: undefined, budget: undefined }
                    : { ...f, minutes: undefined },
            )
          }
        >
          Clear {title.toLowerCase()}
        </button>
      </form>
    </Sheet>
  )
}

export function Discover(props: DiscoveryProps) {
  const ask = routePath() === '/app/ask-limy'
  const [search, type] = useState('')
  const [filters, setFilters] = useState<Criteria>(() => ({ budget: props.budget }))
  const [panel, setPanel] = useState('')
  const [collection, choose] = useState(0)
  const [count, show] = useState(12)
  const [turn, spin] = useState(0)
  const [thinking, wait] = useState(false)
  const [hidden, hide] = useState<string[]>([])
  const [detail, open] = useState<Activity | undefined>(() =>
    activities.find((a) => a.id === new URLSearchParams(location.search).get('activity')),
  )
  const request = useRef(0)
  const current = { ...props, rejected: [...(props.rejected ?? []), ...hidden] }
  const c = criteriaFor(filters, current, collection)
  const results = matches(c, turn)
  const active = chips(filters)
  const suggestions = results.length ? [] : alternatives(filters, current, collection)
  function change(f: Criteria, section = collection) {
    request.current++
    wait(false)
    setFilters(f)
    choose(section)
    show(12)
  }
  function reset() {
    change({}, 0)
    type('')
    hide([])
    spin(0)
  }
  function close() {
    const url = new URL(location.href)
    if (url.searchParams.has('activity')) {
      url.searchParams.delete('activity')
      history.replaceState(history.state, '', url)
    }
    open(undefined)
  }
  async function interpret(value: string) {
    type(value)
    const parsed = parseIntent(value)
    const direct = { budget: props.budget, ...parsed }
    change(direct, 0)
    if (value === 'Surprise me') {
      spin(turn + 1)
      return
    }
    if (!props.readIntent || !value.trim()) return
    const token = request.current
    wait(true)
    try {
      const output = await props.readIntent(value)
      if (token === request.current && output.trim()) {
        const richer = parseIntent(output)
        if (richer.search === output.trim() && !activities.some((a) => eligible(a, richer)))
          delete richer.search
        change({ budget: props.budget, ...richer, ...parsed }, 0)
      }
    } catch {
      /* Direct filters remain available offline. */
    } finally {
      if (token === request.current) wait(false)
    }
  }
  const link =
    (ask ? '/app/discover' : '/app/ask-limy') +
    (new URLSearchParams(location.search).has('window') ? '?window=1' : '')
  return (
    <section
      id="discover"
      aria-labelledby="ds-discover-heading"
      className={'ds-discover lx' + (ask ? ' lx-ask' : '')}
    >
      {ask ? (
        <div className="lx-intro">
          <img src="/art/limy.webp" alt="" />
          <div>
            <Route className="lx-back" to={link}>
              ← Discover
            </Route>
            <h2 id="ds-discover-heading">Ask Limy</h2>
            <p>Hey{props.userName ? ' ' + props.userName : ''}! What are you in the mood for?</p>
          </div>
        </div>
      ) : (
        <h2 id="ds-discover-heading">Discover something fun.</h2>
      )}
      <form
        className="lx-search"
        onSubmit={(e) => {
          e.preventDefault()
          if (ask) void interpret(search)
        }}
      >
        <MagnifyingGlassIcon weight="bold" size={23} />
        <input
          type="search"
          value={ask ? search : (filters.search ?? '')}
          aria-label={ask ? 'Ask Limy' : 'Search for an activity'}
          placeholder={ask ? "Tell me what you're looking for..." : 'What do you feel like doing?'}
          onChange={(e) => {
            if (ask) {
              type(e.target.value)
              request.current++
              wait(false)
            } else change({ ...filters, search: e.target.value })
          }}
        />
        {ask ? (
          <button type="submit" aria-label="Find ideas" disabled={thinking}>
            <ArrowRightIcon weight="bold" size={22} />
          </button>
        ) : (
          <Route className="lx-limy" to={link}>
            <img src="/art/limy.webp" alt="" />
            Ask Limy
          </Route>
        )}
      </form>
      {ask ? (
        <>
          <div className="lx-prompts lx-chips">
            {prompts.map((prompt) => (
              <button key={prompt} type="button" onClick={() => void interpret(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
          {thinking && <p role="status">Checking with your local model…</p>}
          {props.localModelControl}
        </>
      ) : (
        <div className="lx-tabs">
          {tabs.map(([label, Icon, patch]) => {
            const selected =
              label === 'For you'
                ? !filters.category && !filters.location
                : 'category' in patch
                  ? filters.category === patch.category
                  : 'location' in patch && filters.location === patch.location
            return (
              <button
                type="button"
                key={label}
                aria-pressed={selected}
                onClick={() => change({ ...filters, category: undefined, location: undefined, ...patch })}
              >
                <Icon weight={selected ? 'fill' : 'bold'} />
                {label}
              </button>
            )
          })}
          <button type="button" onClick={() => setPanel('All filters')}>
            <DotsThreeIcon weight="bold" />
            More
          </button>
        </div>
      )}
      <div className="lx-quick">
        {[UsersIcon, CurrencyDollarIcon, ClockIcon, FunnelIcon].map((I, i) => (
          <button key={i} type="button" onClick={() => setPanel(panels[i])}>
            <I weight="bold" />
            {panels[i]}
            {i < 3 && <CaretDownIcon size={12} weight="bold" />}
          </button>
        ))}
        <button
          type="button"
          aria-label="Saved ideas"
          aria-pressed={collection === 10}
          onClick={() => change(filters, collection === 10 ? 0 : 10)}
        >
          <HeartIcon weight={collection === 10 ? 'fill' : 'bold'} /> <span>Saved</span>
        </button>
      </div>
      {(!!active.length || !!collection || !!hidden.length) && (
        <div className="lx-chips">
          {active.map(([label, patch], i) => (
            <button key={i} type="button" onClick={() => change({ ...filters, ...patch })}>
              {label}
              <XIcon weight="bold" />
            </button>
          ))}
          {collection !== 0 && (
            <button type="button" onClick={() => change(filters, 0)}>
              {collections[collection]} <XIcon weight="bold" />
            </button>
          )}
          <button type="button" className="lx-reset" onClick={reset}>
            Reset filters
          </button>
        </div>
      )}
      <div className="lx-heading">
        <label>
          {collections[collection]} <CaretDownIcon size={18} weight="bold" />
          <select
            aria-label="Activity collection"
            value={collection}
            onChange={(e) => change(filters, +e.target.value)}
          >
            {collections.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <small aria-live="polite">
          {results.length} {results.length === 1 ? 'idea' : 'ideas'}
        </small>
        <button
          type="button"
          onClick={() => {
            spin(turn + 1)
            show(12)
          }}
          aria-label="Refresh suggestions"
        >
          <ArrowsClockwiseIcon weight="bold" />
          <span>Refresh</span>
        </button>
      </div>
      <div className="lx-cards">
        {results.slice(0, count).map(({ activity: a, reason }) => {
          const saved = !!props.saved?.includes(a.id)
          return (
            <article className="lx-card" key={a.id}>
              <button
                type="button"
                className="lx-open"
                aria-label={'See details for ' + a.title}
                onClick={() => open(a)}
              >
                <Postcard activity={a} />
                <strong>{a.title}</strong>
                <span className="lx-meta">
                  <ClockIcon />
                  {duration(a.minutes)}
                  <UsersIcon />
                  {a.minPeople}
                  {a.maxPeople !== a.minPeople ? '–' + a.maxPeople : ''}
                  <i />
                  {a.location === 'Either' ? 'In or out' : a.location}
                </span>
              </button>
              <button
                type="button"
                className="lx-heart"
                aria-label={(saved ? 'Unsave ' : 'Save ') + a.title}
                aria-pressed={saved}
                onClick={() => props.onSave(a)}
              >
                <HeartIcon weight={saved ? 'fill' : 'bold'} />
              </button>
              {ask && <small className="lx-match">{reason.split(' · ').slice(0, 2).join(' · ')}</small>}
              <footer>
                <b>
                  {estimate(a)}
                  {!!a.maxBudget && <small> / person</small>}
                </b>
                {props.canPlan !== false && (
                  <button type="button" aria-label={'Plan ' + a.title} onClick={() => props.onPlan(a)}>
                    Plan <ArrowRightIcon weight="bold" />
                  </button>
                )}
              </footer>
            </article>
          )
        })}
      </div>
      {!results.length && (
        <div className="ds-empty">
          <h3>
            {collection === 10 && !props.saved?.length
              ? 'Your saved list is empty.'
              : 'Hmm, that’s a tricky combination!'}
          </h3>
          <p>
            {collection === 10 && !props.saved?.length
              ? 'Tap the heart on an idea to save it here.'
              : suggestions.length
                ? 'These changes each unlock more ideas.'
                : 'No idea fits all these preferences at once. Clear a few filters to try again.'}
          </p>
          <div className="lx-chips">
            {suggestions.map((s) => (
              <button type="button" key={s.label} onClick={() => change(s.next, s.section)}>
                {s.label} · {s.count} {s.count === 1 ? 'idea' : 'ideas'}
              </button>
            ))}
            <button type="button" onClick={reset}>
              Start over
            </button>
          </div>
        </div>
      )}
      {results.length > count && (
        <button className="ds-btn ds-primary ds-load" type="button" onClick={() => show(count + 12)}>
          More ideas <CaretDownIcon weight="bold" />
        </button>
      )}
      {panel && (
        <FilterPanel
          title={panel}
          filters={filters}
          props={current}
          collection={collection}
          apply={(f) => change(f)}
          close={() => setPanel('')}
        />
      )}
      {detail && (
        <Sheet label={detail.title} onClose={close}>
          <div className="ds-card-image">
            <Postcard activity={detail} />
            <span>{detail.maxBudget ? 'Est. ' + estimate(detail) + ' each' : 'Free'}</span>
          </div>
          <p>{detail.description}</p>
          <Facts a={detail} />
          <p className="ds-explain">
            {detail.energy} energy · {detail.moods.join(' or ')} · {detail.times.join(', ')}
          </p>
          <p className="ds-explain">{results.find((r) => r.activity.id === detail.id)?.reason}</p>
          <Details a={detail} />
          <Actions a={detail} props={props} onPlan={close} />
          <button
            type="button"
            className="ds-restart"
            onClick={() => {
              if (props.onReject) props.onReject(detail)
              else hide([...hidden, detail.id])
              close()
            }}
          >
            {props.onReject ? 'Hide this idea' : 'Hide this idea for now'}
          </button>
        </Sheet>
      )}
    </section>
  )
}

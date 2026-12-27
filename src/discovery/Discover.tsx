import { useState } from 'react'
import {
  BookmarkSimpleIcon,
  CaretDownIcon,
  CheckIcon,
  FunnelIcon,
  LeafIcon,
  MagnifyingGlassIcon,
} from '@phosphor-icons/react'
import { activities, type Activity } from './catalog'
import { Postcard } from './Art'
import { recommend, estimate, type DiscoveryProps } from './engine'
import { Actions, criteria, defaults, Details, Facts, Filters, ReadMore, Sheet } from './Shared'

export function Discover(props: DiscoveryProps) {
  const [search, type] = useState('')
  const [filters, set] = useState(() => defaults({ ...props, participants: undefined }, true))
  const [saved, toggle] = useState(false)
  const [details, open] = useState<Activity | undefined>(() =>
    activities.find((a) => a.id === new URLSearchParams(location.search).get('activity')),
  )
  const [count, show] = useState(12)
  const [rejected, hide] = useState<string[]>([])
  const chosen = criteria(filters, props)
  const results = recommend({
    ...chosen,
    search,
    custom: saved ? (props.saved ?? []) : undefined,
    exclude: [...(chosen.exclude ?? []), ...rejected],
  })
  function close() {
    const url = new URL(location.href)
    if (url.searchParams.has('activity')) {
      url.searchParams.delete('activity')
      history.replaceState(history.state, '', url)
    }
    open(undefined)
  }
  function reset() {
    set(defaults({ ...props, participants: undefined }, true))
    type('')
    toggle(false)
    hide([])
    show(12)
  }
  return (
    <section id="discover" aria-labelledby="ds-discover-heading" className="ds-discover">
      <div className="ds-browse-head">
        <div>
          <div className="kicker">
            <LeafIcon weight="fill" size={22} />
            Activity guide
          </div>
          <h2 id="ds-discover-heading">Find your next adventure.</h2>
        </div>
        <button type="button" className="ds-btn" aria-pressed={saved} onClick={() => toggle(!saved)}>
          <BookmarkSimpleIcon weight={saved ? 'fill' : 'bold'} />
          Saved ({props.saved?.length ?? 0})
        </button>
      </div>
      <div className="ds-browse-controls">
        <label className="ds-search-wrap">
          <MagnifyingGlassIcon weight="bold" />
          <input
            type="search"
            className="ds-search"
            placeholder="Search all activities"
            aria-label="Search for an activity"
            value={search}
            onChange={(e) => type(e.target.value)}
          />
        </label>
        <details className="ds-options" open>
          <summary>
            <FunnelIcon weight="bold" />
            Filters <CaretDownIcon weight="bold" />
          </summary>
          <Filters
            state={filters}
            set={set}
            extended
            count={props.participants?.length}
            lockedTime={!!props.timeOfDay}
          />
        </details>
      </div>
      <div className="ds-filter-summary">
        <span aria-live="polite">
          {results.length} {results.length === 1 ? 'idea' : 'ideas'} · USD estimates per person
        </span>
        <button type="button" onClick={reset}>
          Reset filters
        </button>
        {rejected.length > 0 && (
          <button type="button" onClick={() => hide([])}>
            Show {rejected.length} hidden
          </button>
        )}
      </div>
      {props.windowLabel && <p className="ds-explain">Shared time · {props.windowLabel}</p>}
      <div className="ds-browse-grid">
        {results.slice(0, count).map(({ activity: a, reason }) => (
          <article className="ds-mini" key={a.id}>
            <div className="ds-card-image">
              <Postcard activity={a} />
              <span>Est. {estimate(a)}</span>
            </div>
            <div className="ds-mini-body">
              <div className="ds-label">{a.category}</div>
              <h3>{a.title}</h3>
              <p>{a.description}</p>
              <Facts a={a} />
              <span className="ds-why">
                <CheckIcon weight="bold" />
                {reason}
              </span>
              <div className="ds-mini-actions">
                <ReadMore onClick={() => open(a)} />
                <button
                  type="button"
                  className="ds-tool"
                  aria-label={'Save ' + a.title}
                  aria-pressed={Boolean(props.saved?.includes(a.id))}
                  onClick={() => props.onSave(a)}
                >
                  <BookmarkSimpleIcon weight={props.saved?.includes(a.id) ? 'fill' : 'bold'} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!results.length && (
        <div className="ds-empty">
          <h3>{saved && !props.saved?.length ? 'Your saved list is empty.' : 'No ideas fit yet.'}</h3>
          <p>
            {saved && !props.saved?.length
              ? 'Bookmark an activity to find it here.'
              : 'Try changing your group size, time or budget.'}
          </p>
        </div>
      )}
      {results.length > count && (
        <button className="ds-btn ds-primary ds-load" type="button" onClick={() => show(count + 12)}>
          More ideas <CaretDownIcon weight="bold" />
        </button>
      )}
      {details && (
        <Sheet label={details.title} onClose={close}>
          <div className="ds-card-image">
            <Postcard activity={details} />
            <span>Est. {estimate(details)} each</span>
          </div>
          <p>{details.description}</p>
          <Facts a={details} />
          <p className="ds-explain">
            {details.energy} energy · {details.moods.join(' or ')} · {details.times.join(', ')}
          </p>
          <Details a={details} />
          <Actions a={details} props={props} onPlan={close} />
          <button
            type="button"
            className="ds-restart"
            onClick={() => {
              props.onReject ? props.onReject(details) : hide([...rejected, details.id])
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

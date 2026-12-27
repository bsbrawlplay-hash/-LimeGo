import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowUpRightIcon,
  BookmarkSimpleIcon,
  CalendarBlankIcon,
  CheckIcon,
  ClockIcon,
  HouseIcon,
  ListPlusIcon,
  ShareNetworkIcon,
  UsersIcon,
  XIcon,
} from '@phosphor-icons/react'
import { moods, categories, times, weather, type Activity } from './catalog'
import { duration, estimate, type Criteria, type DiscoveryProps } from './engine'

export function reduceMotion() {
  return (
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    Boolean(document.querySelector('.fw-platform.no-motion'))
  )
}

export function Sheet({
  label,
  onClose,
  children,
}: {
  label: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    const overflow = document.documentElement.style.overflow
    d.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      d.close()
      document.documentElement.style.overflow = overflow
    }
  }, [])
  return createPortal(
    <dialog
      aria-label={label}
      className="ds-sheet"
      data-reduced={reduceMotion() || undefined}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="ds-sheet-inner">
        <div className="ds-sheet-head">
          <h2>{label}</h2>
          <button type="button" className="ds-tool" aria-label="Close" onClick={onClose}>
            <XIcon weight="bold" />
          </button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}

export function Details({ a }: { a: Activity }) {
  return (
    <div className="ds-details">
      <ol>
        {a.instructions.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p>
        <strong>Bring along</strong> {a.materials.join(', ')}.
      </p>
      <p>
        <strong>Access</strong> {a.accessibility}
      </p>
      <p>
        <strong>Good to know</strong> {a.safety}
      </p>
    </div>
  )
}
export function Facts({ a }: { a: Activity }) {
  return (
    <div className="ds-facts">
      <span>
        <ClockIcon weight="bold" />
        {duration(a.minutes)}
      </span>
      <span>
        <UsersIcon weight="bold" />
        {a.minPeople}–{a.maxPeople} people
      </span>
      <span>
        <HouseIcon weight="bold" />
        {a.location === 'Either' ? 'In or out' : a.location}
      </span>
    </div>
  )
}
export function Actions({
  a,
  props,
  planText = 'Plan this',
  onPlan,
}: {
  a: Activity
  props: DiscoveryProps
  planText?: string
  onPlan?: () => void
}) {
  const [share, setShare] = useState<'copied' | 'manual' | null>(null)
  const saved = props.saved?.includes(a.id)
  const bucket = props.bucket?.includes(a.id)
  const link = location.origin + '/app/discover?activity=' + encodeURIComponent(a.id)
  async function send() {
    const text = a.description + ' ' + duration(a.minutes) + ' · Est. ' + estimate(a) + ' per person'
    if (navigator.share)
      try {
        await navigator.share({ url: link, title: a.title, text })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    try {
      await navigator.clipboard.writeText(link)
      setShare('copied')
    } catch {
      setShare('manual')
    }
  }
  return (
    <>
      <div className="ds-actions">
        {props.canPlan === false ? (
          <small>The host can lock in this plan.</small>
        ) : (
          <button
            className="ds-btn ds-primary"
            type="button"
            onClick={() => {
              onPlan?.()
              props.onPlan(a)
            }}
          >
            <CalendarBlankIcon weight="bold" />
            {planText}
          </button>
        )}
        <button
          className="ds-btn"
          type="button"
          aria-pressed={Boolean(saved)}
          disabled={saved && !props.app}
          title={saved ? 'Remove from saved' : undefined}
          onClick={() => props.onSave(a)}
        >
          {saved ? <CheckIcon weight="bold" /> : <BookmarkSimpleIcon />}
          {saved ? 'Saved' : 'Save'}
        </button>
        <button className="ds-btn" type="button" disabled={bucket} onClick={() => props.onBucket(a)}>
          {bucket ? <CheckIcon weight="bold" /> : <ListPlusIcon />}
          {bucket ? 'On bucket list' : 'Add to bucket list'}
        </button>
        <button className="ds-btn" type="button" onClick={send}>
          <ShareNetworkIcon />
          {share === 'copied' ? 'Link copied' : 'Share'}
        </button>
      </div>
      {share === 'manual' && (
        <label className="ds-link">
          Copy this activity link
          <input readOnly autoFocus onFocus={(e) => e.currentTarget.select()} value={link} />
        </label>
      )}
    </>
  )
}
export type Settings = {
  group: string
  count: string
  budget: string
  exact: string
  minutes: string
  location: string
  mood: string
  energy: string
  time: string
  weather: string
  category: string
}
export function defaults(p: DiscoveryProps, all = false): Settings {
  const count = p.participants?.length || 0
  return {
    group: count > 1 ? 'exact' : all ? 'any' : '3–5',
    count: String(Math.max(2, count)),
    budget: p.budget != null ? 'custom' : '',
    exact: String(p.budget ?? 20),
    minutes: '',
    location: '',
    mood: '',
    energy: '',
    time: p.timeOfDay ?? '',
    weather: '',
    category: '',
  }
}
export function criteria(s: Settings, p: DiscoveryProps): Criteria {
  const fixed = p.participants?.length
  const minPeople = fixed
    ? fixed
    : s.group === 'any'
      ? undefined
      : s.group === 'exact'
        ? Number(s.count) || 0
        : s.group === '2'
          ? 2
          : s.group === '3–5'
            ? 3
            : s.group === '6–10'
              ? 6
              : 10
  const maxPeople = fixed
    ? fixed
    : s.group === '3–5'
      ? 5
      : s.group === '6–10'
        ? 10
        : s.group === '10+'
          ? Number(s.count)
          : minPeople
  const minutes = s.minutes ? Math.min(p.minutes ?? Infinity, +s.minutes) : p.minutes
  return {
    ...s,
    budget:
      s.budget === 'custom'
        ? s.exact === ''
          ? -1
          : Number(s.exact)
        : s.budget
          ? Number(s.budget)
          : undefined,
    minutes,
    minPeople,
    maxPeople,
    preferred: p.categories,
    memberPreferences: p.memberPreferences,
    previous: p.previous,
    exclude: p.rejected,
  }
}
export function Select({
  label,
  value,
  choices,
  set,
}: {
  label: string
  value: string
  choices: readonly (string | [string, string])[]
  set: (v: string) => void
}) {
  return (
    <label className="ds-select">
      <span>{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)}>
        {choices.map((item) =>
          Array.isArray(item) ? (
            <option key={item[0]} value={item[0]}>
              {item[1]}
            </option>
          ) : (
            <option key={item}>{item}</option>
          ),
        )}
      </select>
    </label>
  )
}
export function Filters({
  state: s,
  set,
  extended = false,
  count,
  lockedTime = false,
}: {
  state: Settings
  set: (s: Settings) => void
  extended?: boolean
  count?: number
  lockedTime?: boolean
}) {
  function bind(key: keyof Settings) {
    return {
      value: s[key],
      set: (v: string) =>
        set({ ...s, [key]: v, ...(key === 'group' && v === '10+' ? { count: '10' } : {}) }),
    }
  }
  return (
    <div className={'ds-filters' + (extended ? ' ds-all' : '')}>
      <Select
        label="Budget each"
        choices={[
          ['', 'Any budget'],
          ['0', 'Free'],
          ['9.99', 'Under $10'],
          ['24.99', 'Under $25'],
          ['49.99', 'Under $50'],
          ['custom', 'Custom'],
        ]}
        {...bind('budget')}
      />
      {s.budget === 'custom' && (
        <label className="ds-input">
          <span>Max USD</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={s.exact}
            onChange={(e) => bind('exact').set(e.target.value)}
          />
        </label>
      )}
      <Select label="Mood" choices={[['', 'Any mood'], ...moods]} {...bind('mood')} />
      <Select label="Location" choices={[['', 'Anywhere'], 'Indoor', 'Outdoor']} {...bind('location')} />
      <Select
        label="Time limit"
        choices={[
          ['', 'Any length'],
          ['30', '30 minutes'],
          ['60', '1 hour'],
          ['120', '2 hours'],
          ['180', '3 hours'],
          ['720', 'Full day'],
        ]}
        {...bind('minutes')}
      />
      {!count && (
        <Select
          label="People"
          choices={[
            ...(extended ? [['any', 'Any size'] as [string, string]] : []),
            '2',
            '3–5',
            '6–10',
            '10+',
            ['exact', 'Exact size'],
          ]}
          {...bind('group')}
        />
      )}
      {(count || s.group === 'exact' || s.group === '10+') && (
        <label className="ds-input">
          <span>Group size</span>
          <input
            type="number"
            readOnly={!!count}
            min={s.group === '10+' ? 10 : 2}
            step="1"
            value={count || s.count}
            onChange={(e) => bind('count').set(e.target.value)}
          />
        </label>
      )}
      <Select label="Energy" choices={[['', 'Any energy'], 'Low', 'Medium', 'High']} {...bind('energy')} />
      {extended && (
        <>
          <Select
            label="Category"
            choices={[['', 'All categories'], ...categories]}
            {...bind('category')}
          />
          {!lockedTime && (
            <Select label="Time of day" choices={[['', 'Any time'], ...times]} {...bind('time')} />
          )}
          <Select label="Weather" choices={[['', 'Any weather'], ...weather]} {...bind('weather')} />
        </>
      )}
    </div>
  )
}
export function ReadMore({ onClick, label = 'See details' }: { onClick: () => void; label?: string }) {
  return (
    <button className="ds-more" type="button" onClick={onClick}>
      {label}
      <ArrowUpRightIcon weight="bold" />
    </button>
  )
}

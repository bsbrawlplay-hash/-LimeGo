import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRightIcon,
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  CalendarCheckIcon,
  CaretDownIcon,
} from '@phosphor-icons/react'
import { Control, BudgetPicker, shortcuts } from '../components/Controls'
import { activities, type Activity } from '../discovery/catalog'
import { fold } from '../discovery/engine'
import { Toy } from '../discovery/Art'
import { toyTone } from '../discovery/toys'
import { timeInput, parseTime } from '../events/calendar'
import { createEvent, canAccess } from '../events/domain'
import { parseAmount } from '../events/money'
import { local, overlap, displayTime } from '../time/overlap'
import { visible } from '../data/model'
import { useApp, go, type PlanSeed } from './context'
import { Button, Modal, People } from './ui'
import './quick.css'

const popular = [
  ['Basketball', 'basketball-match'],
  ['Coffee', 'morning-coffee'],
  ['Pizza', 'neapolitan-pizza-night'],
  ['Gaming', 'retro-console-night'],
  ['Movies', 'movie-night'],
  ['Road trip', 'scenic-road-trip'],
  ['Hangout', ''],
  ['Custom', ''],
]
const lookup = (id?: string) => activities.find((a) => a.id === id)
const currencies = ['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'EGP', 'AED', 'SAR', 'JPY', 'INR', 'KWD']
export function CreatePlan({ seed, close }: { seed: PlanSeed; close: () => void }) {
  const { me, db, friends, mode, saving, update } = useApp()
  const initial = lookup(seed.activityId)
  const circles = db.circles.filter((c) => c.members.includes(me.id))
  const options = db.profiles.filter(
    (p) =>
      p.id !== me.id &&
      !p.blocked.includes(me.id) &&
      !me.blocked.includes(p.id) &&
      (mode !== 'cloud' ||
        friends.some((f) => f.id === p.id) ||
        seed.people?.includes(p.id) ||
        circles.some((c) => c.members.includes(p.id))),
  )
  const [invited, invite] = useState(() =>
    options.filter((p) => seed.people?.includes(p.id)).map((p) => p.id),
  )
  const attending = options.filter((p) => invited.includes(p.id))
  const guests = options.filter((p) => !friends.some((f) => p.id === f.id))
  const [activity, choose] = useState(initial)
  const [title, name] = useState(seed.title ?? initial?.title ?? '')
  const [step, next] = useState(title ? (seed.when ? 3 : 2) : 1)
  const [search, query] = useState('')
  const [when, setWhen] = useState(() =>
    timeInput(seed.when ?? Math.ceil((Date.now() + 3600000) / 1800000) * 1800000, me.zone),
  )
  const [length, duration] = useState(String(seed.minutes ?? initial?.minutes ?? 60))
  const [description, describe] = useState(seed.description ?? initial?.description ?? '')
  const [location, meet] = useState(seed.location ?? '')
  const [amount, estimate] = useState(seed.budget === undefined ? '' : String(seed.budget))
  const [currency, select] = useState(seed.currency ?? 'USD')
  const [checklist, check] = useState(true),
    [advanced, expand] = useState(false)
  const [problem, fail] = useState(''),
    [found, report] = useState('')
  const heading = useRef<HTMLHeadingElement>(null!),
    custom = useRef<HTMLInputElement>(null!)
  const today = local(Date.now(), me.zone).day
  const recent = [
    ...new Map(
      db.events
        .filter((e) => canAccess(e, me.id))
        .sort((a, b) => b.start - a.start)
        .map((e) => [e.title, e]),
    ).values(),
  ].slice(0, 3)
  const results = search.trim()
    ? activities.filter((a) => fold(a.title + ' ' + a.category).includes(fold(search))).slice(0, 8)
    : []
  const names = ['What', 'When & who', 'Confirm']
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    heading.current?.closest('dialog')?.scrollTo(0, 0)
  }, [step])
  function changeStep(n: number) {
    fail('')
    next(n)
  }
  function useIdea(a?: Activity, label = a?.title ?? '') {
    choose(a)
    name(label)
    describe(seed.description ?? a?.description ?? '')
    duration(String(seed.minutes ?? a?.minutes ?? 60))
  }
  function availability() {
    if (!invited.length) return report('Choose the friends you want to check with first.')
    if (!+length || +length < 1 || +length > 10080)
      return report('Choose a duration from 1 to 10,080 minutes.')
    if (attending.some((p) => !visible(db, p, me.id, 'availability')))
      return report('Some guests haven’t shared availability. Choose a time together instead.')
    const ids = [me.id, ...invited]
    const now = Date.now()
    const best = overlap([me, ...attending], now, now + 14 * 86400000, ids, ids.length, +length, 1)[0]
    if (!best) return report('No shared time in the next two weeks. Try a shorter plan.')
    setWhen(timeInput(best.start, me.zone))
    report('Everyone’s free · ' + displayTime(best.start, me.zone))
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (saving) return
    try {
      if (!title.trim()) {
        changeStep(1)
        throw Error('Give this plan a title.')
      }
      if (step === 1) {
        changeStep(2)
        return
      }
      const start = parseTime(when, me.zone)
      if (start <= Date.now()) {
        changeStep(2)
        throw Error('Choose a time in the future.')
      }
      if (!Number.isInteger(+length) || +length < 1 || +length > 10080) {
        changeStep(2)
        throw Error('Choose a duration from 1 to 10,080 minutes.')
      }
      if (step === 2) {
        changeStep(3)
        return
      }
      const event = createEvent({
        owner: me,
        title: title.trim(),
        description: description.trim(),
        activityId: activity?.id,
        start,
        duration: +length,
        participants: attending,
        location: me.privacy.location ? location.trim() : '',
        budget: amount.trim() ? parseAmount(amount, currency) : undefined,
        currency,
        checklist: checklist ? activity?.checklist : undefined,
      })
      update(
        (d) => {
          if (
            seed.fromDrop &&
            !d.drops.some(
              (r) =>
                r.id === seed.fromDrop &&
                r.owner === me.id &&
                r.expires > Date.now() &&
                r.start > Date.now(),
            )
          )
            throw Error('This invitation has expired or been cancelled.')
          if (
            seed.fromRoom &&
            !d.rooms.some(
              (r) => r.id === seed.fromRoom && r.owner === me.id && !r.closed && r.expires > Date.now(),
            )
          )
            throw Error('This room is no longer open.')
          d.events.unshift(event)
          if (seed.fromDrop) d.drops = d.drops.filter((drop) => drop.id !== seed.fromDrop)
          const room = d.rooms.find((r) => r.id === seed.fromRoom)
          if (room) {
            room.eventId = event.id
            room.closed = true
          }
          const wish = d.buckets.flatMap((b) => b.items).find((item) => item.id === seed.wish)
          if (wish) wish.eventId = event.id
        },
        'Plan created',
        () => {
          close()
          go('/event/' + event.id)
        },
      )
    } catch (error) {
      fail((error as Error).message)
    }
  }
  const choosePeople = (ids: string[]) => {
    invite(ids)
    report('')
  }
  const date = when.slice(0, 10)
  return (
    <Modal title="Make a plan" close={close}>
      <form className="lg-quick ap-form" onSubmit={submit}>
        <ol className="lg-steps">
          {names.map((s, i) => (
            <li key={s} data-reached={i < step} aria-current={i + 1 === step ? 'step' : undefined}>
              {i + 1} · {s}
            </li>
          ))}
        </ol>
        <section key={step}>
          <h3 tabIndex={-1} ref={heading}>
            {['What’s the vibe?', 'When and who?', 'All set?'][step - 1]}
          </h3>
          {step === 1 ? (
            <>
              <label className="lg-search">
                <MagnifyingGlassIcon weight="bold" />
                <input
                  type="search"
                  aria-label="Search activities"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                  placeholder="Search activities"
                />
              </label>
              {search.trim() ? (
                <div className="lg-found">
                  {results.map((a) => (
                    <button
                      type="button"
                      key={a.id}
                      onClick={() => {
                        useIdea(a)
                        changeStep(2)
                      }}
                    >
                      <Toy activity={a} />
                      {a.title}
                      <ArrowRightIcon />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      useIdea(undefined, search.trim().slice(0, 70))
                      changeStep(2)
                    }}
                  >
                    <PlusIcon /> Use “{search.trim().slice(0, 70)}”
                  </button>
                </div>
              ) : (
                <>
                  <div className="lg-vibes">
                    {popular.map(([label, id]) => {
                      const a = lookup(id)
                      return (
                        <button
                          type="button"
                          key={label}
                          onClick={() => {
                            if (label === 'Custom') {
                              useIdea()
                              custom.current.focus()
                            } else {
                              useIdea(a, label)
                              changeStep(2)
                            }
                          }}
                        >
                          <span
                            style={{
                              backgroundColor: a
                                ? toyTone(a)
                                : label === 'Hangout'
                                  ? '#d9f6ce'
                                  : 'var(--cream)',
                            }}
                          >
                            {a ? (
                              <Toy activity={a} />
                            ) : label === 'Hangout' ? (
                              <img alt="" src="/art/toys/picnic.webp" />
                            ) : (
                              <PlusIcon weight="bold" />
                            )}
                          </span>
                          {label}
                        </button>
                      )
                    })}
                  </div>
                  {recent.length > 0 && (
                    <div className="lg-recent">
                      <b>Recent</b>
                      <div className="ap-pills">
                        {recent.map((e) => (
                          <button
                            type="button"
                            key={e.id}
                            onClick={() => {
                              useIdea(lookup(e.activityId), e.title)
                              changeStep(2)
                            }}
                          >
                            {e.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
              <label>
                Plan name
                <input
                  name="title"
                  maxLength={70}
                  placeholder="Or write your own…"
                  ref={custom}
                  value={title}
                  onChange={(e) => name(e.target.value)}
                />
              </label>
            </>
          ) : step === 2 ? (
            <>
              <div className="lg-summary">
                {activity && <Toy activity={activity} />}
                <b>{title}</b>
                <button type="button" className="ap-text" onClick={() => changeStep(1)}>
                  Edit
                </button>
              </div>
              <div className="lg-shortcuts">
                {shortcuts(today).map(([s, d]) => (
                  <button
                    type="button"
                    key={s}
                    aria-pressed={date === d}
                    onClick={() => {
                      setWhen(d + 'T' + (when.slice(11) || '18:00'))
                      report('')
                    }}
                  >
                    {s}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={(e) =>
                    e.currentTarget
                      .closest('section')
                      ?.querySelector<HTMLButtonElement>('.lg-date>button')
                      ?.click()
                  }
                >
                  Custom
                </button>
              </div>
              <label>
                Start · {me.zone}
                <Control
                  required
                  type="datetime-local"
                  zone={me.zone}
                  value={when}
                  min={today + 'T00:00'}
                  onChange={(e) => {
                    setWhen(e.target.value)
                    report('')
                  }}
                />
              </label>
              <label>
                Duration in minutes
                <Control
                  required
                  type="number"
                  min={1}
                  max={10080}
                  step={1}
                  name="duration"
                  value={length}
                  onChange={(e) => {
                    duration(e.target.value)
                    report('')
                  }}
                />
              </label>
              <div className="ap-row">
                <b>Invite people · {invited.length}</b>
                {!!circles.length && (
                  <select
                    aria-label="Invite circle"
                    value=""
                    onChange={(e) => {
                      const c = circles.find((c) => c.id === e.target.value)
                      if (c)
                        choosePeople([
                          ...new Set([
                            ...invited,
                            ...options.filter((p) => c.members.includes(p.id)).map((p) => p.id),
                          ]),
                        ])
                    }}
                  >
                    <option value="" disabled>
                      Add circle
                    </option>
                    {circles.map((c) => (
                      <option value={c.id} key={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {friends.length ? (
                <People people={friends} selected={invited} onChange={choosePeople} />
              ) : (
                <small>Start solo and invite friends later.</small>
              )}
              {guests.length > 0 && (
                <details open={guests.some((p) => invited.includes(p.id)) || undefined}>
                  <summary>Invite guests</summary>
                  <People people={guests} selected={invited} onChange={choosePeople} />
                </details>
              )}
              {!!friends.length && (
                <button type="button" className="ap-text" onClick={availability}>
                  <CalendarCheckIcon weight="bold" />
                  Find shared availability
                </button>
              )}
              {found && <small role="status">{found}</small>}
            </>
          ) : (
            <>
              <div
                className="lg-ticket"
                style={{ background: activity ? toyTone(activity) : 'var(--lemon)' }}
              >
                {activity && <Toy activity={activity} />}
                <div>
                  <b>{title}</b>
                  <span>
                    {date &&
                      new Intl.DateTimeFormat('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        timeZone: 'UTC',
                      }).format(new Date(date + 'T12:00Z'))}{' '}
                    · {when.slice(11)} · {length} min
                  </span>
                  <span>{[me, ...attending].map((p) => p.name).join(', ')}</span>
                </div>
              </div>
              {me.privacy.location ? (
                <label>
                  Meeting point · Optional
                  <input
                    maxLength={110}
                    name="location"
                    value={location}
                    placeholder="Where should everyone meet?"
                    onChange={(e) => meet(e.target.value)}
                  />
                </label>
              ) : (
                <small>Location sharing is off in Settings.</small>
              )}
              <div className="ap-row">
                <b>Group budget · Optional</b>
                <button
                  className="ap-text"
                  type="button"
                  onClick={() =>
                    estimate(
                      amount === ''
                        ? String(activity ? activity.maxBudget * (invited.length + 1) : 25)
                        : '',
                    )
                  }
                >
                  {amount === '' ? 'Add budget' : 'Remove budget'}
                </button>
              </div>
              {amount !== '' && (
                <div className="lg-bill">
                  <select value={currency} aria-label="Currency" onChange={(e) => select(e.target.value)}>
                    {currencies.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <BudgetPicker
                    label="Estimated total"
                    value={amount}
                    currency={currency}
                    onChange={(v) => estimate(v || '0')}
                    max={1000000000}
                  />
                </div>
              )}
              <button
                className="ap-text lg-more"
                type="button"
                aria-expanded={advanced}
                onClick={() => expand(!advanced)}
              >
                More options
                <CaretDownIcon weight="bold" />
              </button>
              {advanced && (
                <div className="ap-form">
                  <label>
                    Description
                    <textarea
                      rows={3}
                      maxLength={1500}
                      name="description"
                      value={description}
                      onChange={(e) => describe(e.target.value)}
                    />
                  </label>
                  {activity && (
                    <label className="ap-toggle">
                      <input
                        type="checkbox"
                        checked={checklist}
                        onChange={(e) => check(e.target.checked)}
                      />
                      Use the suggested checklist
                    </label>
                  )}
                </div>
              )}
            </>
          )}
        </section>
        {problem && <p role="alert">{problem}</p>}
        <footer>
          {step > 1 && (
            <Button tone="soft" onClick={() => changeStep(step - 1)}>
              <ArrowLeftIcon weight="bold" />
              Back
            </Button>
          )}
          <Button type="submit" disabled={saving}>
            {step === 3 ? 'Create plan' : 'Continue'}
            <ArrowRightIcon weight="bold" />
          </Button>
        </footer>
      </form>
    </Modal>
  )
}

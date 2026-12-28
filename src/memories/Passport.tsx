import { useState } from 'react'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  DownloadSimpleIcon,
  LockSimpleIcon,
} from '@phosphor-icons/react'
import { useApp } from '../app/context'
import { Button, Empty, Heading, Modal, Panel, Route } from '../app/ui'
import { canSeeBucket } from '../data/model'
import { formatDuration, type PlanEvent } from '../events/domain'
import {
  achievements,
  activityOf,
  captionFor,
  confirmed,
  journal,
  monthOf,
  stampFor,
  summary,
} from './domain'
import { Cover, Stamp } from './Stamp'
import { CompanionLook } from './CompanionLook'
import { downloadCard } from './card'

function Memory({ event: e, close }: { event: PlanEvent; close: () => void }) {
  const { db, me, mode, update } = useApp()
  const own = e.owner === me.id
  const caption = captionFor(db, me, e)
  const [text, setText] = useState(caption)
  const [note, setNote] = useState(me.notes[e.id] ?? '')
  const date = new Date(e.start).toLocaleDateString('en-US', {
    timeZone: me.zone,
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
  const people = confirmed(e)
  return (
    <Modal close={close} title={stampFor(e).label}>
      <div className="mp-detail">
        <Stamp event={e} zone={me.zone} />
        <div>
          <h3>{e.title}</h3>
          <small>
            {date} · {formatDuration(e.duration)}
          </small>
          {activityOf(e) && (
            <small>
              {activityOf(e)?.title} · {activityOf(e)?.category}
            </small>
          )}
          {e.location && <small>{e.location}</small>}
        </div>
      </div>
      <div>
        <b>Confirmed crew</b>
        <p>{people.map((p) => p.name).join(', ')}</p>
      </div>
      <form
        className="ap-form"
        onSubmit={(ev) => {
          ev.preventDefault()
          update((d, p) => {
            if (note.trim()) p.notes[e.id] = note.trim()
            else delete p.notes[e.id]
            const event = d.events.find((item) => item.id === e.id)
            if (own && event?.owner === p.id && event.status === 'completed' && text.trim() !== caption)
              event.caption = text.trim()
          }, 'Memory saved')
          close()
        }}
      >
        <label>
          Private notes
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={800}
            placeholder="What do you want to remember?"
          />
        </label>
        <small>
          {mode === 'cloud'
            ? 'Only your profile can read these notes.'
            : 'Saved to this profile. Anyone who can switch profiles on this device can read them.'}
        </small>
        {own ? (
          <>
            <label>
              Memory caption
              <textarea
                rows={2}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={500}
                placeholder="Add a caption for this adventure"
              />
            </label>
            <small>
              {me.privacy.memories
                ? 'Saved captions are visible to event members. Clear this field and save to stop sharing this caption.'
                : 'Private until you enable shared memory captions in Settings. That setting applies to every caption you save.'}
            </small>
          </>
        ) : (
          caption && <p>“{caption}”</p>
        )}
        <div className="ap-actions">
          <Button type="submit">Save memory</Button>
          <Route className="ap-text" to={'/event/' + e.id + '?tab=memories'}>
            Open plan <ArrowUpRightIcon />
          </Route>
        </div>
      </form>
    </Modal>
  )
}

function Wrapped({ events }: { events: PlanEvent[] }) {
  const { me, notify } = useApp()
  const [selected, setSelected] = useState('all')
  const stamp = (e: PlanEvent) => monthOf(e, me.zone)
  const months = Array.from(new Set(events.map(stamp)))
  const options: { id: string; title: string; filter: (e: PlanEvent) => boolean }[] = [
    { id: 'all', title: 'All time', filter: () => true },
  ]
  const years = Array.from(
    new Set(months.flatMap((m) => [Number(m.slice(0, 4)), Number(m.slice(0, 4)) - 1])),
  )
  for (const year of years) {
    const north = (e: PlanEvent) => stamp(e) >= year + '-06' && stamp(e) <= year + '-08'
    const south = (e: PlanEvent) => stamp(e) >= year + '-12' && stamp(e) <= year + 1 + '-02'
    if (events.some(north)) options.push({ id: 'north-' + year, title: 'Jun–Aug ' + year, filter: north })
    if (events.some(south))
      options.push({ id: 'south-' + year, title: 'Dec ' + year + '–Feb ' + (year + 1), filter: south })
  }
  for (const month of months)
    options.push({
      id: month,
      title: new Date(month + '-01T12:00Z').toLocaleDateString('en-US', {
        timeZone: 'UTC',
        month: 'long',
        year: 'numeric',
      }),
      filter: (e: PlanEvent) => stamp(e) === month,
    })
  const choice = options.find((o) => o.id === selected) ?? options[0]
  const stats = summary(events.filter(choice.filter), me.zone)
  const season = choice.id.includes('north') || choice.id.includes('south')
  return (
    <Panel className="mp-wrapped">
      <div className="ap-row">
        <h2>{season ? 'Summer Wrapped' : 'Your adventures'}</h2>
        <select value={choice.id} aria-label="Summary period" onChange={(e) => setSelected(e.target.value)}>
          {options.map((o) => (
            <option value={o.id} key={o.id}>
              {o.id.startsWith('north') || o.id.startsWith('south') ? 'Summer Wrapped · ' : ''}
              {o.title}
            </option>
          ))}
        </select>
      </div>
      <div className="mp-totals">
        <div>
          <b>{stats.count}</b>
          <small>Completed plans</small>
        </div>
        <div>
          <b>{formatDuration(stats.together) || '0m'}</b>
          <small>Scheduled with friends</small>
        </div>
      </div>
      {stats.count > 0 ? (
        <>
          <div className="mp-metrics">
            {[
              ['Top activity', stats.activity],
              ['Top category', stats.category],
              ['Busiest month', stats.month],
            ].map(([label, value]) => (
              <div className="ap-row" key={label}>
                <small>{label}</small>
                <b>{value || 'Uncategorized'}</b>
              </div>
            ))}
          </div>
          <Button
            tone="ink"
            onClick={() =>
              downloadCard(
                stats,
                season ? 'Summer Wrapped · ' + choice.title : 'Wrapped · ' + choice.title,
              ).catch(() => notify('Couldn’t create a summary image on this device.'))
            }
          >
            <DownloadSimpleIcon weight="bold" />
            Download summary
          </Button>
          <small>
            The PNG includes totals, top category and busiest month. Your notes, captions, locations, titles
            and names stay here.
          </small>
        </>
      ) : (
        <small>
          Your first stamp unlocks monthly summaries. Summer Wrapped covers adventures in June–August or
          December–February.
        </small>
      )}
    </Panel>
  )
}

export function Rewards() {
  const { db, me, update } = useApp()
  const items = achievements(db, me)
  const [preview, look] = useState(me.accessory)
  const choices = ['Classic', ...items.filter((i) => i.earned).map((i) => i.accessory)]
  const current = choices.includes(preview) || preview === me.accessory ? preview : 'Classic'
  const equip = () =>
    update(
      (_d, p) => {
        p.accessory = current
      },
      current === 'Classic' ? 'Classic look restored' : current + ' equipped',
    )
  return (
    <Panel className="mp-rewards">
      <div className="ap-row">
        <h2>Limy’s collection</h2>
        <div className="ap-label">
          {items.filter((i) => i.earned).length} / {items.length} earned
        </div>
      </div>
      <div className="mp-reward-grid">
        <div className="mp-outfit">
          {me.privacy.companion ? (
            <CompanionLook accessory={current} />
          ) : (
            <Route className="ap-text" to="/app/settings">
              Enable Limy in Settings
            </Route>
          )}
          <b>{current === 'Classic' ? 'Classic Limy' : current}</b>
          <div className="ap-actions">
            <Button tone="ink" onClick={equip} disabled={current === me.accessory}>
              {current === me.accessory ? 'Equipped' : 'Wear this'}
            </Button>
            {current !== 'Classic' && (
              <Button tone="white" onClick={() => look('Classic')}>
                Classic
              </Button>
            )}
          </div>
        </div>
        <div className="mp-award-list">
          {items.map((item) => (
            <button
              key={item.title}
              disabled={!item.earned}
              aria-pressed={current === item.accessory}
              onClick={() => look(item.accessory)}
            >
              <span>{item.earned ? <CheckIcon weight="bold" /> : <LockSimpleIcon weight="bold" />}</span>
              <div>
                <b>{item.title}</b>
                <small>{item.earned ? item.accessory : item.goal}</small>
              </div>
              {item.earned && <ArrowRightIcon weight="bold" />}
            </button>
          ))}
        </div>
      </div>
    </Panel>
  )
}

function StampBook({ events, show }: { events: PlanEvent[]; show: (id: string) => void }) {
  const { me } = useApp()
  const [page, turn] = useState(0)
  const last = Math.max(0, Math.ceil(events.length / 4) - 1)
  const current = Math.min(page, last)
  return (
    <section className="mp-book" aria-label="Stamp collection">
      <Cover />
      <div className="mp-page">
        <div key={current} className="mp-sheet">
          <div className="ap-row">
            <div className="ap-label">Stamps · {events.length}</div>
            <b>№ {String(current + 1).padStart(2, '0')}</b>
          </div>
          {events.length ? (
            <div className="mp-stamps">
              {events.slice(current * 4, current * 4 + 4).map((e) => (
                <button key={e.id} onClick={() => show(e.id)} aria-label={'Open memory for ' + e.title}>
                  <Stamp event={e} zone={me.zone} />
                  <b>{e.title}</b>
                </button>
              ))}
            </div>
          ) : (
            <Empty
              title="Room for adventure."
              action={
                <Route className="ap-text" to="/app/plans">
                  Your plans <ArrowRightIcon />
                </Route>
              }
            >
              Finish your first plan to collect a stamp.
            </Empty>
          )}
          <div className="ap-row mp-pagination">
            {last > 0 && (
              <button
                className="ap-round"
                disabled={!current}
                aria-label="Previous stamp page"
                onClick={() => turn(current - 1)}
              >
                <ArrowLeftIcon weight="bold" />
              </button>
            )}
            <span aria-live="polite">
              {last
                ? 'Page ' + (current + 1) + ' of ' + (last + 1)
                : events.length
                  ? 'Tap a stamp to open its memory.'
                  : 'Ready for a first stamp'}
            </span>
            {last > 0 && (
              <button
                className="ap-round"
                disabled={current === last}
                aria-label="Next stamp page"
                onClick={() => turn(current + 1)}
              >
                <ArrowRightIcon weight="bold" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export function Passport() {
  const { db, me } = useApp()
  const events = journal(db, me)
  const [opened, show] = useState('')
  const selected = events.find((e) => e.id === opened)
  const wishes = db.buckets.filter((b) => canSeeBucket(db, b, me.id)).flatMap((b) => b.items)
  const shared = events.filter(
    (e) => db.profiles.find((p) => p.id === e.owner)?.privacy.memories && captionFor(db, me, e),
  )
  return (
    <>
      <Heading label={'Travel log · ' + me.name}>Memory Passport</Heading>
      <div className="mp-top">
        <StampBook events={events} show={show} />
        <Wrapped events={events} />
      </div>
      <small>
        Stamps come from completed plans you marked Going. Group time adds scheduled minutes for plans with
        at least two confirmed people.
      </small>
      {shared.length > 0 && (
        <Panel>
          <h2>Shared memories</h2>
          {shared.map((e) => (
            <button className="mp-caption" key={e.id} onClick={() => show(e.id)}>
              <Stamp event={e} zone={me.zone} />
              <div>
                <b>{e.title}</b>
                <p>“{captionFor(db, me, e)}”</p>
              </div>
              <ArrowUpRightIcon />
            </button>
          ))}
        </Panel>
      )}
      {!!wishes.length && (
        <Panel>
          <div className="ap-row">
            <h3>
              {wishes.filter((i) => i.done).length} of {wishes.length} bucket list ideas complete
            </h3>
            <Route className="ap-text" to="/app/bucket-list">
              All your lists <ArrowUpRightIcon />
            </Route>
          </div>
        </Panel>
      )}
      <Rewards />
      {selected && <Memory event={selected} close={() => show('')} />}
    </>
  )
}

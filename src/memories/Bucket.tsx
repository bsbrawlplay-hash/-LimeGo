import { useMemo, useState } from 'react'
import {
  ArrowUpRightIcon,
  CheckIcon,
  HeartIcon,
  PencilSimpleIcon,
  PlusIcon,
  SunIcon,
} from '@phosphor-icons/react'
import { useApp, useTime } from '../app/context'
import { Button, Confirm, Empty, Heading, Modal, Panel, People, Route, Share } from '../app/ui'
import { canSeeBucket, connected, toggle, type Bucket, type Wish } from '../data/model'
import { activities, categories } from '../discovery/catalog'
import { duration, estimate } from '../discovery/engine'
import { Toy } from '../discovery/Art'
import { canAccess } from '../events/domain'
import { displayTime } from '../time/overlap'
import { activityOf, catalog, crewIds, journal, matchesFilter, suggestDates } from './domain'

function ListEditor({
  list,
  select,
  close,
}: {
  list?: Bucket
  select: (id: string) => void
  close: () => void
}) {
  const { db, me, friends, update } = useApp()
  const [title, setTitle] = useState(list?.title ?? '')
  const [removing, confirmRemoval] = useState(false)
  const circles = db.circles.filter((c) => c.members.includes(me.id))
  const [circle, setCircle] = useState(list?.circle ?? '')
  const [selected, setSelected] = useState(
    friends.filter((p) => list?.friends.includes(p.id)).map((p) => p.id),
  )
  if (removing && list)
    return (
      <Confirm
        title="Delete this list?"
        accept={() => {
          update((d) => {
            d.buckets = d.buckets.filter((b) => b.id !== list.id || b.owner !== me.id)
          }, 'List deleted')
          select('')
          close()
        }}
        close={() => confirmRemoval(false)}
        label="Delete list"
      >
        Everyone will lose access to the ideas, votes and notes in this list. Completed events and passport
        stamps will remain.
      </Confirm>
    )
  return (
    <Modal title={list ? 'List settings' : 'New bucket list'} close={close}>
      <form
        className="ap-form"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (!title.trim()) return
          const id = list?.id ?? crypto.randomUUID()
          const next = { title: title.trim(), circle: circle || undefined, friends: circle ? [] : selected }
          update(
            (d) => {
              const current = d.buckets.find((b) => b.id === id)
              if (current?.owner === me.id) Object.assign(current, next)
              else if (!list) d.buckets.unshift({ id, owner: me.id, items: [], ...next })
            },
            list ? 'List updated' : 'List created',
          )
          select(id)
          close()
        }}
      >
        <label>
          List name
          <input
            value={title}
            placeholder="Summer bucket list"
            maxLength={65}
            autoFocus
            required
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Share with
          <select value={circle} onChange={(e) => setCircle(e.target.value)}>
            <option value="">Only me or selected friends</option>
            {circles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · Circle
              </option>
            ))}
          </select>
        </label>
        {!circle && friends.length > 0 && (
          <People people={friends} selected={selected} onChange={setSelected} />
        )}
        <small>
          {circle
            ? 'Current and future members of this Circle can see and edit every idea and note.'
            : selected.length
              ? 'Selected friends can see and edit every idea and note.'
              : 'Private to you. Add friends or join a Circle to share.'}
        </small>
        <div className="ap-actions">
          <Button type="submit" disabled={!title.trim()}>
            {list ? 'Save changes' : 'Create list'}
          </Button>
          {list && (
            <Button tone="red" onClick={() => confirmRemoval(true)}>
              Delete list
            </Button>
          )}
        </div>
      </form>
    </Modal>
  )
}

function IdeaEditor({
  list,
  idea,
  activity,
  close,
}: {
  list: Bucket
  idea?: Wish
  activity?: string
  close: () => void
}) {
  const { me, db, update } = useApp()
  const [id, setId] = useState(idea?.activityId ?? activity ?? '')
  const [title, setTitle] = useState(idea?.title ?? catalog.get(id)?.title ?? '')
  const [note, setNote] = useState(idea?.notes ?? '')
  const [eventId, setEventId] = useState(idea?.eventId ?? '')
  const [savingDelete, askDelete] = useState(false)
  const completed = journal(db, me)
  const linked = idea?.eventId && !completed.some((e) => e.id === idea.eventId)
  const a = catalog.get(id)
  const duplicate = !!id && list.items.some((i) => i.id !== idea?.id && i.activityId === id)
  if (savingDelete)
    return (
      <Confirm
        close={() => askDelete(false)}
        title="Remove this idea?"
        label="Remove idea"
        accept={() => {
          update((d) => {
            const b = d.buckets.find((b) => b.id === list.id)
            if (b?.owner === me.id) b.items = b.items.filter((i) => i.id !== idea?.id)
          }, 'Idea removed')
          close()
        }}
      >
        The event and its passport stamp will stay in place.
      </Confirm>
    )
  return (
    <Modal title={idea ? 'Edit idea' : 'Add an idea'} close={close}>
      <form
        className="ap-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim() || duplicate) return
          const fields = {
            title: title.trim(),
            activityId: id || undefined,
            notes: note.trim(),
            eventId: eventId || undefined,
          }
          const attached = completed.some((e) => e.id === eventId)
          update(
            (d) => {
              const b = d.buckets.find((b) => b.id === list.id)
              if (!b || !canSeeBucket(d, b, me.id)) return
              const current = b.items.find((i) => i.id === idea?.id)
              if (current) Object.assign(current, fields, { done: attached || current.done })
              else if (!idea)
                b.items.unshift({ ...fields, id: crypto.randomUUID(), votes: [], done: attached })
            },
            idea ? 'Idea saved' : 'Idea added',
          )
          close()
        }}
      >
        <label>
          Choose an activity
          <select
            value={id}
            onChange={(e) => {
              const next = e.target.value
              setId(next)
              setTitle(catalog.get(next)?.title ?? '')
            }}
          >
            <option value="">Custom idea</option>
            {categories.map((c) => (
              <optgroup key={c} label={c}>
                {activities
                  .filter((a) => a.category === c)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        {a && (
          <div className="mp-item">
            <div className="mp-symbol">
              <Toy activity={a} />
            </div>
            <div>
              <b>{a.category}</b>
              <small>
                {duration(a.minutes)} · {estimate(a)} · {a.minPeople}–{a.maxPeople} people
              </small>
            </div>
          </div>
        )}
        {duplicate && <p role="alert">This activity is already on your list.</p>}
        <label>
          Idea name
          <input
            value={title}
            placeholder="Watch a sunset"
            autoFocus
            maxLength={70}
            required
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          List notes
          <textarea
            rows={3}
            maxLength={400}
            placeholder="What would make this special?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {(completed.length > 0 || linked) && (
          <>
            <label>
              Attach a completed event
              <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
                <option value="">No event attached</option>
                {linked && <option value={idea?.eventId}>Keep linked plan</option>}
                {completed.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title} · {displayTime(e.start, me.zone)}
                  </option>
                ))}
              </select>
            </label>
            <small>
              Attaching a completed event checks off this idea. Only event members can see the event
              details.
            </small>
          </>
        )}
        <div className="ap-actions">
          <Button type="submit" disabled={!title.trim() || duplicate}>
            {idea ? 'Save idea' : 'Add idea'}
          </Button>
          {idea && list.owner === me.id && (
            <Button tone="red" onClick={() => askDelete(true)}>
              Remove idea
            </Button>
          )}
        </div>
      </form>
    </Modal>
  )
}

function ListDetail({
  bucket,
  settings,
  open,
}: {
  bucket: Bucket
  settings: () => void
  open: (idea?: Wish, id?: string) => void
}) {
  const { me, db, mode, plan, update } = useApp()
  const now = useTime(60000)
  const [category, filterCategory] = useState(''),
    [budget, filterBudget] = useState('')
  const count = bucket.items.filter((i) => i.done).length
  const ids = crewIds(db, bucket)
  const circle = db.circles.find((c) => c.id === bucket.circle)
  const items = useMemo(
    () =>
      bucket.items
        .filter((i) => matchesFilter(i, category, budget))
        .sort((a, b) => Number(a.done) - Number(b.done) || b.votes.length - a.votes.length),
    [bucket, category, budget],
  )
  const slots = useMemo(() => suggestDates(db, me, bucket, items, now), [db, me, bucket, items, now])
  const match = slots[0]
  const [date, setDate] = useState(0)
  const suggestion = slots.find((s) => s.start === date) ?? match
  const mutate = (id: string, fn: (item: Wish) => void) =>
    update((d) => {
      const b = d.buckets.find((b) => b.id === bucket.id)
      if (!b || !canSeeBucket(d, b, me.id)) return
      const item = b.items.find((i) => i.id === id)
      if (item) fn(item)
    })
  const makePlan = (item: Wish, when?: number) =>
    plan({
      wish: item.id,
      title: item.title,
      activityId: item.activityId,
      when,
      people: ids.filter((id) => id !== me.id && (circle || connected(db, me.id, id))),
    })
  const url = location.origin + '/app/bucket-list?list=' + encodeURIComponent(bucket.id) + '&' + mode + '=1'
  return (
    <>
      <Panel className="mp-board">
        <div className="mp-board-content">
          <div className="ap-label">
            {circle
              ? circle.name + ' · Circle'
              : ids.length > 1
                ? ids.length + ' collaborators'
                : 'Personal list'}
          </div>
          <h2>{bucket.title}</h2>
          <p>
            {count} of {bucket.items.length} {bucket.items.length === 1 ? 'adventure' : 'adventures'}{' '}
            completed
          </p>
          <progress value={count} max={bucket.items.length || 1} aria-label="List progress" />
          <div className="ap-actions">
            <Button tone="ink" onClick={() => open()}>
              <PlusIcon weight="bold" />
              Add idea
            </Button>
            {bucket.owner === me.id && (
              <Button tone="white" onClick={settings}>
                <PencilSimpleIcon />
                List settings
              </Button>
            )}
            {ids.length > 1 && (
              <Share
                url={url}
                title="Share this list"
                detail={
                  mode === 'cloud'
                    ? 'Only people on this list can open the link.'
                    : 'Only collaborators in this browser workspace can open the link.'
                }
              />
            )}
          </div>
        </div>
        <img src="/art/Suitcase.png" alt="" />
      </Panel>
      {suggestion && (
        <Panel className="mp-suggest">
          <div className="ap-row">
            <div>
              <div className="ap-label">
                <SunIcon weight="fill" /> {ids.length > 1 ? 'You’re all free' : 'A window in your calendar'}
              </div>
              <h3>Ready for {suggestion.item.title}?</h3>
            </div>
            <Button tone="ink" onClick={() => makePlan(suggestion.item, suggestion.start)}>
              Make a plan <ArrowUpRightIcon weight="bold" />
            </Button>
          </div>
          <div className="ap-pills">
            {slots.map((s) => (
              <button
                key={s.start}
                aria-pressed={suggestion.start === s.start}
                onClick={() => setDate(s.start)}
              >
                {displayTime(s.start, me.zone)}
              </button>
            ))}
          </div>
          <small>
            {me.zone} · {duration(activityOf(suggestion.item)?.minutes ?? 60)}
            {!activityOf(suggestion.item) ? ' suggested for a custom idea' : ''}
          </small>
        </Panel>
      )}
      <Panel>
        <div className="ap-row">
          <h2>Ideas</h2>
          <div className="ap-actions">
            <select
              aria-label="Filter ideas by category"
              value={category}
              onChange={(e) => filterCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {[...categories, 'Custom'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Filter ideas by budget"
              value={budget}
              onChange={(e) => filterBudget(e.target.value)}
            >
              <option value="">Any budget</option>
              {[0, 5, 10, 25, 50, 100].map((v) => (
                <option key={v} value={v}>
                  {v ? 'Up to $' + v + ' each' : 'Free'}
                </option>
              ))}
            </select>
          </div>
        </div>
        {items.map((i) => {
          const a = activityOf(i)
          const e = db.events.find((e) => e.id === i.eventId && canAccess(e, me.id))
          return (
            <div className={'mp-item mp-wish' + (i.done ? ' mp-done' : '')} key={i.id}>
              <button
                className="mp-check"
                aria-label={'Mark ' + i.title + ' completed'}
                aria-pressed={i.done}
                onClick={() =>
                  mutate(i.id, (item) => {
                    item.done = !item.done
                  })
                }
              >
                {i.done && <CheckIcon weight="bold" />}
              </button>
              <div className="mp-symbol">
                {a ? <Toy activity={a} /> : <img src="/art/Star.png" alt="" />}
              </div>
              <div className="mp-copy">
                <h3>{i.title}</h3>
                <small>
                  {a ? a.category + ' · ' + duration(a.minutes) + ' · ' + estimate(a) : 'Custom idea'}
                </small>
                {i.notes && <p>{i.notes}</p>}
                {e && (
                  <Route className="ap-text" to={'/event/' + e.id}>
                    {e.title} · {e.status} <ArrowUpRightIcon />
                  </Route>
                )}
                {!e && i.eventId && <small>Linked to a private plan</small>}
              </div>
              <div className="ap-actions">
                <Button
                  tone={i.votes.includes(me.id) ? 'lime' : 'soft'}
                  aria-label={'Vote for ' + i.title + ' · ' + i.votes.length + ' votes'}
                  aria-pressed={i.votes.includes(me.id)}
                  onClick={() =>
                    mutate(i.id, (item) => {
                      item.votes = toggle(item.votes, me.id)
                    })
                  }
                >
                  <HeartIcon weight={i.votes.includes(me.id) ? 'fill' : 'bold'} />
                  {i.votes.length}
                </Button>
                <button className="ap-round" aria-label={'Edit ' + i.title} onClick={() => open(i)}>
                  <PencilSimpleIcon />
                </button>
                {!i.done && (!i.eventId || e?.status === 'cancelled') && (
                  <Button onClick={() => makePlan(i)}>Plan</Button>
                )}
              </div>
            </div>
          )
        })}
        {!items.length && (
          <Empty
            title={bucket.items.length ? 'Nothing fits these filters.' : 'What’s on your mind?'}
            action={
              bucket.items.length ? (
                <Button
                  tone="soft"
                  onClick={() => {
                    filterCategory('')
                    filterBudget('')
                  }}
                >
                  Reset filters
                </Button>
              ) : (
                <Route className="ap-text" to="/app/discover">
                  Browse adventures
                </Route>
              )
            }
          >
            {bucket.items.length
              ? 'Budget filters use the highest estimated price per person.'
              : 'Choose an activity or bring your own idea.'}
          </Empty>
        )}
        {!!items.length && !match && items.some((i) => !i.done && !i.eventId) && (
          <small>
            No matching window in the next two weeks. Suggestions use shared schedules, activity duration,
            group size and your budget.{' '}
            <Route className="ap-text" to="/app/calendar">
              See calendar
            </Route>
          </small>
        )}
      </Panel>
    </>
  )
}

export function BucketPage() {
  const { db, me, plan } = useApp()
  const lists = db.buckets.filter((b) => canSeeBucket(db, b, me.id))
  const [id, setSelected] = useState(new URLSearchParams(location.search).get('list') ?? '')
  const select = (value: string) => {
    const next = new URL(location.href)
    if (value) next.searchParams.set('list', value)
    else next.searchParams.delete('list')
    history.replaceState(history.state, '', next)
    setSelected(value)
  }
  const active = id ? lists.find((b) => b.id === id) : lists[0]
  const [dialog, setDialog] = useState<'new' | 'settings' | { idea?: Wish; activity?: string }>()
  const close = () => setDialog(undefined)
  const saved = activities.filter((a) => me.saved.includes(a.id))
  return (
    <>
      <Heading
        label="One day, together"
        action={
          <Button onClick={() => setDialog('new')}>
            <PlusIcon weight="bold" />
            New list
          </Button>
        }
      >
        Bucket lists
      </Heading>
      {(lists.length > 1 || !active) && (
        <div className="ap-pills mp-list-buttons">
          {lists.map((b) => (
            <button key={b.id} aria-pressed={active?.id === b.id} onClick={() => select(b.id)}>
              {b.title}
            </button>
          ))}
        </div>
      )}
      {active ? (
        <ListDetail
          bucket={active}
          key={active.id}
          settings={() => setDialog('settings')}
          open={(idea) => setDialog({ idea })}
        />
      ) : id ? (
        <Panel>
          <Empty title="This list is unavailable">
            Check your profile or ask the owner to share it with you.
          </Empty>
        </Panel>
      ) : (
        <Panel className="mp-board">
          <div className="mp-board-content">
            <h2>Save a little adventure.</h2>
            <p>
              Bring your favorite ideas to a personal list, invite friends or make a list with your Circle.
            </p>
            <Button tone="ink" onClick={() => setDialog('new')}>
              Create your first list
            </Button>
          </div>
          <img src="/art/Suitcase.png" alt="" />
        </Panel>
      )}
      {saved.length > 0 && (
        <Panel>
          <h2>Saved activities</h2>
          {saved.map((a) => (
            <div className="mp-item mp-wish" key={a.id}>
              <div className="mp-symbol">
                <Toy activity={a} />
              </div>
              <div className="mp-copy">
                <Route className="ap-text" to={'/app/discover?activity=' + a.id}>
                  {a.title} <ArrowUpRightIcon />
                </Route>
                <small>
                  {a.category} · {estimate(a)}
                </small>
              </div>
              <div className="ap-actions">
                {active && !active.items.some((i) => i.activityId === a.id) && (
                  <Button tone="soft" onClick={() => setDialog({ activity: a.id })}>
                    Add to list
                  </Button>
                )}
                <Button onClick={() => plan({ activityId: a.id })}>Plan</Button>
              </div>
            </div>
          ))}
        </Panel>
      )}
      {dialog === 'new' && <ListEditor close={close} select={select} />}
      {dialog === 'settings' && active && <ListEditor list={active} close={close} select={select} />}
      {typeof dialog === 'object' && active && <IdeaEditor list={active} close={close} {...dialog} />}
    </>
  )
}

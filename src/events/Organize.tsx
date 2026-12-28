import { Control } from '../components/Controls'
import { useState, type FormEvent } from 'react'
import {
  ChartBarIcon,
  CheckIcon,
  ClockIcon,
  ListChecksIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { castVote, newId, pollOpen, post, type Poll, type Task } from './domain'
import { Choice, Empty, Modal, meter, stamp, type Session } from './shared'
import { parseTime, timeInput } from './calendar'

export function Polls({ session: s }: { session: Session }) {
  const { event: e, viewer, active, onChange, now, host, name, viewerZone } = s
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const data = new FormData(ev.currentTarget)
    const read = (k: string) => String(data.get(k) ?? '').trim()
    const title = read('title'),
      options = read('options')
        .split('\n')
        .map((v) => v.trim())
        .filter(Boolean)
    if (
      !title ||
      options.length < 2 ||
      options.length > 12 ||
      new Set(options.map((x) => x.toLowerCase())).size !== options.length
    )
      return setError('Enter a question and 2 to 12 distinct options.')
    try {
      const deadline = read('deadline') ? parseTime(read('deadline'), viewerZone) : undefined
      if (deadline && deadline <= Date.now()) return setError('Choose a future deadline.')
      const poll: Poll = {
        id: newId(),
        author: viewer.id,
        title,
        options,
        deadline,
        multiple: data.has('multiple'),
        anonymous: data.has('anonymous'),
        closed: false,
        votes: {},
      }
      onChange(
        post({ ...e, polls: [poll, ...e.polls] }, viewer.id, 'New poll · ' + title, { poll: poll.id }),
      )
      setAdding(false)
    } catch (error) {
      setError((error as Error).message)
    }
  }
  return (
    <section className="ev-stack">
      <div className="ev-line">
        <h2>Group polls</h2>
        {active && (
          <button
            className="ev-btn"
            onClick={() => {
              setError('')
              setAdding(true)
            }}
          >
            <PlusIcon weight="bold" />
            Create poll
          </button>
        )}
      </div>
      {!e.polls.length && (
        <Empty title="Put it to a vote" icon={<ChartBarIcon />}>
          {active ? 'Ask the crew where to meet, what to eat or who can drive.' : 'No polls were added.'}
        </Empty>
      )}
      {e.polls.map((p) => {
        const open = active && pollOpen(p, now),
          total = Object.keys(p.votes).length,
          voted = p.votes[viewer.id] ?? []
        return (
          <article key={p.id} className="ev-panel">
            <div className="ev-line">
              <h3>{p.title}</h3>
              {open && (host || viewer.id === p.author) ? (
                <button
                  className="ev-link"
                  onClick={() =>
                    s.confirm('Stop voting on this poll?', 'Close poll', () =>
                      onChange({
                        ...e,
                        polls: e.polls.map((item) => (item.id === p.id ? { ...p, closed: true } : item)),
                      }),
                    )
                  }
                >
                  Close poll
                </button>
              ) : (
                !open && <strong>Closed</strong>
              )}
            </div>
            <p>
              {name(p.author)} · {p.multiple ? 'Pick any' : 'Pick one'}
              {p.anonymous ? ' · Names hidden' : ''}
              {p.deadline ? ' · ' + stamp(p.deadline, viewerZone) : ''}
            </p>
            {p.options.map((text, i) => {
              const voters = Object.keys(p.votes).filter((id) => p.votes[id].includes(i)),
                count = voters.length
              return (
                <div key={i} className="ev-option">
                  <button
                    disabled={!open}
                    aria-pressed={voted.includes(i)}
                    onClick={() => onChange(castVote(e, viewer.id, p.id, i))}
                  >
                    <i style={{ width: meter(count, total) + '%' }} />
                    <span>
                      {voted.includes(i) && <CheckIcon weight="bold" />}
                      {text}
                    </span>
                    <strong>
                      {count} · {meter(count, total)}%
                    </strong>
                  </button>
                  {!p.anonymous && voters.length > 0 && <small>{voters.map(name).join(', ')}</small>}
                </div>
              )
            })}
            <small>
              {total} of {e.participants.length} voted{open ? ' · Tap a choice again to withdraw it.' : ''}
            </small>
          </article>
        )
      })}
      {active && adding && (
        <Modal title="Create poll" close={() => setAdding(false)}>
          <form onSubmit={submit}>
            <label>
              Question
              <input name="title" placeholder="Which beach?" required maxLength={140} />
            </label>
            <label>
              Options, one per line
              <textarea
                required
                name="options"
                rows={4}
                maxLength={800}
                placeholder={'North cove\nSouth bay'}
              />
            </label>
            <label>
              Deadline ({viewerZone || 'local time'}, optional)
              <Control zone={viewerZone} name="deadline" type="datetime-local" />
            </label>
            <label className="ev-tick">
              <input type="checkbox" name="multiple" />
              Allow multiple choices
            </label>
            <label className="ev-tick">
              <input type="checkbox" name="anonymous" />
              Hide voters’ names in results
            </label>
            <small>In this demo, individual votes still live in the browser data.</small>
            {error && <p role="alert">{error}</p>}
            <button className="ev-btn" type="submit">
              Publish poll
            </button>
          </form>
        </Modal>
      )}
    </section>
  )
}

const templates = {
  Coast: ['Beach towels', 'Sunscreen', 'Water bottles', 'Cooler bag', 'Snacks'],
  Camp: ['Route map', 'First aid kit', 'Water', 'Rain jackets', 'Trail mix'],
  Supper: ['Menu', 'Groceries', 'Plates and cutlery', 'Drinks', 'Cleanup'],
}
export function Checklist({ session: s }: { session: Session }) {
  const { event: e, viewer, active, onChange, now, name, viewerZone } = s
  const [current, edit] = useState<Task | null>(null)
  const [error, setError] = useState('')
  const done = e.tasks.filter((t) => t.done).length
  function update(tasks: Task[], message: string, id: string) {
    onChange(post({ ...e, tasks }, viewer.id, message, { task: id }))
  }
  function change(t: Task, info: string) {
    update(
      e.tasks.map((old) => (old.id === t.id ? t : old)),
      info + ' · ' + t.title,
      t.id,
    )
  }
  function save(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const data = new FormData(ev.currentTarget),
      read = (k: string) => String(data.get(k) ?? '').trim()
    if (!read('title') || !current) return setError('Add an item first.')
    try {
      const item: Task = {
        ...current,
        title: read('title'),
        assignee: read('assignee') || undefined,
        due: read('due') ? parseTime(read('due'), viewerZone) : undefined,
      }
      if (item.id) change(item, 'Updated')
      else {
        item.id = newId()
        update([...e.tasks, item], 'Added · ' + item.title, item.id)
      }
      edit(null)
    } catch (error) {
      setError((error as Error).message)
    }
  }
  const missing = templates[e.cover].filter(
    (title) => !e.tasks.some((t) => t.title.toLowerCase() === title.toLowerCase()),
  )
  return (
    <section className="ev-stack">
      <div className="ev-line">
        <h2>Checklist</h2>
        {active && (
          <button
            className="ev-btn"
            onClick={() => {
              setError('')
              edit({ id: '', creator: viewer.id, title: '', done: false })
            }}
          >
            <PlusIcon weight="bold" />
            Add item
          </button>
        )}
      </div>
      {e.tasks.length === 0 ? (
        <Empty title="What should we bring?" icon={<ListChecksIcon />}>
          {active ? 'Add a task or start with a few suggestions.' : 'No checklist items were added.'}
        </Empty>
      ) : (
        <div className="ev-panel">
          <div className="ev-line">
            <h3>
              {done} of {e.tasks.length} ready
            </h3>
            <strong>{meter(done, e.tasks.length)}%</strong>
          </div>
          <div className="ev-meter">
            <i style={{ width: meter(done, e.tasks.length) + '%' }} />
          </div>
          {e.tasks.map((t) => {
            const manage = s.host || viewer.id === t.creator || viewer.id === t.assignee
            return (
              <div className="ev-task" key={t.id}>
                <label className="ev-tick">
                  <input
                    type="checkbox"
                    checked={t.done}
                    disabled={!active}
                    onChange={() => change({ ...t, done: !t.done }, t.done ? 'Reopened' : 'Packed')}
                  />
                  <span className={t.done ? 'ev-done' : ''}>{t.title}</span>
                </label>
                {t.due && (
                  <small className={!t.done && t.due < now ? 'ev-warn' : ''}>
                    <ClockIcon /> {stamp(t.due, viewerZone)}
                  </small>
                )}
                {!t.assignee && active ? (
                  <button
                    className="ev-link"
                    onClick={() => change({ ...t, assignee: viewer.id }, 'Claimed')}
                  >
                    Claim
                  </button>
                ) : (
                  <span>{t.assignee ? name(t.assignee) : 'Unassigned'}</span>
                )}
                {manage && active && (
                  <div className="ev-row">
                    <button
                      className="ev-round"
                      aria-label={'Edit ' + t.title}
                      onClick={() => {
                        setError('')
                        edit(t)
                      }}
                    >
                      <PencilSimpleIcon />
                    </button>
                    <button
                      className="ev-round"
                      aria-label={'Delete ' + t.title}
                      onClick={() =>
                        s.confirm('Remove ' + t.title + '?', 'Remove', () =>
                          update(
                            e.tasks.filter((item) => item.id !== t.id),
                            'Removed · ' + t.title,
                            t.id,
                          ),
                        )
                      }
                    >
                      <TrashIcon />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
      {active && missing.length > 0 && (
        <div className="ev-row">
          <strong>{e.cover} ideas</strong>
          {missing.map((title) => (
            <Choice
              key={title}
              value={'+ ' + title}
              selected={false}
              onClick={() => {
                const id = newId()
                update([...e.tasks, { id, title, creator: viewer.id, done: false }], 'Added · ' + title, id)
              }}
            />
          ))}
        </div>
      )}
      {active && current && (
        <Modal title={current.id ? 'Edit item' : 'Add item'} close={() => edit(null)}>
          <form onSubmit={save}>
            <label>
              Item
              <input
                required
                name="title"
                maxLength={96}
                defaultValue={current.title}
                placeholder="Picnic blankets"
              />
            </label>
            <label>
              Assigned to
              <select name="assignee" defaultValue={current.assignee ?? ''}>
                <option value="">Unassigned</option>
                {e.participants.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Due ({viewerZone || 'local time'}, optional)
              <Control
                zone={viewerZone}
                type="datetime-local"
                name="due"
                defaultValue={current.due ? timeInput(current.due, viewerZone) : ''}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="ev-btn" type="submit">
              {current.id ? 'Save changes' : 'Add to checklist'}
            </button>
          </form>
        </Modal>
      )}
    </section>
  )
}

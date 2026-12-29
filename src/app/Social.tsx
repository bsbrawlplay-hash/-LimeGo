import { share, at } from '../paths'
import { Control } from '../components/Controls'
import { useState } from 'react'
import { CheckIcon, UserPlusIcon, LockKeyIcon, PlusIcon } from '@phosphor-icons/react'
import { Avatar } from '../components/Avatar'
import {
  block,
  canJoin,
  connected,
  isFree,
  paired,
  secretMatch,
  toggle,
  visible,
  type Profile,
  type Circle,
  type Drop,
} from '../data/model'
import { displayTime, overlap, windowLabel } from '../time/overlap'
import { parseTime, timeInput } from '../events/calendar'
import { Button, Confirm, Empty, Heading, Modal, Panel, People, Route, Share } from './ui'
import { useApp, useTime } from './context'

const choices = ['Coffee', 'Gaming', 'Walking', 'Dinner', 'Movie', 'Weekend adventure', 'Gym', 'Anything']
export function ProfileRow({ p, children }: { p: Profile; children?: React.ReactNode }) {
  const { db, me } = useApp()
  const free = visible(db, p, me.id, 'now') && isFree(p)
  return (
    <div className="ap-person">
      <Avatar index={p.avatar} size={46} />
      <div>
        <b>{p.name}</b>
        <small>
          {free
            ? p.free!.activity + ' · until ' + displayTime(p.free!.until, me.zone, false)
            : '@' + p.username + (p.bio ? ' · ' + p.bio : '')}
        </small>
      </div>
      <div className="ap-pills">{children}</div>
    </div>
  )
}
export function Friends() {
  const { me, mode, db, update, friends } = useApp()
  const [query, search] = useState(() => new URLSearchParams(location.search).get('user') ?? '')
  const [confirm, ask] = useState<{ id: string; kind: string }>()
  const list = db.profiles.filter(
    (p) =>
      p.id !== me.id &&
      !me.blocked.includes(p.id) &&
      !p.blocked.includes(me.id) &&
      p.username.includes(query.trim().toLowerCase().replace(/^@/, '')),
  )
  const link = (id: string) => db.links.find((l) => paired(me.id, id, l))
  return (
    <>
      <Heading
        label="People"
        action={
          <Share
            title="Invite a friend"
            url={share('/app/friends?user=') + encodeURIComponent(me.username) + '&' + mode + '=1'}
            detail={
              mode === 'cloud'
                ? 'Share your username link.'
                : 'Only local profiles in this workspace can exchange requests.'
            }
          />
        }
      >
        Your friends
      </Heading>
      <div className="ap-columns">
        <Panel>
          <h2>Find your people</h2>
          <input
            type="search"
            aria-label="Search by username"
            placeholder="Search by @username"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {list.map((p) => {
            const row = link(p.id)
            return (
              <ProfileRow key={p.id} p={p}>
                {!row && p.privacy.requests && (
                  <Button
                    onClick={() =>
                      update((d) => {
                        d.links.push({ from: me.id, to: p.id, accepted: false })
                      }, 'Request added')
                    }
                  >
                    <UserPlusIcon />
                    Add
                  </Button>
                )}
                {!row && !p.privacy.requests && <small>Requests off</small>}
                {row?.accepted && mode === 'cloud' && (
                  <Route className="ap-btn ap-lime" to={'/app/inbox?friend=' + p.id}>
                    Message
                  </Route>
                )}
                {row && !row.accepted && (
                  <small>{row.to === me.id ? 'Incoming request' : 'Request sent'}</small>
                )}
                {row?.accepted && (
                  <Button tone="soft" onClick={() => ask({ id: p.id, kind: 'Remove' })}>
                    Remove
                  </Button>
                )}
                {row && !row.accepted && (
                  <>
                    {row.to === me.id && (
                      <Button
                        onClick={() =>
                          update((d) => {
                            d.links.find((l) => paired(me.id, p.id, l))!.accepted = true
                          }, 'You’re friends!')
                        }
                      >
                        Accept
                      </Button>
                    )}
                    <Button
                      tone="soft"
                      onClick={() =>
                        update((d) => {
                          d.links = d.links.filter((l) => !paired(me.id, p.id, l))
                        })
                      }
                    >
                      {row.to === me.id ? 'Decline' : 'Withdraw'}
                    </Button>
                  </>
                )}
                <button className="ap-text" onClick={() => ask({ id: p.id, kind: 'Block' })}>
                  Block
                </button>
              </ProfileRow>
            )
          })}
          {!list.length && (
            <Empty title="Nobody here yet">
              {mode === 'local'
                ? 'Use the profile menu to create another guest on this device, or explore a separate sample crew.'
                : 'Try a different username.'}
            </Empty>
          )}
        </Panel>
        <div className="ap-stack">
          <Panel className="ap-green">
            <h2>{friends.length} friends</h2>
            <p>Bring a group together to pick a time and share ideas.</p>
            <Route to="/app/circles" className="ap-btn ap-lime">
              Open Circles
            </Route>
          </Panel>
          <Route className="ap-text" to="/app/secret-plans">
            Explore Secret Plans →
          </Route>
        </div>
      </div>
      {confirm && (
        <Confirm
          title={confirm.kind + ' this person?'}
          label={confirm.kind}
          close={() => ask(undefined)}
          accept={() =>
            update((d, p) => {
              if (confirm.kind === 'Block') block(d, p, confirm.id)
              else {
                d.links = d.links.filter((l) => !paired(p.id, confirm.id, l))
                d.interests = d.interests.filter((l) => !paired(p.id, confirm.id, l))
              }
            })
          }
        >
          This ends the friendship and any pending secret plans. Existing event history remains.
        </Confirm>
      )}
    </>
  )
}

export function SecretPlans() {
  const { db, me, mode, update, friends, plan } = useApp()
  const [id, choose] = useState(''),
    [activity, set] = useState('Coffee')
  const now = useTime()
  if (mode === 'local')
    return (
      <Panel>
        <h2>
          <LockKeyIcon /> Secret Plans
        </h2>
        <p>
          Only mutual interests are revealed. Explore this with fictional people in the separate sample
          workspace.
        </p>
        <button
          className="ap-text"
          onClick={() => {
            sessionStorage.setItem('fw.mode', 'demo')
            location.assign(at('/app/secret-plans'))
          }}
        >
          Open fictional demo
        </button>
      </Panel>
    )
  const pending = db.interests.filter((r) => r.from === me.id && r.expires > now)
  return (
    <Panel>
      <h2>Secret Plans</h2>
      <p>
        {mode === 'demo' ? 'Fictional demo. Switch sample profiles to reciprocate. ' : ''}Choose an activity
        privately. It takes two matching choices to reveal a plan.
      </p>
      {!me.privacy.secret ? (
        <Route to="/app/settings" className="ap-text">
          Opt in through Settings
        </Route>
      ) : (
        <>
          <div className="ap-fields">
            <label>
              Friend
              <select value={id} onChange={(e) => choose(e.target.value)}>
                <option value="">Choose…</option>
                {friends
                  .filter((p) => p.privacy.secret)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Interest
              <select value={activity} onChange={(e) => set(e.target.value)}>
                {choices.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <Button
            disabled={!id}
            onClick={() =>
              update((d) => {
                d.interests = d.interests.filter((r) => !(r.from === me.id && r.to === id))
                d.interests.push({
                  id: crypto.randomUUID(),
                  from: me.id,
                  to: id,
                  activity,
                  expires: Date.now() + 7 * 86400000,
                })
              }, 'Your choice lasts seven days')
            }
          >
            Save privately
          </Button>
          {pending.map((r) => {
            const p = friends.find((p) => p.id === r.to)
            if (!p) return null
            const match = secretMatch(db, me.id, r.to, now)
            const slot =
              match && visible(db, p, me.id, 'availability')
                ? overlap([me, p], now, now + 7 * 86400000, [me.id, p.id], 2, 60, 1)[0]
                : null
            return (
              <div className={'ap-option' + (match ? ' ap-celebrate' : '')} key={r.id}>
                <b>{match ? 'You and ' + p.name + ' matched · ' + match : p.name + ' · ' + r.activity}</b>
                <small>
                  {slot ? windowLabel(slot, me.zone) : 'Expires ' + displayTime(r.expires, me.zone)}
                </small>
                {match && (
                  <Button
                    onClick={() =>
                      plan({
                        title: match === 'Anything' ? 'Hangout' : match,
                        people: [p.id],
                        when: slot?.start,
                      })
                    }
                  >
                    Create plan
                  </Button>
                )}
                <button
                  className="ap-text"
                  onClick={() =>
                    update((d) => {
                      d.interests = d.interests.filter((x) => x.id !== r.id)
                    })
                  }
                >
                  Cancel interest
                </button>
              </div>
            )
          })}
        </>
      )}
    </Panel>
  )
}
const covers = ['var(--blue)', 'var(--lemon)', 'var(--lime)', 'var(--peach)']
export function Circles() {
  const { me, db, update, friends, plan, mode } = useApp()
  const [edit, set] = useState<Circle>()
  const [remove, ask] = useState<Circle>()
  const circles = db.circles.filter((c) => c.members.includes(me.id) || c.invited.includes(me.id))
  const owned = edit && db.circles.some((c) => c.id === edit.id)
  function start() {
    set({
      id: crypto.randomUUID(),
      owner: me.id,
      members: [me.id],
      invited: [],
      color: covers[0],
      name: '',
      preferences: [],
    })
  }
  return (
    <>
      <Heading
        label="Private groups"
        action={
          <Button onClick={start}>
            <PlusIcon weight="bold" />
            New Circle
          </Button>
        }
      >
        Circles
      </Heading>
      <div className="ap-columns">
        {circles.map((c) => {
          const member = c.members.includes(me.id),
            owner = c.owner === me.id,
            people = db.profiles.filter((p) => c.members.includes(p.id))
          const crew = people.filter((p) => visible(db, p, me.id, 'availability'))
          const next =
            member && crew.length === people.length && crew.length > 1
              ? overlap(crew, Date.now(), Date.now() + 7 * 86400000, c.members, crew.length, 60, 1)[0]
              : undefined
          const memories = db.events.filter(
            (e) => e.status === 'completed' && member && c.members.every((id) => e.rsvp[id] === 'going'),
          )
          const upcoming = db.events.filter(
            (e) =>
              e.status === 'upcoming' &&
              member &&
              c.members.every((id) => e.participants.some((p) => p.id === id)),
          )
          return (
            <Panel key={c.id}>
              <div className="ap-circle-art" style={{ background: c.color }}>
                <div className="portrait-stack">
                  {people.map((p) => (
                    <Avatar key={p.id} index={p.avatar} />
                  ))}
                </div>
                <h2>{c.name}</h2>
              </div>
              {member ? (
                <>
                  <p>{people.map((p) => p.name).join(' · ')} · Members only</p>
                  {c.preferences.length > 0 && <small>{c.preferences.join(' · ')}</small>}
                  <p>
                    {next
                      ? 'Together · ' + windowLabel(next, me.zone)
                      : 'No full-group window shared this week.'}
                  </p>
                  <div className="ap-actions">
                    <Button onClick={() => plan({ people: c.members, when: next?.start })}>
                      Plan together
                    </Button>
                    {mode === 'cloud' && (
                      <Route className="ap-text" to={'/app/inbox?circle=' + c.id}>
                        Circle chat
                      </Route>
                    )}
                    <Route className="ap-text" to={'/app/calendar?circle=' + c.id}>
                      Calendar
                    </Route>
                    <Route className="ap-text" to={'/app/bucket-list?circle=' + c.id}>
                      Bucket lists
                    </Route>
                  </div>
                  {memories.slice(0, 3).map((e) => (
                    <Route key={e.id} className="ap-text" to={'/event/' + e.id + '?tab=memories'}>
                      Memory · {e.title}
                    </Route>
                  ))}
                  {upcoming.map((e) => (
                    <Route className="ap-text" key={e.id} to={'/event/' + e.id}>
                      {e.title} · {displayTime(e.start, me.zone)}
                    </Route>
                  ))}
                  <div className="ap-row">
                    <small>{owner ? 'Owner' : c.admins?.includes(me.id) ? 'Admin' : 'Member'}</small>
                    {(owner || c.admins?.includes(me.id)) && (
                      <Button tone="soft" onClick={() => set(c)}>
                        Manage · {c.invited.length} invited
                      </Button>
                    )}
                    <button className="ap-text" onClick={() => ask(c)}>
                      {owner ? 'Delete Circle' : 'Leave Circle'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p>You’re invited to this private Circle.</p>
                  <div className="ap-actions">
                    {['Join', 'Decline'].map((label) => (
                      <Button
                        key={label}
                        tone={label === 'Join' ? 'lime' : 'soft'}
                        onClick={() =>
                          update((d) => {
                            const group = d.circles.find((v) => v.id === c.id)!
                            group.invited = group.invited.filter((id) => id !== me.id)
                            if (label === 'Join') group.members.push(me.id)
                          })
                        }
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                </>
              )}
            </Panel>
          )
        })}
        {!circles.length && (
          <Panel className="ap-lemon">
            <Empty
              title="A place for your crew"
              action={
                <Button tone="ink" onClick={start}>
                  Create a Circle
                </Button>
              }
            >
              Invite a few friends, choose shared interests and compare free time.
            </Empty>
          </Panel>
        )}
      </div>
      {edit && (
        <Modal title={owned ? 'Manage Circle' : 'New Circle'} close={() => set(undefined)}>
          <label>
            Name
            <input
              value={edit.name}
              maxLength={42}
              placeholder="The Weekend Crew"
              onChange={(e) => set({ ...edit, name: e.target.value })}
            />
          </label>
          <div className="ap-pills">
            {covers.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-label={'Cover ' + (i + 1)}
                style={{ background: c, color: 'var(--forest)', minWidth: 48 }}
                aria-pressed={c === edit.color}
                onClick={() => set({ ...edit, color: c })}
              >
                {edit.color === c ? <CheckIcon /> : ''}
              </button>
            ))}
          </div>
          <b>Favorite activities</b>
          <div className="ap-pills">
            {choices.map((tag) => (
              <button
                key={tag}
                aria-pressed={edit.preferences.includes(tag)}
                onClick={() => set({ ...edit, preferences: toggle(edit.preferences, tag) })}
              >
                {tag}
              </button>
            ))}
          </div>
          {edit.owner === me.id && (
            <>
              <b>Invite friends</b>
              <People
                people={friends.filter((p) => p.privacy.circles && !edit.members.includes(p.id))}
                selected={edit.invited}
                onChange={(invited) => set({ ...edit, invited })}
              />
              {!friends.length && <p>Add friends first, or create a private Circle for later.</p>}
              {db.profiles
                .filter((p) => p.id !== me.id && edit.members.includes(p.id))
                .map((p) => (
                  <ProfileRow key={p.id} p={p}>
                    <Button
                      tone="soft"
                      onClick={() =>
                        set({
                          ...edit,
                          admins: edit.admins?.filter((id) => id !== p.id),
                          members: edit.members.filter((id) => id !== p.id),
                        })
                      }
                    >
                      Remove
                    </Button>
                    <Button
                      tone="soft"
                      onClick={() => set({ ...edit, admins: toggle(edit.admins ?? [], p.id) })}
                    >
                      {edit.admins?.includes(p.id) ? 'Remove admin' : 'Make admin'}
                    </Button>
                  </ProfileRow>
                ))}
            </>
          )}
          <Button
            disabled={!edit.name.trim()}
            onClick={() => {
              update((d) => {
                d.circles = [edit, ...d.circles.filter((c) => c.id !== edit.id)]
              }, 'Circle saved')
              set(undefined)
            }}
          >
            Save Circle
          </Button>
        </Modal>
      )}
      {remove && (
        <Confirm
          title="Leave this group?"
          close={() => ask(undefined)}
          accept={() =>
            update((d) => {
              if (remove.owner === me.id) {
                d.circles = d.circles.filter((c) => c.id !== remove.id)
                d.buckets = d.buckets.filter((b) => b.circle !== remove.id)
              } else {
                const c = d.circles.find((c) => c.id === remove.id)!
                c.members = c.members.filter((id) => id !== me.id)
              }
            })
          }
        >
          Leaving changes access to shared lists. Deleting a Circle also removes its lists.
        </Confirm>
      )}
    </>
  )
}
export function FreePicker({ close }: { close: () => void }) {
  const { me, update, mode } = useApp(),
    [audience, shareWith] = useState(me.privacy.now),
    [note, write] = useState(''),
    [choice, set] = useState(me.free?.activity ?? 'Coffee'),
    [length, select] = useState('60'),
    [custom, change] = useState(''),
    [problem, fail] = useState('')
  function start() {
    try {
      const until =
        length === 'until'
          ? parseTime(custom, me.zone)
          : Date.now() + Number(length === 'custom' ? custom : length) * 60000
      if (!(until > Date.now() && until <= Date.now() + 86400000))
        throw Error('Choose a time in the next 24 hours.')
      update(
        (_, p) => {
          p.privacy.now = audience
          p.free = {
            activity: (choice.split(' · ')[0] + (note.trim() ? ' · ' + note.trim() : '')).slice(0, 140),
            until,
            ...(mode === 'cloud' && length !== 'until'
              ? { minutes: Number(length === 'custom' ? custom : length) }
              : {}),
          }
        },
        'Free until ' + displayTime(until, me.zone, false),
      )
      close()
    } catch (e) {
      fail((e as Error).message)
    }
  }
  return (
    <Modal title="I’m free for…" close={close}>
      <div className="ap-pills">
        {choices.map((c) => (
          <button key={c} aria-pressed={choice === c} onClick={() => set(c)}>
            {c}
          </button>
        ))}
      </div>
      <label>
        Duration
        <select
          value={length}
          onChange={(e) => {
            select(e.target.value)
            change('')
          }}
        >
          {[30, 60, 120, 180].map((n) => (
            <option value={n} key={n}>
              {n} min
            </option>
          ))}
          <option value="custom">Custom minutes</option>
          <option value="until">Until a time</option>
        </select>
      </label>
      {['custom', 'until'].includes(length) && (
        <label>
          {length === 'until' ? me.zone : 'Minutes'}
          <Control
            zone={me.zone}
            value={custom}
            type={length === 'until' ? 'datetime-local' : 'number'}
            onChange={(e) => change(e.target.value)}
          />
        </label>
      )}
      <label>
        Short status
        <input
          maxLength={90}
          value={note}
          onChange={(e) => write(e.target.value)}
          placeholder="Near campus until lunch"
        />
      </label>
      <label>
        Visible to
        <select value={audience} onChange={(e) => shareWith(e.target.value as typeof audience)}>
          {['Only me', 'Friends', 'Selected', 'Circles'].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      {(audience === 'Selected' || audience === 'Circles') && (
        <small>Uses your selection in Settings & privacy.</small>
      )}
      {problem && <p role="alert">{problem}</p>}
      <div className="ap-actions">
        <Button onClick={start}>{isFree(me) ? 'Update status' : 'I’m Free'}</Button>
        {isFree(me) && (
          <Button
            tone="soft"
            onClick={() => {
              update((_, p) => {
                delete p.free
              })
              close()
            }}
          >
            End status
          </Button>
        )}
      </div>
    </Modal>
  )
}
export function DropIns() {
  const { db, me, plan, update, friends } = useApp(),
    now = useTime(1000)
  const [open, show] = useState(false),
    [invited, invite] = useState<string[]>([]),
    [problem, fail] = useState('')
  const [cancel, ask] = useState('')
  const live = db.drops.filter((d) => d.owner === me.id || d.invited.includes(me.id))
  const [when, setWhen] = useState(() => timeInput(Date.now() + 31 * 60000, me.zone))
  return (
    <Panel>
      <div className="ap-row">
        <h2>Drop-In</h2>
        <Button onClick={() => show(true)}>Invite friends</Button>
      </div>
      {!live.length && <p>Make a spontaneous invitation. Only the friends you choose can join.</p>}
      {live.map((d) => {
        const host = d.owner === me.id,
          joined = d.joined.includes(me.id),
          remaining = Math.ceil((Math.min(d.start, d.expires) - now) / 1000)
        return (
          <div className="ap-option" key={d.id}>
            <b>{d.title}</b>
            <small>
              {db.profiles.find((p) => p.id === d.owner)?.name} · {d.activity} ·{' '}
              {displayTime(d.start, me.zone)} · {d.area || 'Area private'} · Est. ${d.budget} each
            </small>
            <p>
              {remaining > 0
                ? Math.floor(remaining / 60) +
                  'm ' +
                  (remaining % 60) +
                  's left · ' +
                  (d.capacity - d.joined.length) +
                  ' spots'
                : 'Expired'}
            </p>
            {host ? (
              <>
                {remaining > 0 && (
                  <Button
                    onClick={() =>
                      plan({
                        title: d.title,
                        fromDrop: d.id,
                        when: d.start,
                        people: d.joined,
                        location: d.area,
                        budget: d.budget * (d.joined.length + 1),
                      })
                    }
                  >
                    Confirm as event
                  </Button>
                )}
                <Button tone="soft" onClick={() => ask(d.id)}>
                  {remaining > 0 ? 'Cancel' : 'Remove'}
                </Button>
              </>
            ) : (
              remaining > 0 && (
                <Button
                  disabled={!joined && !canJoin(d, me.id, now)}
                  onClick={() =>
                    update((data) => {
                      const drop = data.drops.find((x) => x.id === d.id)!
                      if (joined || canJoin(drop, me.id, Date.now())) drop.joined = toggle(drop.joined, me.id)
                    })
                  }
                >
                  {joined ? 'Leave' : 'I’m in!'}
                </Button>
              )
            )}
          </div>
        )
      })}
      {cancel && (
        <Confirm
          title="Remove invitation?"
          close={() => ask('')}
          accept={() =>
            update((d) => {
              d.drops = d.drops.filter((v) => v.id !== cancel)
            })
          }
        >
          This removes the invitation for everyone.
        </Confirm>
      )}
      {open && (
        <Modal title="Drop-In invite" close={() => show(false)}>
          <form
            className="ap-form"
            onSubmit={(e) => {
              e.preventDefault()
              const fields = new FormData(e.currentTarget)
              const value = (key: string) => String(fields.get(key) ?? '').trim()
              try {
                const start = parseTime(when, me.zone)
                if (start <= Date.now() || !invited.length || !value('title'))
                  throw Error('Enter a title, future time and at least one recipient.')
                const drop: Drop = {
                  id: crypto.randomUUID(),
                  title: value('title'),
                  activity: value('activity'),
                  area: value('area'),
                  budget: +value('budget'),
                  capacity: +value('capacity'),
                  start,
                  expires: Math.min(start, Date.now() + Number(value('expires')) * 60000),
                  owner: me.id,
                  joined: [],
                  invited,
                }
                update((d) => {
                  d.drops.unshift(drop)
                }, 'Invitation created')
                invite([])
                show(false)
              } catch (e) {
                fail((e as Error).message)
              }
            }}
          >
            <label>
              What’s happening?
              <input name="title" placeholder="Coffee & walk" required maxLength={65} />
            </label>
            <div className="ap-fields">
              <label>
                Activity
                <select name="activity">
                  {choices.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Start · {me.zone}
                <Control
                  zone={me.zone}
                  required
                  type="datetime-local"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                />
              </label>
            </div>
            {me.privacy.location ? (
              <label>
                Meeting area
                <input name="area" maxLength={90} placeholder="Neighborhood only" />
              </label>
            ) : (
              <small>Area sharing is off in Settings.</small>
            )}
            <div className="ap-fields">
              <label>
                Est. USD each
                <Control
                  zone={me.zone}
                  name="budget"
                  type="number"
                  min="0"
                  max="10000"
                  defaultValue={10}
                  required
                />
              </label>
              <label>
                Open spots
                <Control
                  zone={me.zone}
                  required
                  name="capacity"
                  type="number"
                  min="1"
                  max="99"
                  defaultValue={2}
                />
              </label>
              <label>
                Expires in
                <select name="expires">
                  {[15, 30, 60, 120, 180, 360].map((n) => (
                    <option value={n} key={n}>
                      {n} min
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <b>Only these friends</b>
            <People people={friends} selected={invited} onChange={invite} />
            {db.circles
              .filter((c) => c.members.includes(me.id))
              .map((c) => (
                <Button
                  key={c.id}
                  tone="soft"
                  onClick={() => invite(c.members.filter((id) => connected(db, me.id, id)))}
                >
                  Select {c.name}
                </Button>
              ))}
            {!friends.length && (
              <Route to="/app/friends" className="ap-text">
                Add friends first
              </Route>
            )}
            {problem && <p role="alert">{problem}</p>}
            <Button type="submit" disabled={!invited.length}>
              Create invitation
            </Button>
          </form>
        </Modal>
      )}
    </Panel>
  )
}

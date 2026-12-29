import { lazy, useState } from 'react'
import { useApp } from './context'
import { useLocalModel, type LocalWebLLM } from './LocalModel'
import { People, Route } from './ui'
import { Discover, Roulette, VibeMatch, type DiscoveryProps } from '../discovery'
import type { Activity } from '../discovery/catalog'
import { toggle, type Profile, type Workspace } from '../data/model'
import { local, windowLabel, type WindowMatch } from '../time/overlap'

const GroupWheel = lazy(() => import('./GroupWheel'))
const GroupVibes = lazy(() => import('./GroupVibes'))
const personal = (db: Workspace, user: string) =>
  db.buckets.find((b) => b.owner === user && !b.circle && !b.friends.length)
export function collect(db: Workspace, p: Profile, a: Activity) {
  let b = personal(db, p.id)
  if (!b) {
    b = { id: crypto.randomUUID(), title: 'Someday soon', owner: p.id, friends: [], items: [] }
    db.buckets.push(b)
  }
  if (!b.items.some((w) => w.activityId === a.id))
    b.items.push({
      id: crypto.randomUUID(),
      title: a.title,
      activityId: a.id,
      notes: '',
      votes: [],
      done: false,
    })
}
function readWindow(user: string) {
  if (!new URLSearchParams(location.search).has('window')) return
  try {
    const w = JSON.parse(sessionStorage.getItem('fw.window') ?? 'null')
    if (w?.user === user && w.end > w.start && w.start > Date.now() && Array.isArray(w.ids))
      return w as WindowMatch
  } catch {
    /* Ignore old links without a usable selection. */
  }
}
export function Ideas({ webLLM }: { webLLM?: LocalWebLLM }) {
  const { me, mode, path, friends, db, plan, update } = useApp()
  const canSync = mode === 'cloud' && path === '/app/vibe-match'
  const [shared, setShared] = useState(() => canSync && new URLSearchParams(location.search).has('round'))
  const [match] = useState(() => readWindow(me.id))
  const [invited, invite] = useState<string[]>([])
  const people = friends.filter((f) => (match?.ids ?? invited).includes(f.id))
  const group = [me, ...people]
  const hour = match ? local(match.start, me.zone).slot / 4 : 0
  const timeOfDay =
    hour < 6 || hour >= 22 ? 'Night' : hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
  const model = useLocalModel(path === '/app/ask-limy', webLLM)
  const props: DiscoveryProps = {
    userName: me.name,
    ...model,
    app: true,
    storageKey: mode + ':' + me.id,
    participants: people.length || match ? group : undefined,
    memberPreferences: group.map((p) => p.preferences),
    categories: me.preferences,
    budget: me.budget,
    previous: db.events
      .filter((e) => e.status === 'completed' && e.rsvp[me.id] === 'going')
      .map((e) => e.activityId ?? ''),
    rejected: me.rejected,
    saved: me.saved,
    bucket: personal(db, me.id)?.items.map((w) => w.activityId ?? ''),
    ...(match
      ? {
          windowLabel: windowLabel(match, me.zone),
          minutes: (match.end - match.start) / 60000,
          timeOfDay: timeOfDay as 'Morning' | 'Afternoon' | 'Evening' | 'Night',
        }
      : {}),
    onSave: (a) =>
      update(
        (_, p) => {
          p.saved = toggle(p.saved, a.id)
        },
        me.saved.includes(a.id) ? 'Removed from saved ideas' : 'Idea saved',
      ),
    onBucket: (a) => update((d, p) => collect(d, p, a), 'Added to your personal bucket list'),
    onReject: (a) =>
      update((_, p) => {
        if (!p.rejected.includes(a.id)) p.rejected.push(a.id)
      }, 'Idea hidden · Restore in Settings'),
    onPlan: (a) => plan({ activityId: a.id, when: match?.start, people: people.map((p) => p.id) }),
  }
  return (
    <>
      {match ? (
        <div className="ap-row">
          <b>
            {windowLabel(match, me.zone)} · {group.map((p) => p.name).join(', ')}
          </b>
          <Route className="ap-text" to="/app/calendar">
            Change time
          </Route>
        </div>
      ) : (
        friends.length > 0 && (
          <details className="ap-group">
            <summary>Choose friends · {people.length} selected</summary>
            <People people={friends} selected={invited} onChange={invite} />
          </details>
        )
      )}
      {canSync && (
        <div className="ap-pills">
          <button aria-pressed={!shared} onClick={() => setShared(false)}>
            Pass this device
          </button>
          <button aria-pressed={shared} onClick={() => setShared(true)}>
            Across devices · Invitations
          </button>
        </div>
      )}
      {canSync && shared ? (
        <GroupVibes props={props} match={match} />
      ) : path === '/app/vibe-match' ? (
        <VibeMatch {...props} />
      ) : path === '/app/roulette' ? (
        mode === 'cloud' ? (
          <GroupWheel options={props} people={people.map((p) => p.id)} />
        ) : (
          <Roulette {...props} />
        )
      ) : (
        <Discover {...props} />
      )}
    </>
  )
}

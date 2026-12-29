import { share } from '../paths'
import { useCallback, useEffect, useRef, useState } from 'react'
import { VibeMatch, type DiscoveryProps } from '../discovery'
import { recommend } from '../discovery/engine'
import { activities } from '../discovery/catalog'
import { displayTime, windowLabel, type WindowMatch } from '../time/overlap'
import { useApp } from './context'
import { Button, Confirm, Panel, Share } from './ui'
import { castSession, closeSession, listSessions, openSession, type GroupRound } from '../data/remoteVibes'

export default function GroupVibes({ props, match }: { props: DiscoveryProps; match?: WindowMatch }) {
  const { me, db, plan, notify, update } = useApp()
  const [rounds, setRounds] = useState<GroupRound[]>(),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  const [id, select] = useState(() => new URLSearchParams(location.search).get('round') ?? '')
  const [cancel, ask] = useState(false)
  const generation = useRef(0)
  const refresh = useCallback(async () => {
    const tick = ++generation.current
    try {
      const data = await listSessions()
      if (tick === generation.current) {
        setRounds(data)
        fail('')
      }
    } catch (e) {
      if (tick === generation.current) fail((e as Error).message)
    }
  }, [])
  useEffect(() => {
    void refresh()
    const poll = () => {
      if (!document.hidden) void refresh()
    }
    const timer = window.setInterval(poll, 15000)
    document.addEventListener('visibilitychange', poll)
    return () => {
      generation.current++
      clearInterval(timer)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [refresh, db.revision])
  const active = rounds?.find((r) => r.id === id)
  const members =
    active?.members.map(
      (k) => db.profiles.find((p) => p.id === k) ?? { id: k, name: 'Invited guest', avatar: 0 },
    ) ?? []
  const group = props.participants?.map((p) => p.id) ?? []
  const ideas = recommend({
    minPeople: group.length,
    maxPeople: group.length,
    budget: props.budget,
    minutes: props.minutes,
    time: props.timeOfDay,
    preferred: props.categories,
    memberPreferences: props.memberPreferences,
    previous: props.previous,
    exclude: props.rejected,
  })
    .slice(0, 5)
    .map(({ activity }) => activity.id)
  const seen = useRef(new Set<string>())
  useEffect(() => {
    if (
      !active?.totals ||
      seen.current.has(active.id) ||
      !active.totals.some((s) => s.interested === active.members.length)
    )
      return
    seen.current.add(active.id)
    if (me.vibes === 0)
      update((_, p) => {
        p.vibes = 1
      }, 'It’s a match!')
  }, [active, me.vibes, update])
  function choose(key: string) {
    select(key)
    const url = new URL(location.href)
    if (key) url.searchParams.set('round', key)
    else url.searchParams.delete('round')
    history.replaceState(null, '', url)
  }
  async function action(fn: () => Promise<void>) {
    if (busy) return
    wait(true)
    fail('')
    generation.current++
    try {
      await fn()
      await refresh()
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  const slot =
    active?.start && active.end ? { start: active.start, end: active.end, ids: active.members } : undefined
  const details = slot ? windowLabel(slot, me.zone) : 'Pick a time with the group'
  return (
    <>
      <Panel>
        <div className="ap-row">
          <h2>{active ? 'Shared round' : 'Play across devices'}</h2>
          <Button tone="soft" disabled={busy} onClick={() => void refresh()}>
            Refresh
          </Button>
        </div>
        {error && <p role="alert">{error}</p>}
        {!rounds && !error && <p role="status">Checking invitations…</p>}
        {active ? (
          <>
            <p>
              {members.map((p) => p.name).join(' · ')} — {details}
            </p>
            <div className="ap-actions">
              <Button tone="soft" onClick={() => choose('')}>
                All rounds
              </Button>
              {!active.totals && (
                <>
                  <Share
                    title="Share this round"
                    url={share('/app/vibe-match?cloud=1&round=') + active.id}
                    detail="Only the selected accounts can vote with this link."
                  />
                  <button className="ap-text" onClick={() => ask(true)}>
                    Cancel round
                  </button>
                </>
              )}
            </div>
            {!active.totals && active.voted.includes(me.id) && (
              <b role="status">
                Vote received · {active.voted.length} of {members.length} players have voted
              </b>
            )}
          </>
        ) : (
          rounds && (
            <>
              {id && <p>That round is unavailable. Check your invitation or ask the host.</p>}
              <p>
                Choose up to 11 friends above. They’ll find the invitation here when they open Vibe Match.
                Everyone votes independently.
              </p>
              <Button
                disabled={busy || !ideas.length || group.length < 2 || group.length > 12}
                onClick={() =>
                  void action(async () => choose(await openSession(group, ideas, match?.start, match?.end)))
                }
              >
                Invite friends to vote
              </Button>
              {group.length >= 2 && !ideas.length && (
                <small>Try a different budget or time to include the whole group.</small>
              )}
              {rounds.map((r) => (
                <div className="ap-row ap-option" key={r.id}>
                  <div>
                    <b>
                      {db.profiles.find((p) => p.id === r.owner)?.name ?? 'Friend'} ·{' '}
                      {displayTime(r.created, me.zone)}
                    </b>
                    <small>
                      {r.voted.length} of {r.members.length} voted
                    </small>
                  </div>
                  <Button tone="soft" onClick={() => choose(r.id)}>
                    {r.totals ? 'View picks' : r.voted.includes(me.id) ? 'View round' : 'Vote'}
                  </Button>
                </div>
              ))}
            </>
          )
        )}
        <small>
          Only group totals are shown after everyone submits. In small groups, people may be able to infer one
          another’s choices.
        </small>
      </Panel>
      {active &&
        (active.totals || !active.voted.includes(me.id)) &&
        (active.deck.some((id) => !activities.some((a) => a.id === id)) ? (
          <p>Refresh to open this edition of the activity catalog.</p>
        ) : (
          <VibeMatch
            {...props}
            participants={members}
            canPlan={active.owner === me.id}
            windowLabel={details}
            onPlan={(a) => {
              if (active.owner === me.id)
                plan({ activityId: a.id, when: active.start, people: active.members })
              else notify('Ask the host to create a plan for everyone.')
            }}
            shared={{
              id: active.id,
              deck: active.deck,
              viewer: me.id,
              voted: active.voted.length,
              busy,
              totals: active.totals,
              submit: (votes) => void action(() => castSession(active.id, votes)),
            }}
          />
        ))}
      {cancel && active && (
        <Confirm
          title="Cancel the entire round?"
          close={() => ask(false)}
          label="Cancel round"
          accept={() =>
            void action(async () => {
              await closeSession(active.id)
              choose('')
            })
          }
        >
          This ends the vote for all participants. No partial scores will be shown.
        </Confirm>
      )}
    </>
  )
}

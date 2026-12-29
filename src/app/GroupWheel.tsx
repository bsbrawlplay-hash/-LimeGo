import { useEffect, useState } from 'react'
import { Roulette, WheelPanel } from '../discovery/Roulette'
import { activities, type Activity } from '../discovery/catalog'
import { wheelTarget, type DiscoveryProps } from '../discovery/engine'
import { social } from '../data/cloud'
import { go, useApp } from './context'
import { Button, Panel } from './ui'

export default function GroupWheel({ options, people }: { options: DiscoveryProps; people: string[] }) {
  const { db, me, notify, plan } = useApp()
  const [busy, wait] = useState(false)
  const [rotation, rotate] = useState(0),
    [rolling, spin] = useState(false)
  const [chosen, choose] = useState(new URLSearchParams(location.search).get('wheel'))
  const room = db.wheels?.find((w) => w.id === chosen)
  const items = room?.deck.flatMap((id) => activities.filter((a) => a.id === id)) ?? []
  const result = room?.winner != null ? items[room.winner] : undefined
  const host = room?.host === me.id
  useEffect(() => {
    if (!room?.starts || room.winner === null) {
      spin(false)
      rotate(0)
      return
    }
    const delay = room.starts - Date.now()
    const winner = room.winner
    const finish = delay + 2900
    spin(finish > 0)
    const start = setTimeout(
      () => rotate((r) => wheelTarget(r, winner, room.deck.length)),
      Math.max(0, delay),
    )
    const end = setTimeout(() => spin(false), Math.max(0, finish))
    return () => {
      clearTimeout(start)
      clearTimeout(end)
    }
  }, [room?.id, room?.turn])
  async function act(deck?: Activity[]) {
    if (busy) return
    wait(true)
    try {
      const id = await social<string>(
        deck ? 'wheel' : 'spin',
        deck
          ? { people: [me.id, ...people], deck: deck.map((a) => a.id) }
          : { id: room?.id, turn: room?.turn },
      )
      if (deck) {
        choose(id)
        go('/app/roulette?wheel=' + id)
      }
    } catch (e) {
      notify((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <Panel>
        <h2>Shared wheels</h2>
        <p>
          Choose up to 11 friends above, then share a wheel with 2–8 ideas. Everyone gets the same result.
          Wheels stay open for 24 hours.
        </p>
        <div className="ap-actions">
          {db.wheels?.map((w) => (
            <Button
              tone={w.id === chosen ? 'lime' : 'soft'}
              key={w.id}
              onClick={() => {
                choose(w.id)
                go('/app/roulette?wheel=' + w.id)
              }}
            >
              {db.profiles.find((p) => p.id === w.host)?.name} · {w.people.length} players ·{' '}
              {new Date(w.created).toLocaleTimeString()}
            </Button>
          ))}
        </div>
        {room && (
          <>
            <p>
              {db.profiles
                .filter((p) => room.people.includes(p.id))
                .map((p) => p.name)
                .join(' · ')}
            </p>
            <div className="ds-machine ds-app" style={{ maxWidth: 500, margin: 'auto' }}>
              <WheelPanel
                items={items}
                rotation={rotation}
                spinning={rolling}
                disabled={!host || busy}
                onSpin={() => void act()}
              />
            </div>
            <h3 aria-live="polite">
              {rolling
                ? 'Spinning…'
                : (result?.title ?? (host ? 'Tap Spin to start' : 'Waiting for the host'))}
            </h3>
            <div className="ap-actions">
              {result && !rolling && (
                <Button onClick={() => plan({ people: room.people, activityId: result.id })}>
                  Create plan
                </Button>
              )}
              <button
                className="ap-text"
                onClick={() => {
                  choose(null)
                  go('/app/roulette')
                }}
              >
                Back to my wheel
              </button>
            </div>
          </>
        )}
      </Panel>
      {!room && (
        <Roulette
          {...options}
          shareWheel={
            people.length > 0 && people.length <= 11 && !busy ? (deck) => void act(deck) : undefined
          }
        />
      )}
    </>
  )
}

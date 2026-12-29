import { useEffect, useRef, useState } from 'react'
import { Avatar, friendNames } from '../components/Avatar'
import { Brand } from '../components/Brand'
import { client } from '../data/cloud'
import { emptyWorkspace, profile, type QuickRoom } from '../data/model'
import { useTime } from '../app/context'
import { Button, Panel } from '../app/ui'
import { RoomGrid } from './Rooms'
import { at } from '../paths'

type Reply = { room: QuickRoom; actor: string; credential?: string; confirmed?: boolean; name?: string }
export function GuestAccess({ id, back }: { id: string; back: () => void }) {
  const key = 'limego.guest.' + id
  const [result, set] = useState<Reply>(),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const [avatar, pick] = useState(0)
  const pending = useRef(false),
    generation = useRef(0)
  const now = useTime(10000)
  async function sync(ballot?: object, leave = false) {
    if (pending.current) return
    const request = ++generation.current
    if (ballot) {
      pending.current = true
      wait(true)
    }
    const credential = localStorage.getItem(key)
    try {
      const { data, error } = await client().rpc('fw_guest', {
        rid: id,
        credential,
        ticket: credential ? null : new URLSearchParams(location.search).get('invite'),
        ballot,
      })
      if (request !== generation.current) return
      if (error) {
        if (error.code === '42501') {
          if (!ballot) {
            set(undefined)
            localStorage.removeItem(key)
          }
          throw Error('Check your invitation. The host may have closed voting or removed your access.')
        }
        throw Error('Unable to sync this room. Try again shortly.')
      }
      fail('')
      if (leave) {
        localStorage.removeItem(key)
        location.assign(at('/'))
        return
      }
      if (data.credential) localStorage.setItem(key, data.credential)
      set(data)
    } catch (e) {
      fail((e as Error).message)
    } finally {
      if (ballot) {
        pending.current = false
        wait(false)
      }
    }
  }
  useEffect(() => {
    const poll = () => {
      if (!document.hidden && localStorage.getItem(key)) void sync()
    }
    poll()
    const timer = setInterval(poll, 10000)
    document.addEventListener('visibilitychange', poll)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', poll)
      generation.current++
    }
  }, [key])
  const room = result?.room
  const member = room?.members.find((m) => m.id === result?.actor)
  const guest =
    member &&
    profile(
      member.name,
      '',
      member.avatar,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      'Evenings',
      member.id,
    )
  return (
    <div className="fw-platform">
      <main className="ap-content" style={{ maxWidth: 1040, margin: 'auto', padding: '32px 5%' }}>
        <Brand />
        {error && <p role="alert">{error}</p>}
        {busy && <small role="status">Saving…</small>}
        {result?.confirmed ? (
          <Panel>
            <h2>{result.name} is confirmed!</h2>
            <p>Ask the organizer for the final details. Private event data stays with invited accounts.</p>
          </Panel>
        ) : room && guest ? (
          <div inert={busy}>
            <RoomGrid
              room={room}
              now={now}
              guest
              app={{
                me: guest,
                mode: 'cloud',
                plan: () => {},
                update: (edit) => {
                  const next = structuredClone(room)
                  edit({ ...emptyWorkspace(), rooms: [next] }, guest)
                  const mine = next.members.find((m) => m.id === guest.id)
                  void sync(mine ? { hours: mine.hours, vote: mine.vote } : { leave: true }, !mine)
                },
              }}
            />
            <small>Guest session · Updates every 10 seconds while this page is open.</small>
          </div>
        ) : (
          <Panel>
            <h2>Join as a guest</h2>
            <p>Share your name, avatar, availability and vote with this room only.</p>
            <form
              className="ap-form"
              onSubmit={(e) => {
                e.preventDefault()
                void sync({ name: new FormData(e.currentTarget).get('name'), avatar })
              }}
            >
              <div className="ap-avatar-picker">
                {friendNames.map((n, i) => (
                  <button
                    type="button"
                    key={n}
                    aria-pressed={i === avatar}
                    aria-label={'Avatar ' + (i + 1)}
                    onClick={() => pick(i)}
                  >
                    <Avatar index={i} size={48} />
                  </button>
                ))}
              </div>
              <label>
                Display name
                <input name="name" required maxLength={35} pattern=".*\S.*" />
              </label>
              <Button type="submit" disabled={busy}>
                Join room
              </Button>
              <button type="button" className="ap-text" onClick={back}>
                Use a LimeGo account
              </button>
            </form>
          </Panel>
        )}
      </main>
    </div>
  )
}

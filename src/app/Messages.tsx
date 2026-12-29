import { useEffect, useRef, useState } from 'react'
import { social } from '../data/cloud'
import { go, useApp } from './context'
import { Button, Panel, Route } from './ui'

type Note = { id: string; author: string; body: string; sent: string; edited: boolean }
export default function Messages() {
  const { db, me, friends, notify } = useApp()
  const params = new URLSearchParams(location.search)
  const circle = params.has('circle')
  const target = params.get(circle ? 'circle' : 'friend')
  const name = circle
    ? db.circles.find((c) => c.id === target && c.members.includes(me.id))?.name
    : friends.find((p) => p.id === target)?.name
  const [items, display] = useState<Note[]>([]),
    [older, paginate] = useState(false)
  const [body, type] = useState(''),
    [edit, modify] = useState(''),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  const generation = useRef(0)
  const request = useRef(crypto.randomUUID())
  const input = useRef<HTMLInputElement>(null)
  const alerts = db.alerts ?? []
  const thread = '/app/inbox?' + (circle ? 'circle' : 'friend') + '=' + target
  async function load(before?: string) {
    const stamp = ++generation.current
    try {
      const notes = await social<Note[]>('history', { circle, target, before })
      if (generation.current !== stamp) return
      display((old) => (before ? [...notes, ...old] : notes))
      paginate(notes.length === 40)
      fail('')
    } catch (e) {
      fail((e as Error).message)
    }
  }
  async function read(id?: string) {
    try {
      await social('read', id ? { id } : { all: true })
    } catch (e) {
      notify((e as Error).message)
    }
  }
  useEffect(() => {
    if (!name) return
    void load()
    const alert = alerts.find((n) => !n.opened && n.path === thread)
    if (alert && !document.hidden) void read(alert.id)
    return () => {
      generation.current++
    }
  }, [db.revision, name])
  async function send(remove?: string) {
    if (busy || (!remove && !body.trim())) return
    wait(true)
    try {
      await social(remove ? 'remove' : edit ? 'edit' : 'send', {
        circle,
        target,
        body,
        id: remove || edit || request.current,
      })
      if (!remove) {
        type('')
        modify('')
        request.current = crypto.randomUUID()
      }
      await load()
    } catch (e) {
      fail((e as Error).message + ' Try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <>
      {name && (
        <Panel>
          <div className="ap-row">
            <h2>{name}</h2>
            <Route className="ap-text" to="/app/inbox">
              Close chat
            </Route>
          </div>
          {older && (
            <button className="ap-text" onClick={() => void load(items[0]?.sent)}>
              Earlier messages
            </button>
          )}
          <div
            aria-live="polite"
            className="ap-stack"
            style={{ maxHeight: '45vh', overflowY: 'auto', display: 'flex', flexDirection: 'column-reverse' }}
          >
            {[...items].reverse().map((m) => (
              <div
                key={m.id}
                className="ap-option"
                style={{
                  overflowWrap: 'anywhere',
                  flexShrink: 0,
                  alignSelf: m.author === me.id ? 'end' : 'start',
                  background: m.author === me.id ? 'var(--lime)' : 'var(--cream)',
                  maxWidth: '90%',
                }}
              >
                <small>
                  {db.profiles.find((p) => p.id === m.author)?.name} · {new Date(m.sent).toLocaleString()}{' '}
                  {m.edited ? '· Edited' : ''}
                </small>
                <p>{m.body}</p>
                {m.author === me.id && (
                  <div className="ap-actions">
                    <button
                      disabled={busy}
                      className="ap-text"
                      onClick={() => {
                        modify(m.id)
                        type(m.body)
                        input.current?.focus()
                      }}
                    >
                      Edit
                    </button>
                    <button
                      disabled={busy}
                      className="ap-text"
                      onClick={() => {
                        if (confirm('Delete this message?')) void send(m.id)
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <form
            className="ap-form"
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
          >
            <input
              aria-label="Message"
              placeholder="Write a message…"
              ref={input}
              required
              maxLength={1200}
              disabled={busy}
              value={body}
              onChange={(e) => type(e.target.value)}
            />
            <div className="ap-actions">
              <Button type="submit" disabled={busy || !body.trim()}>
                {busy ? 'Saving…' : edit ? 'Save edit' : 'Send'}
              </Button>
              {edit && (
                <Button
                  tone="soft"
                  onClick={() => {
                    modify('')
                    type('')
                  }}
                >
                  Cancel edit
                </Button>
              )}
            </div>
          </form>
        </Panel>
      )}
      <Panel>
        <div className="ap-row">
          <h2>Notifications</h2>
          {alerts.some((n) => !n.opened) && (
            <button className="ap-text" onClick={() => void read()}>
              Mark all as read
            </button>
          )}
        </div>
        {!alerts.length && <p>No updates yet. Open a friend or Circle to start a conversation.</p>}
        <div style={{ maxHeight: 300, overflow: 'auto' }}>
          {alerts.map((n) => (
            <div key={n.id} className="ap-row ap-option">
              <button
                className="ap-text"
                onClick={() => {
                  void read(n.id)
                  go(n.path)
                }}
              >
                {n.opened ? '' : '● '}
                {n.kind}
              </button>
              <small>{new Date(n.at).toLocaleString()}</small>
              {!n.opened && (
                <button className="ap-text" onClick={() => void read(n.id)}>
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      </Panel>
    </>
  )
}

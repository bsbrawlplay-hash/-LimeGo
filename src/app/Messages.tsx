import { useEffect, useRef, useState } from 'react'
import {
  ChatCircleIcon,
  PushPinIcon,
  SmileyIcon,
  ArrowBendUpLeftIcon,
  PaperPlaneTiltIcon,
  StickerIcon,
} from '@phosphor-icons/react'
import { Avatar } from '../components/Avatar'
import { social } from '../data/cloud'
import { LimySticker } from '../events/Sticker'
import { stickers, type Sticker } from '../events/domain'
import { go, useApp } from './context'
import { Button, Panel, Route } from './ui'
import './messages.css'

type Quote = { author: string; body: string; sticker?: Sticker }
type Note = Quote & {
  id: string
  sent: string
  edited: boolean
  pinned: boolean
  reply?: Quote
  reactions: { emoji: string; mine: boolean }[]
}
type Batch = { items: Note[]; pins: (Quote & { id: string })[] }
const emoji = ['❤️', '👍', '😂', '👏', '🌴']
const quick = ['I’m leaving', 'I’m on my way', 'Running late', 'I’m here', 'Save me a spot']
const preview = (m: Quote) => (m.sticker ? m.sticker + ' Limy' : m.body.slice(0, 120))
const destination = (circle: boolean, id: string) => '/app/inbox?' + (circle ? 'circle' : 'friend') + '=' + id

function Conversation({ target, circle, title }: { target: string; circle: boolean; title: string }) {
  const { db, me } = useApp()
  const [items, display] = useState<Note[]>([]),
    [pins, pin] = useState<Batch['pins']>([])
  const [older, paginate] = useState(false),
    [loaded, ready] = useState(false)
  const [body, type] = useState(''),
    [edit, modify] = useState(''),
    [reply, respond] = useState<Note>()
  const [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [tray, open] = useState('')
  const [cursor, setCursor] = useState<{ before: string; beforeId: string }[]>([])
  const generation = useRef(0),
    request = useRef(crypto.randomUUID()),
    input = useRef<HTMLInputElement>(null)
  const lastSeen = useRef(''),
    bottom = useRef<HTMLDivElement>(null)
  const who = (id: string) =>
    id === me.id ? 'You' : (db.profiles.find((p) => p.id === id)?.name ?? 'Former member')
  const group = circle ? db.circles.find((c) => c.id === target) : undefined
  const moderator = group?.owner === me.id || group?.admins?.includes(me.id)
  async function load() {
    if (document.hidden) return
    const stamp = ++generation.current
    try {
      const result = await social<Batch>('page', { circle, target, ...cursor.at(-1) })
      if (stamp !== generation.current) return
      display(result.items)
      pin(result.pins)
      paginate(result.items.length === 40)
      ready(true)
      const latest = result.items.at(-1)
      if (!cursor.length && latest && !document.hidden && lastSeen.current !== latest.id) {
        const shouldFollow =
          bottom.current &&
          bottom.current.scrollHeight - bottom.current.scrollTop - bottom.current.clientHeight < 85
        if (shouldFollow || !lastSeen.current || latest.author === me.id)
          requestAnimationFrame(() => {
            if (bottom.current) bottom.current.scrollTop = bottom.current.scrollHeight
          })
        lastSeen.current = latest.id
        if (db.threads?.some((t) => t.target === target && t.circle === circle && t.unread))
          await social('seen', { circle, target, id: latest.id })
      }
    } catch (e) {
      if (stamp !== generation.current) return
      display([])
      pin([])
      ready(false)
      lastSeen.current = ''
      fail((e as Error).message)
    }
  }
  useEffect(() => {
    void load()
    const refresh = () => void load()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      generation.current++
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [db.revision, cursor])
  function reset() {
    modify('')
    respond(undefined)
    type('')
    open('')
    request.current = crypto.randomUUID()
  }
  async function act(op: string, fields: Record<string, unknown>) {
    if (busy) return
    wait(true)
    fail('')
    try {
      await social(op, { circle, target, ...fields })
      if (op === 'send' || op === 'edit' || (op === 'remove' && fields.id === edit)) reset()
      if (op === 'remove' && fields.id === reply?.id) respond(undefined)
      open('')
      if (op === 'send' && cursor.length) setCursor([])
      else await load()
    } catch (e) {
      fail((e as Error).message + ' Please retry.')
    } finally {
      wait(false)
    }
  }
  function send(text: string, sticker?: Sticker) {
    if (!text.trim()) return
    void act(edit ? 'edit' : 'send', {
      id: edit || request.current,
      body: text.trim(),
      reply: reply?.id,
      sticker,
    })
  }
  return (
    <Panel className="lg-thread">
      <div className="ap-row">
        <h2>{title}</h2>
        <Route className="ap-text" to="/app/inbox">
          Close chat
        </Route>
      </div>
      {pins.length > 0 && (
        <details className="lg-pinned">
          <summary>
            <PushPinIcon weight="fill" /> Pinned · {pins.length}
          </summary>
          {pins.map((p) => (
            <p key={p.id}>
              <b>{who(p.author)}</b> · {preview(p)}
            </p>
          ))}
        </details>
      )}
      <div className="ap-actions">
        {older && items.length > 0 && (
          <button
            className="ap-text"
            onClick={() => setCursor([...cursor, { before: items[0].sent, beforeId: items[0].id }])}
          >
            Earlier messages
          </button>
        )}
        {cursor.length > 0 && (
          <>
            <button className="ap-text" onClick={() => setCursor(cursor.slice(0, -1))}>
              Newer messages
            </button>
            <button className="ap-text" onClick={() => setCursor([])}>
              Latest
            </button>
          </>
        )}
      </div>
      <div className="lg-log" role="log" aria-label={title + ' messages'} ref={bottom}>
        {!items.length && !error && <p>{loaded ? 'Start the conversation.' : 'Opening conversation…'}</p>}
        {items.map((m) => {
          const mine = m.author === me.id
          const selected = m.reactions.find((r) => r.mine)?.emoji
          return (
            <article key={m.id} className={'lg-note' + (mine ? ' mine' : '')}>
              <small>
                <b>{who(m.author)}</b> ·{' '}
                <time dateTime={m.sent} title={new Date(m.sent).toLocaleString()}>
                  {new Date(m.sent).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </time>
                {m.edited ? ' · Edited' : ''}
                {m.pinned && <PushPinIcon aria-label="Pinned" weight="fill" />}
              </small>
              {m.reply && (
                <blockquote>
                  <b>{who(m.reply.author)}</b> · {preview(m.reply)}
                </blockquote>
              )}
              {m.sticker ? <LimySticker pose={m.sticker} size={98} /> : <p>{m.body}</p>}
              <div className="lg-note-actions">
                {emoji.map((icon) => {
                  const count = m.reactions.filter((r) => r.emoji === icon).length
                  return count || tray === m.id ? (
                    <button
                      key={icon}
                      disabled={busy}
                      aria-pressed={selected === icon}
                      onClick={() => void act('react', { id: m.id, emoji: selected === icon ? null : icon })}
                    >
                      {icon} {count || ''}
                    </button>
                  ) : null
                })}
                <button
                  aria-label="React"
                  aria-expanded={tray === m.id}
                  onClick={() => open(tray === m.id ? '' : m.id)}
                >
                  <SmileyIcon />
                </button>
                <button
                  onClick={() => {
                    modify('')
                    respond(m)
                    open('')
                    input.current?.focus()
                  }}
                >
                  <ArrowBendUpLeftIcon /> Reply
                </button>
                {(mine || moderator) && (
                  <button disabled={busy} onClick={() => void act('pin', { id: m.id, pinned: !m.pinned })}>
                    {m.pinned ? 'Unpin' : 'Pin'}
                  </button>
                )}
                {mine && !m.sticker && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      respond(undefined)
                      modify(m.id)
                      type(m.body)
                      open('')
                      input.current?.focus()
                    }}
                  >
                    Edit
                  </button>
                )}
                {mine && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm('Delete this message?')) void act('remove', { id: m.id })
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
      {error && (
        <p role="alert">
          {error}{' '}
          <button
            className="ap-text"
            onClick={() => {
              fail('')
              void load()
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {(edit || reply) && (
        <div className="ap-row">
          <small>
            {reply ? 'Replying to ' + who(reply.author) + ' · ' + preview(reply) : 'Editing your message'}
          </small>
          <button className="ap-text" onClick={reset}>
            Cancel
          </button>
        </div>
      )}
      {!edit && (
        <div className="lg-note-actions">
          <button aria-expanded={tray === 'quick'} onClick={() => open(tray === 'quick' ? '' : 'quick')}>
            <ChatCircleIcon />
            Quick messages
          </button>
          <button
            aria-expanded={tray === 'stickers'}
            onClick={() => open(tray === 'stickers' ? '' : 'stickers')}
          >
            <StickerIcon />
            Limy stickers
          </button>
        </div>
      )}
      {!edit && tray === 'quick' && (
        <div className="ap-pills">
          {quick.map((text) => (
            <button
              key={text}
              onClick={() => {
                type(text)
                open('')
                input.current?.focus()
              }}
            >
              {text}
            </button>
          ))}
        </div>
      )}
      {!edit && tray === 'stickers' && (
        <div className="lg-note-actions">
          {stickers.map((pose) => (
            <button key={pose} disabled={busy} onClick={() => send(pose + ' Limy', pose)}>
              <LimySticker pose={pose} size={60} />
            </button>
          ))}
        </div>
      )}
      <form
        className="lg-compose"
        onSubmit={(e) => {
          e.preventDefault()
          send(body)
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
        <Button type="submit" disabled={busy || !body.trim()}>
          <PaperPlaneTiltIcon weight="fill" />
          {busy ? 'Saving…' : edit ? 'Save edit' : 'Send'}
        </Button>
      </form>
    </Panel>
  )
}
export default function Messages() {
  const { db, me, friends, notify } = useApp()
  const params = new URLSearchParams(location.search)
  const circle = params.has('circle')
  const target = params.get(circle ? 'circle' : 'friend')
  const name = circle
    ? db.circles.find((c) => c.id === target && c.members.includes(me.id))?.name
    : friends.find((f) => f.id === target)?.name
  const alerts = (db.alerts ?? []).filter((n) => !n.path.startsWith('/app/inbox?'))
  const choices = [
    ...friends.map((f) => ({ id: f.id, title: f.name, avatar: f.avatar, circle: false })),
    ...db.circles
      .filter((c) => c.members.includes(me.id))
      .map((c) => ({ id: c.id, title: c.name, avatar: null, circle: true })),
  ]
    .map((c) => ({ ...c, summary: db.threads?.find((t) => t.target === c.id && c.circle === t.circle) }))
    .sort((a, b) => (b.summary?.last ?? '').localeCompare(a.summary?.last ?? ''))
  async function read(id?: string) {
    try {
      await social('read', id ? { id } : { all: true })
    } catch (e) {
      notify((e as Error).message)
    }
  }

  return (
    <>
      {target && name ? (
        <Conversation key={target} target={target} title={name} circle={circle} />
      ) : (
        <Panel>
          <h2>Conversations</h2>
          {target && <p role="status">This conversation is unavailable.</p>}
          {!choices.length && (
            <p>
              <Route className="ap-text" to="/app/friends">
                Add a friend
              </Route>{' '}
              or join a Circle to start chatting.
            </p>
          )}
          <div className="lg-contacts">
            {choices.map((c) => (
              <Route key={c.id} className="lg-contact" to={destination(c.circle, c.id)}>
                {c.avatar === null ? (
                  <ChatCircleIcon weight="fill" size={38} />
                ) : (
                  <Avatar size={38} index={c.avatar} />
                )}
                <div>
                  <b>{c.title}</b>
                  <small>
                    {c.circle ? 'Circle' : 'Direct message'}
                    {c.summary ? ' · ' + new Date(c.summary.last).toLocaleDateString() : ''}
                  </small>
                </div>
                {!!c.summary?.unread && (
                  <strong aria-label={c.summary.unread + ' unread'}>{c.summary.unread}</strong>
                )}
              </Route>
            ))}
          </div>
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

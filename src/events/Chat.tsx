import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowBendUpLeftIcon,
  HeartIcon,
  ThumbsUpIcon,
  SmileyIcon,
  HandsClappingIcon,
  MegaphoneIcon,
  PaperPlaneTiltIcon,
  PencilSimpleIcon,
  PushPinIcon,
  TrashIcon,
  XIcon,
  StickerIcon,
  LightningIcon,
  ChatCircleDotsIcon,
  UserMinusIcon,
  EyeSlashIcon,
  FlagIcon,
} from '@phosphor-icons/react'
import { Avatar } from '../components/Avatar'
import { editMessage, post, stickers, type Message, type Sticker } from './domain'
import { download } from './calendar'
import { Choice, Empty, Modal, stamp, type Session } from './shared'
import { LimySticker } from './Sticker'

const replies = [
  'I’m leaving',
  'I’m on my way',
  'Running late',
  'I’m here',
  'Save me a spot',
  'Who needs a ride?',
]
const reactions = { Love: HeartIcon, Like: ThumbsUpIcon, Smile: SmileyIcon, Clap: HandsClappingIcon }
export function Chat({ session: s }: { session: Session }) {
  const { event: e, onChange, host, viewer, name, cancelled } = s
  const [tray, setTray] = useState<'quick' | 'stickers'>()
  const [reply, setReply] = useState<Message>()
  const [edit, setEdit] = useState<Message>()
  const [announce, setAnnounce] = useState(false)
  const [draft, setDraft] = useState('')
  const [report, setReport] = useState<Message>()
  const [hidden, hide] = useState<string[]>([])
  const scroll = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const messages = e.messages.filter((m) => !s.blocked?.includes(m.author) && !hidden.includes(m.id))
  const pin = messages.find((m) => m.pinned)
  const last = messages.at(-1)
  const [newItems, setNewItems] = useState(false)
  function down() {
    if (scroll.current) {
      scroll.current.scrollTop = scroll.current.scrollHeight
      setNewItems(false)
    }
  }
  useEffect(() => {
    const box = scroll.current
    if (
      box &&
      (last?.author === viewer.id ||
        box.scrollTop === 0 ||
        box.scrollHeight - box.scrollTop - box.clientHeight < 270)
    )
      down()
    else if (last) setNewItems(true)
  }, [last?.id, last?.author, viewer.id])
  function reset() {
    setDraft('')
    setEdit(undefined)
    setReply(undefined)
    setAnnounce(false)
    setTray(undefined)
  }
  function add(text: string, sticker?: Sticker) {
    if (!text.trim() && !sticker) return
    onChange(post(e, viewer.id, text, { sticker, reply: reply?.id, announcement: announce }))
    reset()
    input.current?.focus()
  }
  function send(ev: FormEvent) {
    ev.preventDefault()
    if (edit) {
      onChange(editMessage(e, viewer.id, edit.id, draft))
      reset()
    } else add(draft)
  }
  function react(m: Message, key: string) {
    const users = m.reactions[key] ?? []
    const ids = users.includes(viewer.id) ? users.filter((id) => id !== viewer.id) : [...users, viewer.id]
    onChange({
      ...e,
      messages: e.messages.map((item) =>
        item.id === m.id ? { ...item, reactions: { ...item.reactions, [key]: ids } } : item,
      ),
    })
  }
  return (
    <section className="ev-panel ev-chat">
      <div className="ev-line">
        <h2>Crew chat</h2>
        <small>{e.participants.length} participants</small>
      </div>
      {pin && (
        <button
          className="ev-pin"
          onClick={() => document.getElementById('ev-msg-' + pin.id)?.scrollIntoView({ block: 'center' })}
        >
          <PushPinIcon weight="fill" /> {name(pin.author)} · {pin.text || pin.sticker + ' Limy'}
        </button>
      )}
      <div ref={scroll} className="ev-log" role="log" aria-label="Event messages" tabIndex={0}>
        {!messages.length && (
          <Empty title="Start the conversation" icon={<ChatCircleDotsIcon />}>
            {cancelled
              ? 'No messages on this plan.'
              : 'Send a note, check in or say hi with a Limy sticker.'}
          </Empty>
        )}
        {messages.map((m) => {
          const person = e.participants.find((p) => p.id === m.author)
          const mine = m.author === viewer.id,
            original = messages.find((quote) => quote.id === m.reply)
          const target = m.task ? 'Checklist' : 'Polls'
          return (
            <article id={'ev-msg-' + m.id} className={'ev-message' + (mine ? ' mine' : '')} key={m.id}>
              {person && <Avatar index={person.avatar} size={34} />}
              <div>
                <small>
                  <strong>{name(m.author)}</strong> · {stamp(m.at, s.viewerZone)}
                  {m.edited ? ' · edited' : ''}
                </small>
                {m.reply && (
                  <blockquote>
                    {original
                      ? name(original.author) + ' · ' + (original.text || original.sticker + ' Limy')
                      : 'Original message unavailable'}
                  </blockquote>
                )}
                {m.announcement && (
                  <strong className="ev-broadcast">
                    <MegaphoneIcon weight="bold" /> Announcement
                  </strong>
                )}
                {m.sticker ? (
                  <LimySticker pose={m.sticker} />
                ) : m.task || m.poll ? (
                  <button className="ev-pin" onClick={() => s.go(target)}>
                    {m.text} →
                  </button>
                ) : (
                  <p className="ev-bubble">{m.text}</p>
                )}
                <div className="ev-tools">
                  {Object.entries(reactions).map(([key, Icon]) => {
                    const ids = m.reactions[key] ?? [],
                      tapped = ids.includes(viewer.id)
                    return (
                      <button
                        key={key}
                        title={key}
                        aria-label={key + ' · ' + ids.length}
                        disabled={cancelled}
                        aria-pressed={tapped}
                        onClick={() => react(m, key)}
                      >
                        <Icon weight={tapped ? 'fill' : 'regular'} />
                        {ids.length || ''}
                      </button>
                    )
                  })}
                  {!cancelled && (
                    <>
                      <button
                        title="Reply"
                        aria-label="Reply"
                        onClick={() => {
                          setReply(m)
                          setEdit(undefined)
                          input.current?.focus()
                        }}
                      >
                        <ArrowBendUpLeftIcon />
                      </button>
                      {host && (
                        <button
                          aria-label={m.pinned ? 'Unpin message' : 'Pin message'}
                          title={m.pinned ? 'Unpin message' : 'Pin message'}
                          aria-pressed={!!m.pinned}
                          onClick={() =>
                            onChange({
                              ...e,
                              messages: e.messages.map((item) => ({
                                ...item,
                                pinned: item.id === m.id && !m.pinned,
                              })),
                            })
                          }
                        >
                          <PushPinIcon />
                        </button>
                      )}
                      {mine && !m.sticker && !m.task && !m.poll && (
                        <button
                          title="Edit message"
                          aria-label="Edit message"
                          onClick={() => {
                            reset()
                            setEdit(m)
                            setDraft(m.text)
                            input.current?.focus()
                          }}
                        >
                          <PencilSimpleIcon />
                        </button>
                      )}
                      {mine && !m.task && !m.poll && (
                        <button
                          title="Delete message"
                          aria-label="Delete message"
                          onClick={() =>
                            s.confirm('Delete this message?', 'Delete message', () => {
                              onChange(editMessage(e, viewer.id, m.id, null))
                              if (edit?.id === m.id) reset()
                            })
                          }
                        >
                          <TrashIcon />
                        </button>
                      )}
                      {!mine && (
                        <button
                          title="Hide for this visit"
                          aria-label="Hide for this visit"
                          onClick={() => hide([...hidden, m.id])}
                        >
                          <EyeSlashIcon />
                        </button>
                      )}
                      {!mine && (
                        <button
                          aria-label="Prepare message report"
                          title="Prepare message report"
                          onClick={() => setReport(m)}
                        >
                          <FlagIcon />
                        </button>
                      )}
                      {!mine && s.onBlock && person && (
                        <button
                          aria-label={'Block ' + person.name}
                          title={'Block ' + person.name}
                          onClick={() =>
                            s.confirm('Block ' + person.name + '?', 'Block', () => s.onBlock?.(m.author))
                          }
                        >
                          <UserMinusIcon />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {report && (
        <Modal title="Prepare a report" close={() => setReport(undefined)}>
          <p>
            Save a private copy of this message and your note to share with the organizer. Nothing is sent
            automatically.
          </p>
          <blockquote>
            <b>{name(report.author)}</b>
            <p>{report.text || report.sticker + ' Limy'}</p>
          </blockquote>
          <form
            onSubmit={(ev) => {
              ev.preventDefault()
              const note = String(new FormData(ev.currentTarget).get('note') ?? '')
              const record = [
                'FreeWhen message report',
                'Plan · ' + e.title,
                'Message · ' + report.id,
                'Time · ' + new Date(report.at).toISOString(),
                'Author · ' + name(report.author),
                report.text || report.sticker + ' Limy',
                '',
                'Note',
                note,
              ]
              download('freewhen-report.txt', record.join('\n'), 'text/plain')
              setReport(undefined)
            }}
          >
            <label>
              Your note
              <textarea maxLength={1200} name="note" rows={3} />
            </label>
            <button className="ev-btn" type="submit">
              Download report
            </button>
          </form>
        </Modal>
      )}
      {newItems && (
        <button className="ev-link" onClick={down}>
          Latest messages ↓
        </button>
      )}
      {!cancelled && (
        <>
          {(reply || edit) && (
            <div className="ev-line">
              <strong>{edit ? 'Editing message' : 'Replying to ' + name(reply!.author)}</strong>
              <button className="ev-round" aria-label="Cancel message change" onClick={reset}>
                <XIcon />
              </button>
            </div>
          )}
          {!edit && (
            <div className="ev-row">
              <button
                className="ev-choice"
                aria-expanded={tray === 'quick'}
                onClick={() => setTray(tray === 'quick' ? undefined : 'quick')}
              >
                <LightningIcon weight="bold" />
                Quick replies
              </button>
              <button
                className="ev-choice"
                aria-expanded={tray === 'stickers'}
                onClick={() => setTray(tray === 'stickers' ? undefined : 'stickers')}
              >
                <StickerIcon weight="bold" />
                Limy stickers
              </button>
              {host && (
                <Choice value="Announcement" selected={announce} onClick={() => setAnnounce(!announce)} />
              )}
            </div>
          )}
          {tray && (
            <div className="ev-row ev-tray">
              {tray === 'quick'
                ? replies.map((text) => (
                    <button className="ev-choice" key={text} onClick={() => add(text)}>
                      {text}
                    </button>
                  ))
                : stickers.map((pose) => (
                    <button aria-label={'Send ' + pose + ' Limy'} key={pose} onClick={() => add('', pose)}>
                      <LimySticker pose={pose} size={70} />
                    </button>
                  ))}
            </div>
          )}
          <form className="ev-compose" onSubmit={send}>
            <input
              ref={input}
              aria-label="Message"
              placeholder={announce ? 'Announce to the crew…' : 'Message the crew…'}
              value={draft}
              maxLength={2000}
              onChange={(ev) => setDraft(ev.target.value)}
            />
            <button
              className="ev-btn"
              type="submit"
              aria-label={edit ? 'Save message' : 'Send message'}
              disabled={!draft.trim()}
            >
              <PaperPlaneTiltIcon weight="bold" />
            </button>
          </form>
        </>
      )}
    </section>
  )
}

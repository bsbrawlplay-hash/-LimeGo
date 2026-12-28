import { useContext, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRightIcon,
  CheckCircleIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { Hub } from '../app/context'
import { Avatar } from '../components/Avatar'
import { Count, CoinBurst, percentText } from './FinanceUI'
import { decimal, money, parseAmount } from './money'
import { canAdjust, changeSavings, progress, type Contribution } from './savings'
import { Modal, stamp, type Session } from './shared'

function Bank({ drop }: { drop: number }) {
  return (
    <span key={drop} className={'lg-bank' + (drop ? ' lg-bank-drop' : '')} aria-hidden>
      <img src="/art/toys/piggy.webp" alt="" width={650} height={500} />
      {drop > 0 &&
        [0, 1, 2].map((i) => (
          <img
            key={i}
            className="lg-drop"
            alt=""
            src="/art/toys/coin.webp"
            style={{ animationDelay: i * 108 + 'ms' }}
          />
        ))}
    </span>
  )
}

type Editor = 'goal' | 'add' | Contribution
export function Savings({ session: s }: { session: Session }) {
  const { event: e, host, cancelled, onChange, confirm, name, viewer } = s
  const app = useContext(Hub)
  const goal = e.savings
  const [editing, edit] = useState<Editor>()
  const [detail, show] = useState(false)
  const [drop, dropped] = useState(0)
  const [first, achieve] = useState(false)
  const previous = useRef(goal)
  useEffect(() => {
    const old = previous.current
    previous.current = goal
    if (old && goal) {
      if (goal.entries.some((x) => !old.entries.some((y) => y.id === x.id))) dropped((v) => v + 1)
      if (!old.reached && goal.reached) achieve(true)
      if (!progress(goal).complete) achieve(false)
    } else {
      dropped(0)
      achieve(false)
    }
  }, [goal])
  const details = goal ? progress(goal) : undefined
  const format = (n: number) => money(n, e.currency)
  const complete = details?.complete
  if (!goal && (!host || cancelled)) return null
  return (
    <article
      className={'lg-fund' + (complete ? ' lg-met' : '') + (first ? ' lg-fund-new' : '')}
      aria-label="Shared savings"
    >
      <div className="lg-fund-main">
        <div className="lg-fund-copy">
          <div className="lg-fund-label">
            {complete ? (
              <>
                <CheckCircleIcon weight="fill" />
                Goal achieved!
              </>
            ) : (
              'Shared savings'
            )}
          </div>
          <h3>{goal?.title ?? 'Save for the next one.'}</h3>
          {goal && details ? (
            <div className="lg-fund-amount" aria-live="polite">
              <Count value={details.saved} currency={e.currency} /> <span> / {format(goal.target)}</span>
            </div>
          ) : (
            <p>Track what you’ve put aside, separate from spending.</p>
          )}
        </div>
        <div className="lg-fund-art">
          <Bank drop={drop} />
          {complete && app?.me.privacy.companion !== false && (
            <img className="lg-fund-limy" src="/art/travel.webp" alt="Limy ready to travel" />
          )}
          {first && <CoinBurst large />}
        </div>
      </div>
      {goal && details && (
        <div className="lg-meter-area">
          <div
            className="ev-meter"
            role="meter"
            aria-label="Savings progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={details.percent}
            aria-valuetext={percentText(details.percent) + ' saved'}
          >
            <i style={{ width: details.percent + '%' }} />
          </div>
          <div className="ev-line">
            <small>
              {details.complete
                ? details.saved > goal.target
                  ? format(details.saved - goal.target) + ' above target'
                  : 'Fully funded'
                : format(details.remaining) + ' to go'}
            </small>
            <b>{percentText(details.percent)}</b>
          </div>
        </div>
      )}
      <div className="ev-row">
        {goal && complete && app && !cancelled && (
          <button
            className="ev-btn"
            onClick={() =>
              app.plan({
                title: goal.title.replace(/\s+fund$/i, ''),
                people: e.participants.map((p) => p.id),
                budget: Number(decimal(goal.target, e.currency)),
                currency: e.currency,
              })
            }
          >
            Plan our trip <ArrowRightIcon weight="bold" />
          </button>
        )}
        {goal && !cancelled && (
          <button className={complete ? 'ev-link' : 'ev-btn'} onClick={() => edit('add')}>
            <PlusIcon weight="bold" />
            Add contribution
          </button>
        )}
        {host && !cancelled && (
          <button className={goal ? 'ev-link' : 'ev-btn'} onClick={() => edit('goal')}>
            {goal ? <PencilSimpleIcon /> : <PlusIcon weight="bold" />}
            {goal ? 'Edit goal' : 'Create goal'}
          </button>
        )}
        {goal && goal.entries.length > 0 && (
          <button className="ev-link" onClick={() => show(true)}>
            Contributors · {details?.byMember.size}
          </button>
        )}
      </div>
      {goal && <small>Record keeping only. No money moves here.</small>}
      {detail && goal && details && (
        <Modal title="Contributors" close={() => show(false)}>
          {e.participants
            .filter((p) => details.byMember.has(p.id))
            .map((p) => (
              <div key={p.id} className="ev-line">
                <div className="ev-row">
                  <Avatar index={p.avatar} size={35} />
                  <b>{p.name}</b>
                </div>
                <b>{format(details.byMember.get(p.id)!)}</b>
              </div>
            ))}
          <h3>Contributions</h3>
          {goal.entries.map((x) => (
            <div key={x.id} className="ev-cost">
              <div className="ev-row">
                <strong>{name(x.member)}</strong>
                <b>{format(x.amount)}</b>
                {canAdjust(e, viewer.id, x) && (
                  <>
                    <button
                      className="ev-round"
                      aria-label={'Edit contribution for ' + name(x.member)}
                      onClick={() => {
                        show(false)
                        edit(x)
                      }}
                    >
                      <PencilSimpleIcon />
                    </button>
                    <button
                      className="ev-round"
                      aria-label={'Remove contribution for ' + name(x.member)}
                      onClick={() => {
                        show(false)
                        confirm(
                          'Remove ' + format(x.amount) + ' for ' + name(x.member) + '?',
                          'Remove contribution',
                          () => onChange(changeSavings(e, viewer.id, { kind: 'remove', id: x.id })),
                        )
                      }}
                    >
                      <TrashIcon />
                    </button>
                  </>
                )}
              </div>
              <small>
                {stamp(x.at, s.viewerZone)}
                {x.member !== x.by ? ' · Recorded by ' + name(x.by) : ''}
              </small>
            </div>
          ))}
          {!goal.entries.length && <p>No contributions yet.</p>}
        </Modal>
      )}
      {editing && !cancelled && <EditorForm session={s} editing={editing} close={() => edit(undefined)} />}
    </article>
  )
}

function EditorForm({
  session: s,
  editing,
  close,
}: {
  session: Session
  editing: Editor
  close: () => void
}) {
  const { event: e, viewer, host, onChange, confirm } = s
  const [error, fail] = useState('')
  const goal = e.savings
  const setting = editing === 'goal'
  const item = typeof editing === 'object' ? editing : undefined
  const title = setting
    ? goal
      ? 'Edit goal'
      : 'Create goal'
    : item
      ? 'Edit contribution'
      : 'Add contribution'
  function save(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const fields = new FormData(ev.currentTarget)
    try {
      const amount = parseAmount(String(fields.get('amount') ?? ''), e.currency)
      const next = changeSavings(
        e,
        viewer.id,
        setting
          ? { kind: 'goal', title: String(fields.get('title') ?? ''), target: amount }
          : item
            ? { kind: 'edit', id: item.id, amount }
            : { kind: 'add', member: String(fields.get('member') ?? viewer.id), amount },
      )
      onChange(next)
      close()
    } catch (reason) {
      fail((reason as Error).message)
    }
  }
  return (
    <Modal title={title} close={close}>
      <form onSubmit={save}>
        {setting ? (
          <label>
            Goal name
            <input
              name="title"
              required
              maxLength={60}
              placeholder="Miami trip fund"
              defaultValue={goal?.title}
            />
          </label>
        ) : host && !item ? (
          <label>
            Contributor
            <select name="member" defaultValue={viewer.id}>
              {e.participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p>Contributor · {s.name(item?.member ?? viewer.id)}</p>
        )}
        <label>
          {setting ? 'Target' : 'Amount'} ({e.currency})
          <input
            name="amount"
            inputMode="decimal"
            placeholder={decimal(0, e.currency)}
            required
            defaultValue={
              setting && goal
                ? decimal(goal.target, e.currency)
                : item
                  ? decimal(item.amount, e.currency)
                  : ''
            }
          />
        </label>
        <small>This is a shared record for the group. No money will be transferred.</small>
        {error && <p role="alert">{error}</p>}
        <div className="ev-line">
          <button type="submit" className="ev-btn">
            {setting ? 'Save goal' : item ? 'Save contribution' : 'Record contribution'}
          </button>
          {setting && goal && !goal.entries.length && (
            <button
              type="button"
              className="ev-link ev-warn"
              onClick={() => {
                close()
                confirm('Remove this empty goal?', 'Remove goal', () =>
                  onChange(changeSavings(e, viewer.id, { kind: 'clear' })),
                )
              }}
            >
              Remove goal
            </button>
          )}
        </div>
      </form>
    </Modal>
  )
}

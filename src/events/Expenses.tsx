import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRightIcon,
  CheckIcon,
  CoinIcon,
  DownloadSimpleIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { newId } from './domain'
import { download } from './calendar'
import {
  categories,
  decimal,
  digits,
  expenseCSV,
  hasBudget,
  usage,
  money,
  parseAmount,
  splitExpense,
  suggestSettlements,
  summarize,
  type Expense,
  type Split,
} from './money'
import { Choice, Empty, Modal, type Session } from './shared'

import { BudgetSummary, CoinBurst } from './FinanceUI'
import { Savings } from './SavingsCard'
import './finance.css'

type Entry = {
  seq: number
  actor: string | null
  happened: string
  kind: string
  label: string
  currency: string
  previous: number | null
  amount: number | null
  subject: string | null
  recipient: string | null
}
function FinanceHistory({ session: s }: { session: Session }) {
  const [active, toggle] = useState(false),
    [entries, set] = useState<Entry[]>([]),
    [more, older] = useState(false)
  const [busy, wait] = useState(false),
    [issue, fail] = useState('')
  const ticket = useRef(0)
  const { event: e, name } = s
  const revision = JSON.stringify([e.budget, e.expenses, e.savings, e.settlements])
  async function load(prior?: number) {
    const current = ++ticket.current
    wait(true)
    fail('')
    try {
      const { client } = await import('../data/cloud')
      const { data, error } = await client().rpc('fw_finance_log', { event_id: e.id, prior })
      if (current !== ticket.current) return
      if (error) throw Error()
      set((rows) => (prior ? [...rows, ...data] : data))
      older(data.length === 25)
    } catch {
      if (current === ticket.current) {
        set([])
        older(false)
        fail('Could not load this history. Check your connection and access.')
      }
    } finally {
      if (current === ticket.current) wait(false)
    }
  }
  useEffect(() => {
    if (active) void load()
    return () => {
      ticket.current++
    }
  }, [active, revision, e.id])
  return (
    <details className="ev-panel" onToggle={(event) => toggle(event.currentTarget.open)}>
      <summary style={{ cursor: 'pointer', fontWeight: 800 }}>Financial history</summary>
      {active && (
        <>
          <small>Recorded in LimeGo. No funds are transferred.</small>
          {entries.map((row) => (
            <div className="ev-cost" key={row.seq}>
              <small>
                {row.actor ? name(row.actor) : 'Former member'} · {new Date(row.happened).toLocaleString()}
              </small>
              <div className="ev-line">
                <strong>
                  {row.kind} · {row.label}
                </strong>
                <b>
                  {row.previous === null ? 'Added ' : money(row.previous, row.currency) + ' → '}
                  {row.amount === null ? 'Removed' : money(row.amount, row.currency)}
                </b>
              </div>
              {row.subject && (
                <small>
                  {name(row.subject)}
                  {row.recipient ? ' → ' + name(row.recipient) : ''}
                </small>
              )}
            </div>
          ))}
          {busy ? (
            <p role="status">Loading history…</p>
          ) : issue ? (
            <p role="alert">
              {issue}{' '}
              <button className="ev-link" onClick={() => void load()}>
                Retry
              </button>
            </p>
          ) : more ? (
            <button className="ev-link" onClick={() => void load(entries.at(-1)?.seq)}>
              Earlier changes
            </button>
          ) : (
            !entries.length && <p>No financial changes recorded yet.</p>
          )}
        </>
      )}
    </details>
  )
}
const labels: Record<Split, string> = { equal: 'Equal', custom: 'Amounts', percentage: 'Percentages' }
export function Expenses({ session: s }: { session: Session }) {
  const { event: e, host, viewer, name, onChange, cancelled } = s
  const [edit, setEdit] = useState<Expense | null>()
  const [budget, setBudget] = useState(false)
  const { balances, paid, planned, spending, breakdown } = summarize(e)
  const transfers = suggestSettlements(balances)
  const outstanding = transfers.length > 0
  const previouslyOutstanding = useRef(outstanding)
  const [sparkle, setSparkle] = useState(false)
  const over = usage(paid, e).over
  useEffect(() => {
    setSparkle(previouslyOutstanding.current && !outstanding && paid > 0 && !over)
    previouslyOutstanding.current = outstanding
  }, [outstanding, paid, over])
  const format = (n: number) => money(n, e.currency)
  return (
    <section className="ev-stack">
      <div className="ev-line">
        <h2>Expenses</h2>
        <div className="ev-row">
          <button
            className="ev-link"
            onClick={() => download('LimeGo-expenses.csv', expenseCSV(e), 'text/csv')}
          >
            <DownloadSimpleIcon weight="bold" />
            Export CSV
          </button>
          {!cancelled && (
            <button className="ev-btn" onClick={() => setEdit(null)}>
              <PlusIcon weight="bold" />
              Add expense
            </button>
          )}
        </div>
      </div>
      <div className="lg-finance">
        <BudgetSummary
          session={s}
          paid={paid}
          planned={planned}
          spending={spending}
          edit={() => setBudget(true)}
        />
        <Savings session={s} />
      </div>
      <div className="ev-split">
        <div className="ev-stack">
          <article className="ev-panel">
            <h3>Itemized costs</h3>
            {!e.expenses.length && (
              <Empty icon={<CoinIcon />} title="No costs yet">
                Add an estimate or split something you’ve paid for.
              </Empty>
            )}
            {e.expenses.map((x) => {
              const canEdit = !cancelled && (host || x.by === viewer.id || x.payer === viewer.id)
              return (
                <div key={x.id} className="ev-cost">
                  <div className="ev-row">
                    <strong>{x.title}</strong>
                    <b>{format(x.amount)}</b>
                    {canEdit && (
                      <>
                        <button
                          className="ev-round"
                          onClick={() => setEdit(x)}
                          aria-label={'Edit expense ' + x.title}
                        >
                          <PencilSimpleIcon />
                        </button>
                        <button
                          className="ev-round"
                          aria-label={'Delete expense ' + x.title}
                          onClick={() =>
                            s.confirm(
                              'Delete ' + x.title + ' and recalculate balances?',
                              'Delete expense',
                              () =>
                                onChange({ ...e, expenses: e.expenses.filter((item) => item.id !== x.id) }),
                            )
                          }
                        >
                          <TrashIcon />
                        </button>
                      </>
                    )}
                  </div>
                  <small>
                    {x.category} · {x.estimated ? 'Estimate' : 'Paid by ' + name(x.payer)} ·{' '}
                    {labels[x.method]}
                  </small>
                  <details>
                    <summary>Split details</summary>
                    {Object.entries(x.shares).map(([id, amount]) => (
                      <div key={id} className="ev-line">
                        <span>
                          {name(id)} {x.percentages && '(' + decimal(x.percentages[id]) + '%)'}
                        </span>
                        <strong>{format(amount)}</strong>
                      </div>
                    ))}
                  </details>
                </div>
              )
            })}
          </article>
          {(transfers.length > 0 || e.settlements.length > 0) && (
            <article className="ev-panel">
              <h3>Settle up</h3>
              <p>These are suggested reimbursements. Recording a transfer does not move money.</p>
              {transfers.map((t) => (
                <div className="ev-cost" key={t.from + '_' + t.to}>
                  <div className="ev-line">
                    <strong>
                      {name(t.from)} <ArrowRightIcon /> {name(t.to)}
                    </strong>
                    <b>{format(t.amount)}</b>
                  </div>
                  {(host || viewer.id === t.from || viewer.id === t.to) && !cancelled && (
                    <button
                      className="ev-link"
                      onClick={() =>
                        s.confirm(
                          'Record ' + format(t.amount) + ' from ' + name(t.from) + ' to ' + name(t.to) + '?',
                          'Record transfer',
                          () => onChange({ ...e, settlements: [...e.settlements, t] }),
                        )
                      }
                    >
                      <CheckIcon weight="bold" />
                      Mark settled
                    </button>
                  )}
                </div>
              ))}
              {e.settlements.map((t, i) => (
                <div className="ev-line ev-cost" key={i}>
                  <small>
                    Recorded · {name(t.from)} → {name(t.to)} · {format(t.amount)}
                  </small>
                  {!cancelled && (host || viewer.id === t.from || viewer.id === t.to) && (
                    <button
                      className="ev-link"
                      onClick={() =>
                        s.confirm('Undo the recorded transfer?', 'Undo', () =>
                          onChange({ ...e, settlements: e.settlements.filter((_, index) => index !== i) }),
                        )
                      }
                    >
                      Undo
                    </button>
                  )}
                </div>
              ))}
            </article>
          )}
        </div>
        <article className="ev-panel">
          <h3>Balances</h3>
          {e.participants.map((p) => (
            <div className="ev-line ev-cost" key={p.id}>
              <div>
                <strong>{p.name}</strong>
                <small>
                  Paid {format(breakdown[p.id].paid)} · Share {format(breakdown[p.id].share)}
                </small>
              </div>
              <span className={balances[p.id] < 0 ? 'ev-warn' : ''}>
                {balances[p.id] > 0
                  ? 'Gets ' + format(balances[p.id])
                  : balances[p.id] < 0
                    ? 'Owes ' + format(-balances[p.id])
                    : 'Even'}
              </span>
            </div>
          ))}
          {paid > 0 && !outstanding && (
            <p role="status" className={'lg-settled' + (sparkle ? ' lg-spark' : '')}>
              <CheckIcon weight="bold" /> All settled! {sparkle && <CoinBurst />}
            </p>
          )}
        </article>
      </div>
      {s.mode === 'cloud' && <FinanceHistory session={s} />}
      {edit !== undefined && !cancelled && (
        <EditExpense session={s} expense={edit} close={() => setEdit(undefined)} />
      )}
      {budget && host && !cancelled && <Budget session={s} close={() => setBudget(false)} />}
    </section>
  )
}

function Budget({ session: s, close }: { session: Session; close: () => void }) {
  const { event: e } = s
  const [currency, setCurrency] = useState(e.currency)
  const [unit, setUnit] = useState<'total' | 'person'>('total')
  const [error, setError] = useState('')
  const locked = !!(e.expenses.length || e.settlements.length || e.savings)
  return (
    <Modal title="Event budget" close={close}>
      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          try {
            const raw = String(new FormData(ev.currentTarget).get('amount') ?? '').trim()
            const value = raw ? parseAmount(raw, currency) : 0
            const budget = unit === 'total' ? value : value * e.participants.length
            if (!Number.isSafeInteger(budget) || budget > 1e12) throw Error('The total budget is too large.')
            s.onChange({ ...e, currency, budget, budgetSet: raw !== '' })
            close()
          } catch (err) {
            setError((err as Error).message)
          }
        }}
      >
        <label>
          Currency
          <select value={currency} disabled={locked} onChange={(ev) => setCurrency(ev.target.value)}>
            {Array.from(
              new Set([
                e.currency,
                'USD',
                'EUR',
                'GBP',
                'CAD',
                'AUD',
                'BRL',
                'INR',
                'JPY',
                'MXN',
                'CHF',
                'CNY',
                'KRW',
                'AED',
                'EGP',
                'SAR',
                'KWD',
              ]),
            ).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <div className="ev-row">
          <Choice selected={unit === 'total'} value="Group total" onClick={() => setUnit('total')} />
          <Choice selected={unit === 'person'} value="Per person" onClick={() => setUnit('person')} />
        </div>
        <label>
          {unit === 'total' ? 'Budget' : 'Budget per person'} ({currency})
          <input
            key={currency + unit}
            inputMode="decimal"
            name="amount"
            placeholder="No limit"
            defaultValue={
              hasBudget(e) && currency === e.currency
                ? decimal(
                    unit === 'total' ? e.budget : Math.round(e.budget / e.participants.length),
                    currency,
                  )
                : ''
            }
          />
        </label>
        <small>
          {unit === 'person' ? 'Applies to the current ' + e.participants.length + ' invitees. ' : ''}
          Leave blank for no limit. Enter zero to plan a free event.{' '}
          {locked
            ? 'The currency is fixed while costs, transfers or a savings goal exist.'
            : 'Changing currency does not convert amounts.'}
        </small>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="ev-btn">
          Save budget
        </button>
      </form>
    </Modal>
  )
}

function EditExpense({
  session: s,
  expense: x,
  close,
}: {
  session: Session
  expense: Expense | null
  close: () => void
}) {
  const { event: e, viewer } = s
  const [estimated, setEstimated] = useState(x?.estimated ?? false)
  const [method, setMethod] = useState<Split>(x?.method ?? 'equal')
  const [ids, setIds] = useState<string[]>(
    x ? Object.keys(x.shares) : e.participants.filter((p) => e.rsvp[p.id] !== 'declined').map((p) => p.id),
  )
  const [error, setError] = useState('')
  const currency = e.currency
  function save(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    try {
      const data = new FormData(ev.currentTarget),
        get = (key: string) => String(data.get(key) ?? '').trim()
      if (!get('title')) throw Error('Give the expense a name.')
      const amount = parseAmount(get('amount'), currency)
      const weights =
        method === 'equal'
          ? {}
          : Object.fromEntries(
              ids.map((id) => [
                id,
                parseAmount(get('split-' + id), method === 'percentage' ? 'USD' : currency),
              ]),
            )
      const shares = splitExpense(amount, ids, method, weights)
      const item: Expense = {
        id: x?.id ?? newId(),
        by: x?.by ?? viewer.id,
        title: get('title'),
        amount,
        category: get('category') as Expense['category'],
        payer: get('payer'),
        estimated,
        method,
        shares,
        percentages: method === 'percentage' ? weights : undefined,
      }
      s.onChange({
        ...e,
        expenses: x ? e.expenses.map((old) => (old.id === x.id ? item : old)) : [item, ...e.expenses],
      })
      close()
    } catch (error) {
      setError((error as Error).message)
    }
  }
  return (
    <Modal title={x ? 'Edit expense' : 'Add expense'} close={close}>
      <form onSubmit={save}>
        <div className="ev-row">
          <Choice value="Paid" selected={!estimated} onClick={() => setEstimated(false)} />
          <Choice value="Estimate" selected={estimated} onClick={() => setEstimated(true)} />
        </div>
        <label>
          Description
          <input
            name="title"
            placeholder="Drinks and snacks"
            required
            maxLength={96}
            defaultValue={x?.title}
          />
        </label>
        <div className="ev-fields">
          <label>
            Amount ({currency})
            <input
              name="amount"
              inputMode="decimal"
              required
              placeholder={decimal(0, currency)}
              defaultValue={x ? decimal(x.amount, currency) : ''}
            />
          </label>
          <label>
            Category
            <select name="category" defaultValue={x?.category}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          {estimated ? 'Expected payer' : 'Paid by'}
          <select name="payer" defaultValue={x?.payer ?? viewer.id}>
            {e.participants.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="ev-row">
          {(Object.keys(labels) as Split[]).map((key) => (
            <Choice key={key} value={labels[key]} selected={key === method} onClick={() => setMethod(key)} />
          ))}
        </div>
        <fieldset>
          <legend>Split between</legend>
          {e.participants.map((p) => {
            const checked = ids.includes(p.id)
            const initial = method === 'percentage' ? x?.percentages?.[p.id] : x?.shares[p.id]
            return (
              <div className="ev-fields" key={p.id}>
                <label className="ev-tick">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(ev) =>
                      setIds(ev.target.checked ? [...ids, p.id] : ids.filter((id) => id !== p.id))
                    }
                  />
                  {p.name}
                </label>
                {method !== 'equal' && checked && (
                  <input
                    aria-label={p.name + ' share ' + (method === 'percentage' ? 'percent' : currency)}
                    key={method}
                    name={'split-' + p.id}
                    required
                    inputMode="decimal"
                    placeholder={method === 'percentage' ? '%' : currency}
                    defaultValue={
                      initial != null ? decimal(initial, method === 'percentage' ? 'USD' : currency) : ''
                    }
                  />
                )}
              </div>
            )
          })}
        </fieldset>
        {method !== 'equal' && (
          <small>
            Use up to {method === 'percentage' ? 2 : digits(currency)} decimal places.{' '}
            {method === 'percentage' ? 'Shares must total 100%.' : 'Shares must match the full amount.'}
          </small>
        )}
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="ev-btn">
          Save expense
        </button>
      </form>
    </Modal>
  )
}

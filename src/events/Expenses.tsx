import { useState, type FormEvent } from 'react'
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
  money,
  parseAmount,
  splitExpense,
  suggestSettlements,
  summarize,
  type Expense,
  type Split,
} from './money'
import { Choice, Empty, Modal, type Session } from './shared'

const colors = ['#c1fa4c', '#ff7139', '#83dcf5', '#ffe580', '#ffb795', '#38c87a']
const labels: Record<Split, string> = { equal: 'Equal', custom: 'Amounts', percentage: 'Percentages' }
export function Expenses({ session: s }: { session: Session }) {
  const { event: e, host, viewer, name, onChange, cancelled } = s
  const [edit, setEdit] = useState<Expense | null>()
  const [budget, setBudget] = useState(false)
  const { balances, paid, planned, spending } = summarize(e)
  const transfers = suggestSettlements(balances)
  const format = (n: number) => money(n, e.currency)
  return (
    <section className="ev-stack">
      <div className="ev-line">
        <h2>Expenses</h2>
        <div className="ev-row">
          <button
            className="ev-link"
            onClick={() => download('freewhen-expenses.csv', expenseCSV(e), 'text/csv')}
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
      <div className="ev-finance">
        <div className="ev-line">
          <div>
            <small>Paid so far · {e.currency}</small>
            <h2>{format(paid)}</h2>
          </div>
          <div>
            <small>{e.budget ? 'Event budget' : 'No budget set'}</small>
            {e.budget > 0 && <h3>{format(e.budget)}</h3>}
            {host && !cancelled && (
              <button className="ev-link" onClick={() => setBudget(true)}>
                <PencilSimpleIcon />
                {e.budget ? 'Edit budget' : 'Set budget'}
              </button>
            )}
          </div>
        </div>
        <div className="ev-meter">
          {categories.map((key, i) => (
            <i
              key={key}
              style={{
                width: (100 * (spending[key] ?? 0)) / Math.max(1, paid + planned, e.budget) + '%',
                background: colors[i],
              }}
            />
          ))}
          <i
            style={{
              width: (100 * planned) / Math.max(1, paid + planned, e.budget) + '%',
              background: '#fffdf899',
            }}
          />
        </div>
        <div className="ev-row">
          {categories.map(
            (key, i) =>
              spending[key] > 0 && (
                <small key={key}>
                  <i style={{ background: colors[i] }} />
                  {key} {format(spending[key])}
                </small>
              ),
          )}
          {planned > 0 && (
            <small>
              <i style={{ background: '#fffdf899' }} />
              Estimated {format(planned)}
            </small>
          )}
        </div>
        <div className="ev-line">
          {e.budget > 0 ? (
            <>
              <strong>
                {format(Math.abs(e.budget - paid - planned))}{' '}
                {paid + planned > e.budget ? 'over budget' : 'left'}
                {planned > 0 ? ' incl. estimates' : ''}
              </strong>
              <small>About {format(Math.round(e.budget / e.participants.length))} budget per invitee</small>
            </>
          ) : (
            <small>Estimates count toward the budget. Only paid items affect balances.</small>
          )}
        </div>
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
                          'Record ' +
                            format(t.amount) +
                            ' from ' +
                            name(t.from) +
                            ' to ' +
                            name(t.to) +
                            '?',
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
              <strong>{p.name}</strong>
              <span className={balances[p.id] < 0 ? 'ev-warn' : ''}>
                {balances[p.id] > 0
                  ? 'Gets ' + format(balances[p.id])
                  : balances[p.id] < 0
                    ? 'Owes ' + format(-balances[p.id])
                    : 'Even'}
              </span>
            </div>
          ))}
          {paid > 0 && !transfers.length && <p role="status">All settled!</p>}
        </article>
      </div>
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
  const locked = !!(e.expenses.length || e.settlements.length)
  return (
    <Modal title="Event budget" close={close}>
      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          try {
            const raw = String(new FormData(ev.currentTarget).get('amount') ?? '')
            const value = parseAmount(raw, currency)
            const budget = unit === 'total' ? value : value * e.participants.length
            if (!Number.isSafeInteger(budget) || budget > 1e12)
              throw Error('The total budget is too large.')
            s.onChange({ ...e, currency, budget })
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
            required
            defaultValue={
              currency === e.currency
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
          {locked
            ? 'Remove all costs and transfers to change currency.'
            : 'Currency changes do not convert amounts. Enter zero to clear the budget.'}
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
            <Choice
              key={key}
              value={labels[key]}
              selected={key === method}
              onClick={() => setMethod(key)}
            />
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

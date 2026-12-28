import type { PlanEvent } from './domain.ts'

export const categories = ['Food', 'Travel', 'Tickets', 'Supplies', 'Stay', 'Other'] as const
export type Split = 'equal' | 'custom' | 'percentage'
export type Expense = {
  id: string
  by: string
  payer: string
  title: string
  category: (typeof categories)[number]
  amount: number
  estimated: boolean
  method: Split
  shares: Record<string, number>
  percentages?: Record<string, number>
}
export type Transfer = { from: string; to: string; amount: number }
export function digits(currency: string) {
  return (
    new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  )
}
export function decimal(minor: number, currency = 'USD') {
  const places = digits(currency),
    raw = String(Math.abs(minor)).padStart(places + 1, '0')
  return (minor < 0 ? '-' : '') + (places ? raw.slice(0, -places) + '.' + raw.slice(-places) : raw)
}
export function money(minor: number, currency: string) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(
    minor / 10 ** digits(currency),
  )
}
// Inputs are converted from decimal strings once. Percentages use integer basis points.
export function parseAmount(raw: string, currency = 'USD') {
  const text = raw.trim()
  const [whole, fraction = ''] = text.split('.')
  const places = digits(currency)
  if (!/^([0-9]+(\.[0-9]*)?|\.[0-9]+)$/.test(text) || fraction.length > places)
    throw Error('Enter a non-negative number with up to ' + places + ' decimal places.')
  const minor = Number(whole + fraction.padEnd(places, '0'))
  if (!Number.isSafeInteger(minor) || minor > 1_000_000_000_000) throw Error('Enter a smaller amount.')
  return minor
}
export function splitExpense(
  amount: number,
  ids: string[],
  method: Split,
  values: Record<string, number> = {},
): Record<string, number> {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw Error('Enter an amount above zero.')
  if (!ids.length || new Set(ids).size !== ids.length)
    throw Error('Choose the people sharing this expense.')
  const weights = method === 'equal' ? ids.map(() => 1) : ids.map((id) => values[id])
  if (weights.some((n) => !Number.isSafeInteger(n) || n < 0))
    throw Error('Check the amount for each person.')
  const total = weights.reduce((n, m) => n + m, 0)
  if (method === 'custom') {
    if (total !== amount) throw Error('The shares must add up to the amount.')
    return Object.fromEntries(ids.map((id, i) => [id, weights[i]]))
  }
  if (method === 'percentage' && total !== 10000) throw Error('Percentages must add up to 100%.')
  // Assign whole pennies first, then one to each highest remaining fraction.
  // Stable ties follow the displayed participant order.
  const parts = weights.map((w, i) => {
    const product = BigInt(w) * BigInt(amount)
    return { index: i, share: Number(product / BigInt(total)), remainder: Number(product % BigInt(total)) }
  })
  const extra = amount - parts.reduce((s, p) => s + p.share, 0)
  ;[...parts]
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
    .slice(0, extra)
    .forEach((p) => p.share++)
  return Object.fromEntries(ids.map((id, i) => [id, parts[i].share]))
}
export function summarize(e: Pick<PlanEvent, 'expenses' | 'participants' | 'settlements'>) {
  const balances: Record<string, number> = Object.fromEntries(e.participants.map((p) => [p.id, 0]))
  const breakdown = Object.fromEntries(e.participants.map((p) => [p.id, { paid: 0, share: 0 }]))
  const spending: Record<string, number> = {}
  let paid = 0,
    planned = 0
  for (const x of e.expenses) {
    if (x.estimated) {
      planned += x.amount
      continue
    }
    paid += x.amount
    spending[x.category] = (spending[x.category] ?? 0) + x.amount
    balances[x.payer] += x.amount
    breakdown[x.payer].paid += x.amount
    for (const [id, cost] of Object.entries(x.shares)) {
      balances[id] -= cost
      breakdown[id].share += cost
    }
  }
  for (const s of e.settlements) {
    balances[s.from] += s.amount
    balances[s.to] -= s.amount
  }
  return { paid, planned, balances, spending, breakdown }
}
export function suggestSettlements(balances: Record<string, number>): Transfer[] {
  const rows = Object.entries(balances).map(([id, n]) => ({ id, n }))
  if (rows.some((r) => !Number.isSafeInteger(r.n)) || rows.reduce((s, p) => s + p.n, 0) !== 0)
    throw Error('The balances do not reconcile.')
  const creditors = rows.filter((p) => p.n > 0).sort((a, b) => b.n - a.n)
  const debtors = rows.filter((p) => p.n < 0).sort((a, b) => a.n - b.n)
  const payments: Transfer[] = []
  let i = 0,
    j = 0
  while (i < creditors.length && j < debtors.length) {
    const a = debtors[j],
      b = creditors[i],
      amount = Math.min(-a.n, b.n)
    payments.push({ from: a.id, to: b.id, amount })
    a.n += amount
    b.n -= amount
    if (!b.n) i++
    if (!a.n) j++
  }
  return payments
}
function cell(raw: string) {
  const value = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw
  return '"' + value.replaceAll('"', '""') + '"'
}
// Older plans used zero to mean “unset”. New plans may explicitly aim to spend nothing.
export function hasBudget(event: Pick<PlanEvent, 'budget' | 'budgetSet'>) {
  return event.budget > 0 || (event.budgetSet === true && event.budget === 0)
}

export function usage(paid: number, event: Pick<PlanEvent, 'budget' | 'budgetSet'>) {
  if (!hasBudget(event))
    return { level: 'unset', fill: 0, percent: null, remaining: null, over: 0 } as const
  const remaining = event.budget - paid
  const percent = event.budget ? (paid / event.budget) * 100 : null
  const level =
    remaining < 0 ? 'over' : percent === null || percent < 75 ? 'low' : percent < 90 ? 'watch' : 'near'
  return {
    level,
    percent,
    fill: remaining < 0 ? 100 : (percent ?? 0),
    remaining: Math.max(remaining, 0),
    over: Math.max(0, -remaining),
  } as const
}

export function expenseCSV(e: PlanEvent) {
  const name = (id: string) => e.participants.find((p) => p.id === id)?.name ?? 'Former participant'
  const amount = (n: number) => decimal(n, e.currency)
  const { balances, paid, planned } = summarize(e)
  const rows = [
    [cell(e.title), e.currency],
    ['Budget', hasBudget(e) ? amount(e.budget) : 'Not set'],
    ['Paid', amount(paid)],
    ['Outstanding estimates', amount(planned)],
    [],
    [
      'Expense',
      'Category',
      'Status',
      'Payer',
      'Amount',
      ...e.participants.map((p) => cell(p.name + ' share')),
    ],
    ...e.expenses.map((x) => [
      cell(x.title),
      x.category,
      x.estimated ? 'Estimated' : 'Paid',
      cell(name(x.payer)),
      amount(x.amount),
      ...e.participants.map((p) => amount(x.shares[p.id] ?? 0)),
    ]),
    [],
    ['Participant', 'Net balance'],
    ...Object.entries(balances).map(([id, n]) => [cell(name(id)), amount(n)]),
    [],
    ['From', 'To', 'Amount', 'Status'],
    ...e.settlements.map((s) => [cell(name(s.from)), cell(name(s.to)), amount(s.amount), 'Recorded']),
    ...suggestSettlements(balances).map((s) => [
      cell(name(s.from)),
      cell(name(s.to)),
      amount(s.amount),
      'Suggested',
    ]),
  ]
  return rows.map((row) => row.join(',')).join('\r\n')
}

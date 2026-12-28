import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEvent } from './domain.ts'
import { usage, parseAmount, summarize, suggestSettlements, expenseCSV } from './money.ts'
import { changeSavings, progress } from './savings.ts'

const people = ['Ada', 'Noa', 'Kai'].map((name, avatar) => ({ name, id: name, avatar }))
const sample = () =>
  createEvent({
    owner: people[0],
    participants: people,
    title: 'Trip',
    start: Date.now(),
    duration: 120,
    currency: 'KWD',
  })
const funded = (target = 1000) =>
  changeSavings(sample(), 'Ada', { kind: 'goal', title: 'Trip fund', target })

test('budget colors change at exact boundaries and zero differs from unset', () => {
  const e = sample()
  assert.equal(usage(20, e).remaining, null)
  assert.equal(usage(20, { budget: 0 }).level, 'unset')
  const free = { ...e, budgetSet: true }
  assert.deepEqual(usage(0, free), { level: 'low', percent: null, over: 0, fill: 0, remaining: 0 })
  assert.deepEqual(usage(3, free), { level: 'over', percent: null, over: 3, fill: 100, remaining: 0 })
  assert.ok(expenseCSV(free).includes('Budget,0.000'))
  assert.ok(expenseCSV(e).includes('Budget,Not set'))
  assert.deepEqual(
    [749, 750, 899, 900, 1000, 1001].map((n) => usage(n, { budget: 1000 }).level),
    ['low', 'watch', 'watch', 'near', 'near', 'over'],
  )
})

test('paid and owed stay independent of estimates, savings and reimbursements', () => {
  const e = changeSavings(funded(), 'Noa', { kind: 'add', member: 'Noa', amount: 256 })
  e.expenses.push({
    id: '1',
    title: 'Lunch',
    amount: 999,
    payer: 'Ada',
    by: 'Ada',
    category: 'Food',
    method: 'equal',
    shares: { Noa: 333, Kai: 333, Ada: 333 },
    estimated: false,
  })
  e.expenses.push({ ...e.expenses[0], id: '2', estimated: true })
  const result = summarize(e)
  assert.equal(result.paid, 999)
  assert.equal(result.planned, 999)
  assert.deepEqual(result.breakdown.Ada, { paid: 999, share: 333 })
  assert.deepEqual(result.breakdown.Noa, { paid: 0, share: 333 })
  assert.deepEqual(result.balances, { Noa: -333, Ada: 666, Kai: -333 })
  e.settlements = suggestSettlements(result.balances)
  assert.deepEqual(summarize(e).balances, { Noa: 0, Ada: 0, Kai: 0 })
  assert.equal(progress(e.savings!).saved, 256)
})

test('saved amounts stay in integer units, with a permanent first crossing across edits and reloads', () => {
  let e = funded()
  for (const [member, amount] of [
    ['Ada', '0.375'],
    ['Noa', '0.224'],
    ['Noa', '0.400'],
  ]) {
    e = changeSavings(e, member, { kind: 'add', member, amount: parseAmount(amount, e.currency) })
  }
  assert.equal(progress(e.savings!).remaining, 1)
  assert.equal(progress(e.savings!).byMember.get('Noa'), 624)
  assert.equal(e.savings!.reached, false)
  const id = e.savings!.entries[0].id
  e = changeSavings(e, 'Noa', { kind: 'edit', id, amount: 401 })
  assert.equal(progress(e.savings!).complete, true)
  assert.equal(e.savings!.reached, true)
  e = changeSavings(JSON.parse(JSON.stringify(e)), 'Ada', { kind: 'remove', id })
  assert.equal(progress(e.savings!).complete, false)
  assert.equal(e.savings!.reached, true)
  e = changeSavings(e, 'Ada', { kind: 'goal', title: 'New target', target: 500 })
  assert.equal(progress(e.savings!).percent, 100)
  assert.equal(progress(e.savings!).remaining, 0)
  assert.equal(progress(e.savings!).saved, 599)
})

test('savings permissions and validation reject invalid contributions and non-empty deletion', () => {
  const e = funded()
  for (const amount of [0, -1, 1.2, Infinity, NaN, 1e12 + 1]) {
    assert.throws(() => changeSavings(e, 'Ada', { kind: 'add', member: 'Ada', amount }))
    assert.throws(() => funded(amount))
  }
  assert.throws(() => changeSavings(e, 'Kai', { kind: 'goal', title: 'Trip', target: 1 }))
  assert.throws(() => changeSavings(e, 'Noa', { kind: 'add', member: 'Kai', amount: 100 }))
  assert.throws(() => changeSavings(e, 'Ada', { kind: 'add', member: 'Unknown', amount: 100 }))
  const withEntry = changeSavings(e, 'Ada', { kind: 'add', member: 'Noa', amount: 1e12 })
  const id = withEntry.savings!.entries[0].id
  assert.throws(() => changeSavings(withEntry, 'Ada', { kind: 'add', member: 'Kai', amount: 1 }))
  assert.throws(() => changeSavings(withEntry, 'Kai', { kind: 'edit', id, amount: 200 }))
  assert.throws(() => changeSavings(withEntry, 'Ada', { kind: 'clear' }))
  assert.throws(() => changeSavings({ ...withEntry, status: 'cancelled' }, 'Ada', { kind: 'remove', id }))
  assert.equal(
    changeSavings(changeSavings(withEntry, 'Noa', { kind: 'remove', id }), 'Ada', { kind: 'clear' })
      .savings,
    undefined,
  )
})

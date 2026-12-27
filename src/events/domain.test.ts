import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  canAccess,
  canManage,
  castVote,
  createEvent,
  editMessage,
  post,
  removeParticipant,
  rsvpTo,
  unreadCount,
  type PlanEvent,
} from './domain.ts'
import {
  parseAmount,
  decimal,
  splitExpense,
  summarize,
  suggestSettlements,
  expenseCSV,
  type Expense,
} from './money.ts'
import { eventICS, parseTime, timeInput } from './calendar.ts'

const people = ['Alex', 'Maya', 'Daniel', 'Sofia'].map((id, avatar) => ({ id, name: id, avatar }))
const ids = people.map((p) => p.id)
const sample = () =>
  createEvent({
    title: 'Picnic',
    owner: people[0],
    participants: people,
    start: Date.UTC(2026, 5, 25, 17),
    duration: 120,
  })
function expense(amount: number, payer: string): Expense {
  return {
    amount,
    id: payer,
    payer,
    by: payer,
    title: 'Food',
    estimated: false,
    method: 'equal',
    shares: splitExpense(amount, ids, 'equal'),
    category: 'Food',
  }
}
test('event access, RSVP and removal respect ownership, paid history and cancelled plans', () => {
  let e = sample()
  assert.equal(e.participants.length, 4)
  assert.ok(
    canManage(e, 'Alex') && canAccess(e, 'Maya') && !canManage(e, 'Sofia') && !canAccess(e, 'Nobody'),
  )
  assert.equal(rsvpTo(e, 'Nobody', 'going'), e)
  e = rsvpTo(e, 'Daniel', 'maybe')
  assert.equal(e.rsvp.Daniel, 'maybe')
  assert.equal(removeParticipant(e, 'Maya', 'Daniel'), e)
  assert.equal(removeParticipant(e, 'Alex', 'Alex'), e)
  e.expenses = [expense(500, 'Sofia')]
  assert.equal(removeParticipant(e, 'Alex', 'Daniel'), e)
  e.expenses = []
  e = removeParticipant(e, 'Alex', 'Daniel')
  assert.equal(e.rsvp.Daniel, undefined)
  e.status = 'cancelled'
  assert.equal(rsvpTo(e, 'Sofia', 'going'), e)
  assert.equal(post(e, 'Maya', 'hi'), e)
})
test('chat author, membership, announcements and unread handling', () => {
  let e = sample()
  assert.equal(post(e, 'Nobody', 'hi'), e)
  assert.equal(post(e, 'Maya', 'hi', { announcement: true }), e)
  e = post(e, 'Alex', 'new location', { announcement: true })
  assert.equal(unreadCount(e, 'Alex'), 0)
  assert.equal(unreadCount(e, 'Maya'), 1)
  assert.equal(unreadCount(e, 'Nobody'), 0)
  const id = e.messages[0].id
  assert.equal(editMessage(e, 'Maya', id, null), e)
  assert.equal(editMessage(e, 'Alex', id, 'changed').messages[0].text, 'changed')
  assert.equal(editMessage(e, 'Alex', id, null).messages.length, 0)
})
test('one or multiple poll votes can change until a deadline', () => {
  let e: PlanEvent = sample()
  e.polls = [
    {
      id: 'x',
      author: 'Alex',
      title: 'Where?',
      options: ['A', 'B'],
      multiple: false,
      anonymous: false,
      closed: false,
      deadline: 50,
      votes: {},
    },
  ]
  assert.equal(castVote(e, 'Maya', 'x', 0, 50), e)
  assert.equal(castVote(e, 'Nobody', 'x', 0, 48), e)
  e = castVote(castVote(e, 'Maya', 'x', 0, 46), 'Maya', 'x', 1, 47)
  assert.deepEqual(e.polls[0].votes, { Maya: [1] })
  e.polls[0].multiple = true
  e = castVote(e, 'Maya', 'x', 0, 48)
  assert.deepEqual(e.polls[0].votes.Maya, [1, 0])
  assert.deepEqual(castVote(e, 'Maya', 'x', 1, 49).polls[0].votes.Maya, [0])
})
test('minor units include zero- and three-place currencies and reject invalid amounts', () => {
  assert.equal(parseAmount('2.10'), 210)
  assert.equal(parseAmount('23', 'JPY'), 23)
  assert.equal(parseAmount('4.002', 'KWD'), 4002)
  assert.equal(decimal(3, 'KWD'), '0.003')
  for (const n of ['-1', '1.001', '2..5', '1e5', '']) assert.throws(() => parseAmount(n))
})
test('integer splits reconcile and reject missing shares', () => {
  assert.deepEqual(splitExpense(1001, ids, 'equal'), { Alex: 251, Maya: 250, Daniel: 250, Sofia: 250 })
  assert.deepEqual(
    splitExpense(17, ids, 'percentage', { Alex: 4000, Maya: 3000, Daniel: 2000, Sofia: 1000 }),
    { Alex: 7, Maya: 5, Daniel: 3, Sofia: 2 },
  )
  assert.deepEqual(splitExpense(400, ids, 'custom', { Alex: 100, Maya: 200, Daniel: 99, Sofia: 1 }), {
    Alex: 100,
    Maya: 200,
    Daniel: 99,
    Sofia: 1,
  })
  assert.throws(() => splitExpense(100, ['a', 'b'], 'custom', { a: 50, b: 30 }))
  assert.throws(() => splitExpense(100, ['a', 'b'], 'percentage', { a: 50, b: 50 }))
  assert.throws(() => splitExpense(100, [], 'equal'))
  for (let amount = 1; amount <= 1005; amount += 11) {
    const shares = splitExpense(amount, ids, 'percentage', {
      Alex: 3333,
      Maya: 3333,
      Daniel: 3333,
      Sofia: 1,
    })
    assert.equal(
      Object.values(shares).reduce((a, b) => a + b, 0),
      amount,
    )
  }
})
test('multiple payers and estimates yield exact settlements, even after editing', () => {
  const e = sample()
  e.expenses = [
    expense(6000, 'Alex'),
    expense(4000, 'Maya'),
    expense(2000, 'Daniel'),
    { ...expense(350, 'Sofia'), estimated: true },
  ]
  const { paid, balances, planned } = summarize(e)
  assert.equal(paid, 12000)
  assert.equal(planned, 350)
  assert.deepEqual(balances, { Alex: 3000, Maya: 1000, Daniel: -1000, Sofia: -3000 })
  const transfers = suggestSettlements(balances)
  assert.deepEqual(transfers, [
    { from: 'Sofia', to: 'Alex', amount: 3000 },
    { from: 'Daniel', to: 'Maya', amount: 1000 },
  ])
  e.settlements = transfers
  assert.deepEqual(suggestSettlements(summarize(e).balances), [])
  e.expenses[0] = expense(5995, 'Alex')
  e.settlements.push(...suggestSettlements(summarize(e).balances))
  assert.ok(Object.values(summarize(e).balances).every((n) => n === 0))
  assert.throws(() => suggestSettlements({ a: 100, b: -21 }))
  e.title = '=HYPERLINK()'
  assert.ok(expenseCSV(e).startsWith('"\'=HYPERLINK()'))
})
test('event inputs reject DST gaps, resolve folds and export safe calendar files', () => {
  const z = 'America/New_York'
  assert.throws(() => parseTime('2026-03-08T02:30', z))
  assert.equal(parseTime('2026-11-01T01:30', z), Date.UTC(2026, 10, 1, 5, 30))
  assert.equal(timeInput(Date.UTC(2026, 11, 31, 22), 'Asia/Tokyo'), '2027-01-01T07:00')
  const e = sample()
  e.title = 'Location, here; now\nATTENDEE:other'
  e.description = '長'.repeat(160)
  const ics = eventICS(e)
  assert.match(ics, /DTEND:20260625T190000Z/)
  assert.ok(!ics.includes('\nATTENDEE:'))
  assert.ok(ics.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75))
})

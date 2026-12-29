// Embedded PostgreSQL only. Synthetic auth rows and request claims live in memory.
import { PGlite } from '@electric-sql/pglite'
import { readdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { activities } from '../src/discovery/catalog.ts'
import { changesFor } from '../src/data/patch.ts'
import { profile, block } from '../src/data/model.ts'
import { createEvent, castVote, post, rsvpTo } from '../src/events/domain.ts'

const db = new PGlite()
const uuid = () => crypto.randomUUID()
const [a, b, c] = [uuid(), uuid(), uuid()]
const first = async (sql, params = []) => (await db.query(sql, params)).rows[0]
const as = async (person) => {
  await db.exec('set role authenticated')
  await first("select set_config('request.jwt.claim.sub', $1, false)", [person])
}
const read = async (room = null, ticket = null) =>
  (await first('select public.fw_read($1,$2) as data', [room, ticket])).data
const apply = async (changes, room = null, ticket = null) =>
  (await first('select public.fw_apply($1,$2,$3) as data', [JSON.stringify(changes), room, ticket])).data
const save = (kind, before, after, ...args) => apply([{ kind, before, after }], ...args)
const denied = async (attempt, code = '42501') => assert.rejects(attempt, (e) => e.code === code)
const founder = profile('Sunny', 'sunny', 0, 'UTC', 'Weekends', a)
const friend = profile('River', 'river', 1, 'UTC', 'Evenings', b)
const other = profile('Sky', 'sky', 2, 'UTC', 'Evenings', c)

async function check() {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid$$;
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;
  `)
  for (const id of [a, b, c]) await first('insert into auth.users values($1)', [id])
  const dir = new URL('../supabase/migrations/', import.meta.url)
  for (const path of (await readdir(dir)).filter((p) => p.endsWith('.sql')).sort()) {
    await db.exec(await readFile(new URL(path, dir), 'utf8'))
  }
  const cards = (await db.query('select id from fw.vibe_catalog')).rows.map((r) => r.id).sort()
  assert.deepEqual(cards, activities.map((o) => o.id).sort())
  const financeLog = async (id, prior = null) =>
    (await first('select public.fw_finance_log($1,$2) as rows', [id, prior])).rows
  const social = async (op, args) =>
    (await first('select public.fw_social($1,$2) as data', [op, JSON.stringify(args)])).data
  const rounds = async () => (await first('select public.fw_vibe_list() list')).list
  const open = async (people, deck, start = null, end = null) =>
    (await first('select public.fw_vibe_open($1,$2,$3,$4) id', [people, deck, start, end])).id
  const castSession = async (id, votes) =>
    first('select public.fw_vibe_cast($1,$2)', [id, JSON.stringify(votes)])
  const closeSession = async (id) => first('select public.fw_vibe_close($1)', [id])
  console.log('PASS migration')
  assert.equal(
    (await first("select count(*) as n from pg_tables where schemaname='fw' and not rowsecurity")).n,
    0,
  )
  await db.exec('set role anon')
  await denied(read())
  await denied(rounds())
  await denied(apply([]))
  await as('')
  await denied(read())
  await denied(first('select * from fw.profiles'))
  await denied(first('select * from fw.plans'))
  await denied(first('select * from fw.secret_requests'))
  await denied(first('select * from fw.notifications'))
  await denied(first('select * from fw.vibe_sessions'))
  await denied(first('select * from fw.vibe_votes'))
  await denied(first('select fw.require(true)'))
  await denied(first('select * from fw.poll_votes'))
  await denied(first('update public.fw_sync set revision=999'))
  console.log('PASS restricted roles')
  founder.notes[a] = 'private'
  founder.saved = ['cafe']
  founder.free = { activity: 'Coffee', until: Date.now() + 600_000 }
  founder.privacy.now = 'Only me'
  founder.privacy.availability = 'Selected'
  founder.privacy.selected = [b]
  founder.exceptions = { '2031-03-15': [4, 8, 12] }
  founder.privacy.secret = friend.privacy.secret = true
  for (const p of [founder, friend, other]) {
    await as(p.id)
    const result = await save('profiles', undefined, p)
    assert.deepEqual(
      result.profiles.find((o) => o.id === p.id),
      p,
    )
  }
  await denied(save('profiles', founder, founder), '40001')
  const stranger = (await read()).profiles.find((p) => p.id === a)
  assert.deepEqual(stranger.weekly, [])
  assert.deepEqual(stranger.exceptions, {})
  assert.deepEqual(stranger.saved, [])
  assert.deepEqual(stranger.notes, {})
  assert.equal(stranger.free, undefined)
  assert.equal((await db.query('select * from public.fw_sync')).rows.length, 1)
  console.log('PASS profile isolation and row-level security')

  const request = { from: a, to: b, accepted: false }
  const accepted = { ...request, accepted: true }
  await as(a)
  await denied(save('links', undefined, accepted))
  await save('links', undefined, request)
  await denied(save('links', request, accepted))
  await as(c)
  assert.deepEqual((await read()).links, [])
  await as(b)
  const visible = (await save('links', request, accepted)).profiles.find((p) => p.id === a)
  assert.deepEqual(visible.weekly, founder.weekly)
  assert.deepEqual(visible.exceptions, founder.exceptions)
  assert.equal(visible.free, undefined)
  await denied(save('profiles', visible, { ...visible, name: 'Impersonation' }))
  await denied(save('links', request, accepted), '40001')
  console.log('PASS reciprocal friendship, selected calendar, stale edit rejection')
  const later = Date.now() + 3600_000
  const outgoing = { id: uuid(), from: a, to: b, activity: 'Coffee', expires: later }
  const mismatch = { id: uuid(), from: b, to: a, activity: 'Gaming', expires: later }
  await as(a)
  await save('interests', undefined, outgoing)
  await as(b)
  assert.deepEqual((await read()).interests, [])
  assert.deepEqual((await save('interests', undefined, mismatch)).interests, [mismatch])
  const reciprocal = { ...mismatch, activity: 'Anything' }
  assert.equal((await save('interests', mismatch, reciprocal)).interests.length, 2)
  await denied(save('interests', outgoing, undefined))
  await as(c)
  assert.deepEqual((await read()).interests, [])
  await as(a)
  assert.equal((await read()).interests.length, 2)
  await save('interests', outgoing, undefined)
  await as(b)
  assert.deepEqual((await read()).interests, [reciprocal])
  await denied(save('interests', reciprocal, { ...reciprocal, expires: Date.now() - 1000 }))
  console.log('PASS private interest, mismatch, reciprocal match, withdrawal')

  const delta = async (id, edit) => {
    await as(id)
    const before = await read()
    const after = structuredClone(before)
    edit(
      after,
      after.profiles.find((o) => o.id === id),
    )
    return apply(changesFor(before, after, id))
  }
  const plan = createEvent({
    owner: founder,
    participants: [friend],
    start: later,
    title: 'Picnic',
    duration: 60,
    checklist: ['Bring snacks'],
  })
  await as(a)
  await denied(
    save(
      'events',
      undefined,
      createEvent({
        owner: founder,
        participants: [other],
        start: later,
        title: 'Private event',
        duration: 30,
      }),
    ),
  )
  await save('events', undefined, plan)
  await as(c)
  assert.deepEqual((await read()).events, [])
  await denied(save('events', plan, undefined), '40001')
  await as(b)
  await denied(save('events', plan, undefined))
  await denied(save('events', plan, { ...plan, title: 'Hijacked' }))
  await denied(save('events', plan, post(plan, a, 'Fake message')))
  await denied(save('events', plan, { ...plan, rsvp: { [a]: 'declined' } }))
  const confirmed = rsvpTo(plan, b, 'going')
  const chat = post(confirmed, b, 'Hello!', { announcement: false })
  await denied(save('events', plan, { ...chat, messages: [{ ...chat.messages[0], announcement: true }] }))
  const result = await save('events', plan, chat)
  assert.deepEqual(result.events[0], JSON.parse(JSON.stringify(chat)))
  const react = structuredClone(chat)
  react.messages[0].reactions['👍'] = [b]
  await save('events', chat, react)
  await as(a)
  await denied(save('events', react, chat))
  const poll = {
    id: uuid(),
    title: 'When?',
    author: a,
    options: ['Morning', 'Afternoon'],
    multiple: false,
    anonymous: true,
    closed: false,
    votes: {},
  }
  const event = { ...react, polls: [poll] }
  await save('events', react, event)
  const cast = castVote(event, a, poll.id, 0)
  await save('events', event, cast)
  await as(b)
  const masked = (await read()).events[0]
  assert.ok(!Object.hasOwn(masked.polls[0].votes, a))
  assert.deepEqual(Object.values(masked.polls[0].votes), [[0]])
  const voted = castVote(masked, b, poll.id, 1)
  await save('events', masked, voted)
  const cheat = structuredClone(voted)
  cheat.polls[0].votes[b] = [1, 0]
  await denied(save('events', voted, cheat))
  await as(a)
  const complete = (await read()).events[0]
  assert.deepEqual(complete.polls[0].votes[a], [0])
  assert.equal(Object.keys(complete.polls[0].votes).length, 2)
  console.log('PASS private event participants, RSVP, chat, reactions, anonymous ballots')
  const expense = {
    id: uuid(),
    by: a,
    payer: a,
    title: 'Lunch',
    category: 'Food',
    amount: 1000,
    estimated: false,
    method: 'equal',
    shares: { [a]: 500, [b]: 500 },
  }
  const paid = { ...complete, expenses: [expense] }
  await save('events', complete, paid)
  await as(b)
  const ledger = (await read()).events[0]
  await denied(save('events', ledger, { ...ledger, expenses: [] }))
  const transfer = { from: b, to: a, amount: 500 }
  await save('events', ledger, { ...ledger, settlements: [transfer] })
  await as(a)
  const settled = (await read()).events[0]
  await denied(save('events', settled, { ...settled, expenses: [{ ...expense, amount: 2000 }] }))
  await denied(save('events', settled, { ...settled, settlements: [{ ...transfer, from: c }] }))
  const memory = { ...settled, status: 'completed', caption: 'Lovely day' }
  await save('events', settled, memory)
  await as(b)
  assert.equal((await read()).events[0].caption, undefined)
  await delta(b, (d) => {
    d.events[0] = post(d.events[0], b, 'Thank you!')
  })
  await as(a)
  assert.equal((await read()).events[0].caption, memory.caption)
  await delta(a, (_, me) => {
    me.privacy.memories = true
  })
  await as(b)
  assert.equal((await read()).events[0].caption, memory.caption)
  assert.equal((await read()).profiles.find((p) => p.id === a).privacy.memories, true)
  console.log('PASS expense validation, settlements, opt-in captions')

  const savings = { title: 'Train tickets', target: 3000, entries: [], reached: false }
  const withoutGoal = (await read()).events[0]
  await denied(save('events', withoutGoal, { ...withoutGoal, savings }))
  await as(a)
  const hosted = (await read()).events[0]
  const savedByHost = { member: a, by: a, amount: 1000, id: uuid(), at: Date.now() }
  await save('events', hosted, { ...hosted, savings: { ...savings, entries: [savedByHost] } })
  await as(b)
  const baseGoal = (await read()).events[0]
  const savedByFriend = { member: b, by: b, amount: 2000, id: uuid(), at: Date.now() }
  const together = { ...savings, entries: [savedByFriend, savedByHost], reached: true }
  const contribute = (goal) => save('events', baseGoal, { ...baseGoal, savings: goal })
  await denied(contribute(savings))
  await denied(contribute({ ...together, target: 2500 }))
  await denied(contribute({ ...together, reached: false }))
  await denied(contribute({ ...together, entries: [{ ...savedByFriend, member: a }, savedByHost] }))
  await denied(contribute({ ...together, entries: [{ ...savedByFriend, amount: 2000.12 }, savedByHost] }))
  await contribute(together)
  const funded = (await read()).events[0]
  assert.deepEqual(funded.savings, together)
  await denied(save('events', funded, { ...funded, savings: { ...savings, entries: [savedByHost] } }))
  await save('events', funded, {
    ...funded,
    savings: { ...savings, entries: [savedByHost], reached: true },
  })
  await as(a)
  const history = (await read()).events[0]
  assert.equal(history.savings.reached, true)
  const removed = { ...history }
  delete removed.savings
  await denied(save('events', history, removed))
  await as(b)
  console.log('PASS shared goals, attribution, authorization and first-completion history')

  const changes = await financeLog(history.id)
  assert.ok(changes.some((x) => x.kind === 'Expense' && x.amount === 1000 && x.actor === a))
  assert.ok(changes.some((x) => x.kind === 'Settlement' && x.amount === 500 && x.actor === b))
  assert.ok(
    changes.some(
      (x) => x.kind === 'Contribution' && x.previous === 2000 && x.amount === null && x.actor === b,
    ),
  )
  assert.deepEqual(await financeLog(history.id, changes.at(-1).seq), [])
  const earned = (await read()).rewards
  assert.equal(earned.filter((t) => t === 'First Adventure').length, 1)
  assert.ok(earned.includes('First Group Plan'))
  await delta(b, (_, p) => {
    p.accessory = 'Camera'
  })
  await denied(
    delta(b, (_, p) => {
      p.accessory = 'Crown'
    }),
  )
  await as(c)
  await denied(financeLog(history.id))
  assert.deepEqual((await read()).rewards, [])
  console.log('PASS scoped finance history, irreversible milestones and earned accessories')
  const circle = {
    id: uuid(),
    owner: a,
    name: 'Walks',
    members: [a],
    invited: [b],
    color: 'var(--lime)',
    preferences: [],
  }
  await as(a)
  await denied(save('circles', undefined, { ...circle, members: [a, b], invited: [] }))
  await denied(save('circles', undefined, { ...circle, color: 'url(external)' }))
  await save('circles', undefined, circle)
  const item = { id: uuid(), title: 'Stargazing', notes: 'A clear night', votes: [], done: false }
  const bucket = {
    id: uuid(),
    owner: a,
    title: 'Adventures',
    circle: circle.id,
    friends: [],
    items: [item],
  }
  await save('buckets', undefined, bucket)
  await as(b)
  assert.deepEqual((await read()).buckets, [])
  await denied(save('circles', circle, { ...circle, name: 'Rename' }))
  const joined = { ...circle, members: [a, b], invited: [] }
  assert.deepEqual((await save('circles', circle, joined)).buckets, [bucket])
  const mid = uuid()
  const channel = { circle: true, target: circle.id }
  const send = { ...channel, id: mid, body: 'Meet at noon' }
  await social('send', send)
  await social('send', send)
  await denied(social('send', { ...send, body: 'Conflicting retry' }), '23505')
  await social('edit', { ...send, body: 'Lunch?' })
  await as(a)
  assert.equal((await social('history', channel))[0].body, 'Lunch?')
  await denied(social('remove', send))
  assert.equal((await read()).threads.find((x) => x.target === circle.id).unread, 1)
  await social('pin', { ...channel, id: mid, pinned: true })
  await social('react', { ...channel, id: mid, emoji: '❤️' })
  await denied(social('react', { ...channel, id: mid, emoji: 'invalid' }))
  const answer = { ...channel, id: uuid(), reply: mid, sticker: 'Dance', body: 'Let’s go' }
  await social('send', answer)
  const page = await social('page', channel)
  assert.equal(page.items.length, 2)
  assert.equal(page.pins[0].id, mid)
  assert.equal(page.items[1].reply.body, 'Lunch?')
  assert.equal(page.items[1].sticker, 'Dance')
  assert.deepEqual(page.items[0].reactions, [{ emoji: '❤️', mine: true }])
  assert.equal(
    (await social('page', { ...channel, before: page.items[1].sent, beforeId: page.items[1].id })).items
      .length,
    1,
  )
  await denied(social('send', { ...answer, id: uuid(), target: b, circle: false }))
  await denied(social('edit', answer))
  await as(c)
  await denied(social('react', { ...channel, id: mid, emoji: '👏' }))
  await denied(social('page', channel))
  await as(b)
  await denied(social('pin', { ...channel, id: answer.id, pinned: true }))
  await as(a)
  await social('remove', answer)
  const alert = (await read()).alerts.find((n) => n.kind === 'Circle message')
  assert.ok(alert && !alert.opened)
  await social('read', { id: alert.id })
  assert.ok((await read()).alerts.find((n) => n.id === alert.id).opened)
  await social('seen', { ...channel, id: mid })
  assert.equal((await read()).threads.find((x) => x.target === circle.id).unread, 0)
  console.log('PASS chat pagination, retries, sticker, scoped replies, reactions, pins and unread counts')
  await social('send', { target: b, id: uuid(), body: 'Bring snacks' })
  const wheelId = await social('wheel', { people: [a, b], deck: cards.slice(0, 4) })
  await social('spin', { id: wheelId, turn: 0 })
  await denied(social('spin', { id: wheelId, turn: 0 }))
  const wheel = (await read()).wheels[0]
  assert.ok(wheel.winner >= 0 && wheel.winner < 4 && wheel.turn === 1)
  await as(c)
  await denied(social('history', channel))
  await denied(social('history', { target: a }))
  assert.deepEqual((await read()).wheels, [])
  await as(b)
  assert.equal((await social('history', { target: a }))[0].body, 'Bring snacks')
  assert.deepEqual((await read()).wheels[0], wheel)
  await denied(social('spin', { id: wheelId, turn: 1 }))
  await social('remove', send)
  assert.deepEqual(await social('history', channel), [])
  console.log('PASS direct and Circle messages, author controls, notifications, shared wheel and audience')
  await denied(save('buckets', bucket, { ...bucket, title: 'Rename' }))
  await denied(save('buckets', bucket, { ...bucket, items: [] }))
  await denied(save('buckets', bucket, { ...bucket, items: [{ ...item, votes: [a, b] }] }))
  await denied(save('buckets', bucket, { ...bucket, items: [{ ...item, votes: [b, b] }] }))
  const popular = { ...bucket, items: [{ ...item, votes: [b] }] }
  await save('buckets', bucket, popular)
  await as(a)
  assert.deepEqual((await read()).buckets, [popular])
  await as(c)
  assert.deepEqual((await read()).circles, [])
  assert.deepEqual((await read()).buckets, [])
  await as(b)
  await denied(save('circles', joined, { ...joined, admins: [b] }))
  await as(a)
  const managed = { ...joined, admins: [b] }
  await save('circles', joined, managed)
  await delta(a, (_, p) => {
    p.privacy.availability = 'Circles'
    p.privacy.circleIds = [circle.id]
    p.free = { minutes: 30, activity: 'Coffee', until: Date.now() + 1000 }
  })
  await as(b)
  const renamed = { ...managed, name: 'Picnics' }
  await save('circles', managed, renamed)
  assert.deepEqual((await read()).profiles.find((p) => p.id === a).weekly, founder.weekly)
  await denied(save('circles', renamed, { ...renamed, admins: [a, b] }))
  assert.deepEqual((await save('circles', renamed, { ...renamed, members: [a] })).buckets, [])
  assert.deepEqual((await read()).profiles.find((p) => p.id === a).weekly, [])
  console.log('PASS delegated Circle controls and calendar revocation')
  await delta(a, (d) => {
    d.buckets = []
    d.circles = []
  })
  assert.deepEqual((await read()).buckets, [])
  console.log('PASS Circle consent, shared lists, one vote per person, revocation')
  const drop = {
    id: uuid(),
    owner: a,
    title: 'Brunch',
    activity: 'Coffee',
    area: '',
    start: later,
    expires: later,
    budget: 10,
    capacity: 1,
    invited: [b],
    joined: [],
  }
  await denied(save('drops', undefined, { ...drop, invited: [c] }))
  await save('drops', undefined, drop)
  await as(b)
  await denied(save('drops', drop, { ...drop, capacity: 100 }))
  const acceptedDrop = { ...drop, joined: [b] }
  await save('drops', drop, acceptedDrop)
  await save('drops', acceptedDrop, drop)
  await as(a)
  const expiredDrop = { ...drop, expires: Date.now() - 60000 }
  await save('drops', drop, expiredDrop)
  await as(b)
  await denied(save('drops', expiredDrop, { ...expiredDrop, joined: [b] }))
  console.log('PASS scoped Drop-In, join, leave, expiration')
  const host = { id: a, name: founder.name, avatar: founder.avatar, hours: [later] }
  const guest = { id: c, name: other.name, avatar: other.avatar, hours: [later], vote: 'coffee' }
  const room = {
    id: uuid(),
    owner: a,
    token: uuid(),
    name: 'Weekend',
    description: 'A little outing',
    first: '2031-05-20',
    days: 2,
    duration: 60,
    zone: 'UTC',
    options: ['coffee', 'tea'],
    low: 0,
    high: 10,
    expires: later,
    closed: false,
    members: [host],
  }
  await as(a)
  await save('rooms', undefined, room)
  // A scoped guest is not an auth user. No account or profile read is
  // necessary for the invitation, the ballot, or reconnection.
  const asVisitor = async () => {
    await as('')
    await db.exec('set role anon')
  }
  const visit = async (rid, token = null, credential = null, ballot = null) =>
    (
      await first('select public.fw_guest($1,$2,$3,$4) as data', [
        rid,
        token,
        credential,
        ballot === null ? null : JSON.stringify(ballot),
      ])
    ).data
  const anonymous = { name: 'Guest', avatar: 2 }
  await asVisitor()
  await denied(visit(room.id, uuid(), null, anonymous))
  await denied(visit(room.id, room.token, null, { ...anonymous, avatar: 18 }))
  const session = await visit(room.id, room.token, null, anonymous)
  assert.ok(session.credential && session.room.members.length === 2)
  assert.equal(session.room.token, undefined)
  assert.equal(session.profiles, undefined)
  await denied(visit(uuid(), null, session.credential))
  await denied(read())
  await denied(social('page', { target: a }))
  await denied(financeLog(history.id))
  await new Promise((resolve) => setTimeout(resolve, 130))
  await visit(room.id, null, session.credential, { vote: 'tea', hours: [later] })
  const guestRoom = (await visit(room.id, null, session.credential)).room
  assert.deepEqual(guestRoom.members[1].hours, [later])
  assert.equal(guestRoom.members[1].vote, 'tea')
  await as(a)
  const joinedByGuest = (await read()).rooms[0]
  assert.deepEqual(joinedByGuest.members, guestRoom.members)
  const oldToken = room.token
  room.token = uuid()
  await save('rooms', joinedByGuest, room)
  await asVisitor()
  await denied(visit(room.id, null, session.credential))
  await denied(visit(room.id, oldToken, null, anonymous))
  console.log('PASS anonymous room ballot, reconnect, host removal, token rotation and account isolation')
  const ticket = [room.id, room.token]
  await as(c)
  assert.deepEqual((await read()).rooms, [])
  assert.deepEqual((await read(room.id, uuid())).rooms, [])
  const preview = (await read(...ticket)).rooms[0]
  assert.deepEqual(preview.members, [])
  await denied(save('rooms', preview, { ...preview, members: [guest] }), '40001')
  await denied(save('rooms', preview, { ...preview, members: [{ ...guest, vote: 'fake' }] }, ...ticket))
  await denied(save('rooms', preview, { ...preview, members: [host] }, ...ticket))
  const resultRoom = (await save('rooms', preview, { ...preview, members: [guest] }, ...ticket)).rooms[0]
  assert.deepEqual(resultRoom.members, [host, guest])
  const memberView = (await read()).rooms[0]
  assert.equal(memberView.token, '')
  await denied(save('rooms', memberView, { ...memberView, members: [{ ...host, hours: [] }, guest] }))
  await denied(save('rooms', memberView, { ...memberView, closed: true }))
  await as(a)
  const rotated = { ...room, token: uuid() }
  await save('rooms', resultRoom, rotated)
  await as(c)
  assert.deepEqual((await read(...ticket)).rooms, [])
  const guestPreview = (await read(room.id, rotated.token)).rooms[0]
  await save('rooms', guestPreview, { ...guestPreview, members: [guest] }, room.id, rotated.token)
  const plan2 = createEvent({
    owner: founder,
    participants: [other],
    start: later,
    title: 'From room',
    duration: 60,
  })
  await delta(a, (d) => {
    d.events.unshift(plan2)
    d.rooms[0].eventId = plan2.id
    d.rooms[0].closed = true
  })
  await as(c)
  assert.deepEqual((await read(room.id, rotated.token)).rooms, [])
  assert.equal((await read()).events[0].id, plan2.id)
  console.log('PASS invite preview, token, self-only ballot, removal, rotation, room to event')
  const deck = cards.slice(0, 4)
  await as(a)
  await denied(open([a], deck))
  await denied(open([a, b, b], deck))
  await denied(open([b, c], deck))
  await denied(open([a, b, c], deck))
  await denied(open([a, b], []))
  await denied(open([a, b], cards.slice(0, 6)))
  await denied(open([a, b], [deck[1], deck[1]]))
  await denied(open([a, b], ['unlisted']))
  const withdrawn = await open([a, b], deck)
  await as(c)
  assert.deepEqual(await rounds(), [])
  await denied(closeSession(withdrawn))
  await denied(castSession(withdrawn, [1, 1, 1, 1]))
  await as(b)
  await closeSession(withdrawn)
  assert.deepEqual(await rounds(), [])
  await as(a)
  const cancelled = await open([a, b], deck)
  await closeSession(cancelled)
  await denied(castSession(cancelled, [1, 1, 1, 1]))
  const round = await open([b, a], deck, later, later + 7200000)
  const initial = (await rounds())[0]
  assert.deepEqual(initial.members, [b, a])
  assert.equal(initial.owner, a)
  assert.deepEqual(initial.deck, deck)
  assert.equal(initial.start, later)
  assert.equal(initial.end, later + 7200000)
  assert.deepEqual(initial.voted, [])
  assert.equal(initial.totals, undefined)
  await denied(castSession(round, [1, 2, 0]))
  await denied(castSession(round, [1, 2, 1, -1]))
  await denied(castSession(round, [1, 2, 1, 3]))
  await denied(castSession(round, [1, 2, 1, 0.5]))
  await denied(castSession(round, [1, 2, 1, '1']))
  await castSession(round, [1, 2, 0, 0])
  await denied(castSession(round, [2, 2, 2, 2]))
  await as(b)
  assert.deepEqual(await rounds(), [{ ...initial, voted: [a] }])
  await castSession(round, [1, 0, 0, 2])
  await denied(closeSession(round))
  await denied(castSession(round, [2, 2, 2, 2]))
  const final = {
    ...initial,
    voted: [b, a],
    totals: [
      { interested: 2, points: 2 },
      { interested: 1, points: 2 },
      { interested: 0, points: 0 },
      { interested: 1, points: 2 },
    ],
  }
  assert.deepEqual(await rounds(), [final])
  await as(a)
  assert.deepEqual(await rounds(), [final])
  assert.equal((await read()).rewards.filter((x) => x === 'First Vibe Match').length, 1)
  await denied(closeSession(round))
  await as(c)
  assert.deepEqual(await rounds(), [])
  console.log(
    'PASS immutable group Vibe Match ballots, full-participation totals, authorization and withdrawal',
  )
  await delta(a, (workspace, actor) => block(workspace, actor, b))
  await as(b)
  const blocked = await read()
  assert.deepEqual(await rounds(), [])
  assert.deepEqual(blocked.links, [])
  assert.deepEqual(blocked.drops, [])
  assert.deepEqual(blocked.interests, [])
  assert.deepEqual(blocked.events, [])
  assert.ok(!blocked.profiles.some((p) => p.id === a))
  await denied(save('links', undefined, { from: b, to: a, accepted: false }))
  console.log('PASS blocking and access revocation')
}
try {
  await check()
} catch (e) {
  console.error(
    e.message,
    e.code,
    e.where ?? '',
    e.position ?? '',
    e.internalQuery ?? '',
    e.stack?.split('\n').slice(-4).join('\n'),
  )
  process.exitCode = 1
} finally {
  await db.close()
}

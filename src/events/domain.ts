import type { SavingsGoal } from './savings.ts'
import type { Expense, Transfer } from './money.ts'

export type Person = { id: string; name: string; avatar: number }
export type RSVP = 'going' | 'maybe' | 'declined'
export type Cover = 'Coast' | 'Camp' | 'Supper'
export type Task = {
  id: string
  title: string
  assignee?: string
  done: boolean
  due?: number
  creator: string
}
export type Poll = {
  id: string
  title: string
  author: string
  options: string[]
  multiple: boolean
  anonymous: boolean
  deadline?: number
  closed: boolean
  votes: Record<string, number[]>
}
export const stickers = [
  'Happy',
  'Sleepy',
  'Dance',
  'Cool',
  'Packed',
  'Late',
  'Celebrate',
  'Lemonade',
] as const
export type Sticker = (typeof stickers)[number]
export type Message = {
  id: string
  author: string
  at: number
  text: string
  sticker?: Sticker
  reply?: string
  edited?: boolean
  announcement?: boolean
  pinned?: boolean
  poll?: string
  task?: string
  reactions: Record<string, string[]>
}

export type PlanEvent = {
  id: string
  title: string
  owner: string
  participants: Person[]
  start: number
  duration: number
  description: string
  activityId?: string
  location: string
  budget: number
  budgetSet?: boolean
  savings?: SavingsGoal
  currency: string
  rsvp: Record<string, RSVP>
  cover: Cover
  status: 'upcoming' | 'cancelled' | 'completed'
  caption?: string
  messages: Message[]
  polls: Poll[]
  tasks: Task[]
  expenses: Expense[]
  settlements: Transfer[]
  seen: Record<string, number>
}
export type EventDraft = {
  title: string
  owner: Person
  participants: Person[]
  start: number
  duration: number
  description?: string
  activityId?: string
  location?: string
  budget?: number
  currency?: string
  checklist?: string[]
  cover?: Cover
}

export function newId() {
  return crypto.randomUUID()
}
export function createEvent(input: EventDraft): PlanEvent {
  const {
    title,
    owner,
    start,
    duration,
    currency = 'USD',
    location = '',
    description = '',
    activityId,
    budget = 0,
  } = input
  const participants = [owner, ...input.participants]
    .filter((p, i, all) => all.findIndex((a) => a.id === p.id) === i)
    .map(({ id, name, avatar }) => ({ id, name, avatar }))
  const cover =
    input.cover ??
    (/hike|hiking|camp|mountain|park|trail|forest|bike/i.test(title)
      ? 'Camp'
      : /lunch|dinner|food|pizza|breakfast|meal|supper|restaurant|pasta/i.test(title)
        ? 'Supper'
        : 'Coast')
  return {
    id: newId(),
    title: title.trim(),
    owner: owner.id,
    description,
    activityId,
    start,
    duration,
    location,
    budget,
    budgetSet: input.budget !== undefined,
    currency,
    participants,
    status: 'upcoming',
    cover,
    rsvp: { [owner.id]: 'going' },
    messages: [],
    polls: [],
    seen: {},
    tasks: [...new Set((input.checklist ?? []).map((task) => task.trim()).filter(Boolean))].map((t) => ({
      id: newId(),
      title: t,
      creator: owner.id,
      done: false,
    })),
    expenses: [],
    settlements: [],
  }
}

export const canAccess = (e: PlanEvent, user: string) => e.participants.some((p) => p.id === user)
export const canManage = (e: PlanEvent, user: string) => canAccess(e, user) && e.owner === user
export const unreadCount = (e: PlanEvent, user: string) =>
  canAccess(e, user) ? e.messages.filter((m) => m.author !== user && m.at > (e.seen[user] ?? 0)).length : 0
export const allowsChat = (e: PlanEvent, user: string) => canAccess(e, user) && e.status !== 'cancelled'
export function rsvpTo(e: PlanEvent, user: string, choice: RSVP): PlanEvent {
  if (!canAccess(e, user) || e.status !== 'upcoming') return e
  return { ...e, rsvp: { ...e.rsvp, [user]: choice } }
}
export function removeParticipant(e: PlanEvent, owner: string, id: string): PlanEvent {
  if (!canManage(e, owner) || owner === id || !canAccess(e, id) || e.status !== 'upcoming') return e
  // Never rewrite earlier payments or drop a share from an existing split.
  if (hasLedgerHistory(e, id)) return e
  const rsvp = { ...e.rsvp },
    seen = { ...e.seen }
  delete rsvp[id]
  delete seen[id]
  return {
    ...e,
    participants: e.participants.filter((p) => p.id !== id),
    rsvp,
    seen,
    polls: e.polls.map((p) => {
      const votes = { ...p.votes }
      delete votes[id]
      return { ...p, votes }
    }),
    tasks: e.tasks.map((t) => (t.assignee === id ? { ...t, assignee: undefined } : t)),
    messages: e.messages.map((m) => ({
      ...m,
      reactions: Object.fromEntries(
        Object.entries(m.reactions).map(([key, users]) => [key, users.filter((u) => u !== id)]),
      ),
    })),
  }
}
export function hasLedgerHistory(e: PlanEvent, id: string) {
  return (
    e.expenses.some((x) => x.payer === id || Object.hasOwn(x.shares, id)) ||
    e.settlements.some((x) => x.from === id || x.to === id) ||
    !!e.savings?.entries.some((x) => x.member === id || x.by === id)
  )
}

type MessageOptions = Pick<Message, 'sticker' | 'reply' | 'announcement' | 'poll' | 'task'>
export function post(e: PlanEvent, user: string, text: string, options: MessageOptions = {}): PlanEvent {
  if (
    !allowsChat(e, user) ||
    (!text.trim() && !options.sticker) ||
    (options.announcement && !canManage(e, user))
  )
    return e
  const message: Message = {
    id: newId(),
    author: user,
    text: text.trim(),
    at: Date.now(),
    ...options,
    reactions: {},
  }
  return { ...e, messages: [...e.messages, message] }
}
export function editMessage(e: PlanEvent, user: string, id: string, text: string | null): PlanEvent {
  const m = e.messages.find((item) => item.id === id)
  if (!allowsChat(e, user) || !m || m.author !== user || m.task || m.poll) return e
  if (text === null) return { ...e, messages: e.messages.filter((item) => item.id !== id) }
  if (!text.trim() || m.sticker) return e
  return {
    ...e,
    messages: e.messages.map((item) =>
      item.id === id ? { ...item, text: text.trim(), edited: true } : item,
    ),
  }
}
export function pollOpen(poll: Poll, now = Date.now()) {
  return !poll.closed && (poll.deadline === undefined || poll.deadline > now)
}
export function castVote(
  e: PlanEvent,
  user: string,
  id: string,
  choice: number,
  now = Date.now(),
): PlanEvent {
  const p = e.polls.find((item) => item.id === id)
  if (
    !canAccess(e, user) ||
    e.status !== 'upcoming' ||
    !p ||
    !pollOpen(p, now) ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    choice >= p.options.length
  )
    return e
  const votes = { ...p.votes }
  const before = votes[user] ?? []
  const next = before.includes(choice)
    ? before.filter((n) => n !== choice)
    : p.multiple
      ? [...before, choice]
      : [choice]
  if (next.length) votes[user] = next
  else delete votes[user]
  return { ...e, polls: e.polls.map((item) => (item.id === id ? { ...item, votes } : item)) }
}
export function formatDuration(minutes: number) {
  return [minutes >= 60 && Math.floor(minutes / 60) + 'h', minutes % 60 !== 0 && (minutes % 60) + 'm']
    .filter(Boolean)
    .join(' ')
}
export function remaining(at: number, now: number) {
  let delta = Math.ceil(Math.max(0, at - now) / 1000)
  const seconds = delta % 60
  delta = Math.floor(delta / 60)
  const minutes = delta % 60
  delta = Math.floor(delta / 60)
  const hours = delta % 24,
    days = Math.floor(delta / 24)
  if (days) return days + 'd ' + hours + 'h'
  if (hours) return hours + 'h ' + minutes + 'm'
  return minutes + 'm ' + String(seconds).padStart(2, '0') + 's'
}
export function countdown(e: PlanEvent, now: number) {
  if (e.status === 'cancelled') return 'Cancelled'
  if (e.status === 'completed') return 'Completed'
  if (e.start > now) return 'In ' + remaining(e.start, now)
  return now < e.start + e.duration * 60000 ? 'Happening now' : 'Time passed'
}

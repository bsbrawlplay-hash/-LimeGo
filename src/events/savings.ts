import type { PlanEvent } from './domain.ts'
import { canAccess, newId } from './domain.ts'

export type Contribution = { id: string; member: string; by: string; amount: number; at: number }
export type SavingsGoal = {
  title: string
  target: number
  entries: Contribution[]
  // True after the first crossing, even if the target or contributions later change.
  reached: boolean
}
export type GoalAction =
  | { kind: 'goal'; title: string; target: number }
  | { kind: 'add'; member: string; amount: number }
  | { kind: 'edit'; id: string; amount: number }
  | { kind: 'remove'; id: string }
  | { kind: 'clear' }

const maxMinor = 1_000_000_000_000
function positive(n: number) {
  if (!Number.isSafeInteger(n) || n <= 0 || n > maxMinor)
    throw Error('Enter a positive amount in the supported range.')
  return n
}

export function progress(goal: SavingsGoal) {
  const byMember = new Map<string, number>()
  let saved = 0
  for (const item of goal.entries) {
    saved += positive(item.amount)
    if (saved > maxMinor) throw Error('The total contributions exceed the supported limit.')
    byMember.set(item.member, (byMember.get(item.member) ?? 0) + item.amount)
  }
  const target = positive(goal.target)
  return {
    saved,
    byMember,
    complete: saved >= target,
    remaining: Math.max(target - saved, 0),
    percent: Math.min(100, (saved / target) * 100),
  }
}
export function canAdjust(e: PlanEvent, actor: string, x: Contribution) {
  return e.status !== 'cancelled' && canAccess(e, actor) && (actor === e.owner || x.member === actor)
}
export function changeSavings(e: PlanEvent, actor: string, op: GoalAction): PlanEvent {
  const host = e.owner === actor
  if (!canAccess(e, actor) || e.status === 'cancelled') throw Error('This plan is unavailable.')
  let goal = e.savings
  if (op.kind === 'goal') {
    if (!host) throw Error('Only the organizer can set the goal.')
    const title = op.title.trim()
    if (!title || title.length > 60) throw Error('Choose a goal name up to 60 characters.')
    goal = {
      title,
      target: positive(op.target),
      entries: goal?.entries ?? [],
      reached: goal?.reached ?? false,
    }
  } else {
    if (!goal) throw Error('This plan no longer has a savings goal.')
    if (op.kind === 'clear') {
      if (!host || goal.entries.length) throw Error('Only the organizer can remove an empty goal.')
      const next = { ...e }
      delete next.savings
      return next
    }
    if (op.kind === 'add') {
      if (!canAccess(e, op.member) || (!host && actor !== op.member))
        throw Error('Choose your own profile.')
      const item = {
        id: newId(),
        member: op.member,
        by: actor,
        amount: positive(op.amount),
        at: Date.now(),
      }
      goal = { ...goal, entries: [item, ...goal.entries] }
    } else {
      const item = goal.entries.find((x) => x.id === op.id)
      if (!item || !canAdjust(e, actor, item)) throw Error('You cannot change this contribution.')
      const entries =
        op.kind === 'remove'
          ? goal.entries.filter((x) => x.id !== item.id)
          : goal.entries.map((x) => (x.id === item.id ? { ...x, amount: positive(op.amount) } : x))
      goal = { ...goal, entries }
    }
  }
  const { complete } = progress(goal)
  return { ...e, savings: { ...goal, reached: goal.reached || complete } }
}

import type { QuickRoom } from '../data/model.ts'
import { parseTime } from '../events/calendar.ts'
import { shift } from '../time/overlap.ts'
export const hour = 3600000
export function roomSlots(first: string, days: number, zone: string) {
  const dates = Array.from({ length: Math.min(7, days) }, (_, i) => shift(first, i))
  const slots = dates.map((day) =>
    Array.from({ length: 24 }, (_, i) => {
      try {
        return parseTime(day + 'T' + String(i).padStart(2, '0') + ':00', zone)
      } catch {
        return null
      }
    }),
  )
  return { dates, slots }
}
export function matches(room: QuickRoom, now: number) {
  const host = room.members.find((m) => m.id === room.owner)
  if (!host || room.closed || room.expires <= now) return []
  const windows = host.hours
    .filter((start) => start >= now)
    .map((start) => {
      const times = Array.from({ length: Math.ceil(room.duration / 60) }, (_, i) => start + i * hour)
      const people = room.members.filter((m) => times.every((t) => m.hours.includes(t)))
      return { start, people }
    })
    .filter((w) => w.people.includes(host) && w.people.length >= (room.members.length > 1 ? 2 : 1))
  return windows.sort((a, b) => b.people.length - a.people.length || a.start - b.start).slice(0, 4)
}
export function tally(room: QuickRoom) {
  return room.options
    .map((id) => ({ id, votes: room.members.filter((m) => m.vote === id).length }))
    .sort((a, b) => b.votes - a.votes)
}

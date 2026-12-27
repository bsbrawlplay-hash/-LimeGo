// Schedules are local wall-time quarter hours. Iterate in absolute time so a
// spring gap is skipped and both occurrences of a fall-back hour are retained.
export type Schedule = { zone: string; weekly: number[]; exceptions: Record<string, number[]> }
type SlotOwner = Schedule & { id: string }
export type WindowMatch = { start: number; end: number; ids: string[] }
const formatters = new Map<string, Intl.DateTimeFormat>()
export const step = 15 * 60000
export const isoDay = (utc: number) => new Date(utc).toISOString().slice(0, 10)
export const shift = (day: string, n: number) => isoDay(Date.parse(day + 'T12:00Z') + 86400000 * n)
export const weekday = (day: string) => (new Date(day + 'T12:00Z').getUTCDay() + 6) % 7
export function local(stamp: number, zone: string) {
  let formatter = formatters.get(zone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('sv-SE', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    formatters.set(zone, formatter)
  }
  const wall = formatter.format(stamp)
  return {
    day: wall.slice(0, 10),
    slot: Number(wall.slice(11, 13)) * 4 + Math.floor(Number(wall.slice(14, 16)) / 15),
  }
}
export function preset(when: string) {
  const hours: number[] = []
  for (let d = 0; d < 7; d++)
    for (let t = 0; t < 96; t++) {
      if (
        (when === 'Evenings' && t >= 72 && t < 84) ||
        (when === 'Weekends' && d >= 5 && t >= 40 && t < 80) ||
        (when === 'Lunch' && t >= 48 && t < 56)
      )
        hours.push(d * 96 + t)
    }
  return hours
}
export function daySlots(person: Schedule, day: string) {
  const d = weekday(day)
  return person.exceptions[day] ?? person.weekly.filter((n) => Math.floor(n / 96) === d).map((n) => n % 96)
}
export function available(person: Schedule, time: number) {
  const { day, slot } = local(time, person.zone)
  return person.exceptions[day]?.includes(slot) ?? person.weekly.includes(weekday(day) * 96 + slot)
}
export function overlap(
  people: SlotOwner[],
  from: number,
  to: number,
  required: string[],
  minimum: number,
  minutes: number,
  limit = 4,
): WindowMatch[] {
  if (!people.length || to <= from || !Number.isFinite(to - from) || minutes < 1 || minimum < 1) return []
  const hits: WindowMatch[] = [],
    since = new Map<string, number>()
  for (let t = Math.ceil(from / step) * step; t + step <= to; t += step) {
    for (const p of people) {
      if (!available(p, t)) since.delete(p.id)
      else if (!since.has(p.id)) since.set(p.id, t)
    }
    if (since.size < minimum || !required.every((id) => since.has(id))) continue
    for (const start of new Set(since.values())) {
      if (t + step - start < minutes * 60000) continue
      const ids = Array.from(since)
        .filter(([, s]) => s <= start)
        .map(([id]) => id)
      if (ids.length >= minimum && required.every((id) => ids.includes(id)))
        hits.push({ start, end: t + step, ids })
    }
  }
  hits.sort(
    (a, b) => b.ids.length - a.ids.length || b.end - b.start - (a.end - a.start) || a.start - b.start,
  )
  const top: WindowMatch[] = []
  for (const hit of hits) {
    if (!top.some((other) => other.start < hit.end && other.end > hit.start)) top.push(hit)
    if (top.length >= limit) break
  }
  return top
}
export function displayTime(t: number, zone: string, day = true) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    weekday: day ? 'short' : undefined,
    month: day ? 'short' : undefined,
    day: day ? 'numeric' : undefined,
    hour: 'numeric',
    minute: '2-digit',
  }).format(t)
}
export function windowLabel(m: WindowMatch, zone: string) {
  return (
    displayTime(m.start, zone) +
    ' – ' +
    displayTime(m.end, zone, local(m.start, zone).day !== local(m.end, zone).day)
  )
}

import type { PlanEvent } from './domain.ts'

export function timeInput(stamp: number, zone?: string) {
  const values = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(stamp)
      .map((p) => [p.type, p.value]),
  )
  return [values.year, values.month, values.day].join('-') + 'T' + values.hour + ':' + values.minute
}

export function parseTime(text: string, zone?: string) {
  // Search both offsets around a DST switch. Reject skipped hours and choose
  // the earlier occurrence of a repeated time. Callers preserve unchanged stamps.
  const wall = Date.parse(text + 'Z')
  if (!Number.isFinite(wall)) throw Error('Choose a valid date and time.')
  const matches: number[] = []
  for (const check of [wall - 86400000, wall, wall + 86400000]) {
    const candidate = wall + check - Date.parse(timeInput(check, zone) + 'Z')
    if (timeInput(candidate, zone) === text) matches.push(candidate)
  }
  if (!matches.length) throw Error('This time does not exist in your time zone. Try a different hour.')
  return Math.min(...matches)
}
function utc(stamp: number) {
  return new Date(stamp).toISOString().slice(0, 19).replaceAll(/[-:]/g, '') + 'Z'
}
function escapeText(s: string) {
  return s
    .replaceAll('\\', '\\\\')
    .replaceAll(/\r\n?|\n/g, '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;')
}
function fold(line: string) {
  const encoder = new TextEncoder()
  let result = '',
    width = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (width + size > 75) {
      result += '\r\n '
      width = 1
    }
    result += char
    width += size
  }
  return result
}
export function eventICS(e: PlanEvent, now = Date.now()) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FreeWhen//Plans//EN',
    'BEGIN:VEVENT',
    'UID:' + escapeText(e.id) + '@freewhen.local',
    'DTSTAMP:' + utc(now),
    'DTSTART:' + utc(e.start),
    'DTEND:' + utc(e.start + e.duration * 60000),
    'SUMMARY:' + escapeText(e.title),
    'LOCATION:' + escapeText(e.location),
    'DESCRIPTION:' + escapeText(e.description),
    'STATUS:' + (e.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}
export function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime + ';charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

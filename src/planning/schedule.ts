export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const hours = [4, 5, 6, 7, 8, 9]
export const guestId = -1
export const friendCount = 6

export interface Participant {
  id: number
  free: number[]
}

export interface Room {
  name: string
  host: string
  monday: string
  people: Participant[]
  confirmed: boolean
}

export interface Match {
  day: number
  start: number
  end: number
  ids: number[]
}

// The six hourly slots in one day stay contiguous in storage.
export function slot(day: number, row: number) {
  return day * hours.length + row
}

// A row of digits denotes the start hours when one person is free that day.
const samples = [
  ['56', '78', '456', '89', '6789', '5678', '456'],
  ['45', '789', '89', '567', '789', '6789', '56'],
  ['678', '45', '567', '6789', '45', '678', '5678'],
  ['456', '89', '678', '45', '5678', '56789', '678'],
  ['789', '678', '45', '89', '789', '6789', '456'],
  ['56', '567', '789', '6789', '567', '45678', '89'],
]

export function sampleFriend(id: number): Participant {
  const free = samples[id].flatMap((times, day) =>
    Array.from(times, (hour) => slot(day, Number(hour) - hours[0])),
  )
  return { id, free }
}

export function sampleWeek(): Participant[] {
  return [
    {
      id: guestId,
      free: [slot(0, 1), slot(1, 4), slot(2, 2), slot(4, 3), slot(5, 2), slot(5, 3), slot(5, 4)],
    },
    ...[0, 1, 2].map(sampleFriend),
  ]
}

// Use a date stamp (no UTC conversion) so opening a snapshot in a different
// time zone preserves the same demo week and wall-clock hours.
export function nextMonday(today = new Date()) {
  const day = new Date(today)
  day.setDate(day.getDate() + (day.getDay() === 0 ? 1 : 8 - day.getDay()))
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')
}

export function newRoom(): Room {
  return {
    name: '',
    host: '',
    monday: nextMonday(),
    people: [{ id: guestId, free: [] }, sampleFriend(0), sampleFriend(1)],
    confirmed: false,
  }
}

export function dateOf(monday: string, day: number) {
  const date = new Date(monday + 'T12:00:00')
  date.setDate(date.getDate() + day)
  return date
}

export function dateLabel(monday: string, day: number) {
  return dateOf(monday, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function weekLabel(monday: string) {
  const end = dateOf(monday, 6)
  return (
    dateLabel(monday, 0) +
    ' – ' +
    (dateOf(monday, 0).getMonth() === end.getMonth() ? end.getDate() : dateLabel(monday, 6))
  )
}

export function timeLabel(match: Match) {
  return days[match.day] + ', ' + match.start + '–' + match.end + ' PM'
}

// Only suggest windows the host can attend. Compare the same group across
// every hour in a window, then favor duration and finally the earliest start.
export function bestTime(people: Participant[]): Match | null {
  let best: Match | null = null
  for (let day = 0; day < days.length; day++) {
    for (let start = 0; start < hours.length; start++) {
      let available = people
      for (let row = start; row < hours.length; row++) {
        available = available.filter((person) => person.free.includes(slot(day, row)))
        if (available.length < 2 || !available.some((person) => person.id === guestId)) break
        if (
          !best ||
          available.length > best.ids.length ||
          (available.length === best.ids.length && row - start + 1 > best.end - best.start)
        ) {
          best = {
            day,
            start: hours[start],
            end: hours[row] + 1,
            ids: available.map((person) => person.id),
          }
        }
      }
    }
  }
  return best
}

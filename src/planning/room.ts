import {
  bestTime,
  dateOf,
  days,
  friendCount,
  guestId,
  hours,
  newRoom,
  type Participant,
  type Room,
} from './schedule.ts'

const storageKey = 'freewhen.guest-room.v1'
export const roomNameLimit = 46
export const hostNameLimit = 24

function validParticipant(person: Participant, index: number) {
  return (
    !!person &&
    Number.isInteger(person.id) &&
    (index === 0 ? person.id === guestId : person.id >= 0 && person.id < friendCount) &&
    Array.isArray(person.free) &&
    person.free.length <= days.length * hours.length &&
    person.free.every((time) => Number.isInteger(time) && time >= 0 && time < days.length * hours.length) &&
    new Set(person.free).size === person.free.length
  )
}

function readRoom(json: string): Room | null {
  const room = JSON.parse(json) as Room
  if (
    !room ||
    typeof room.name !== 'string' ||
    room.name.length > roomNameLimit ||
    typeof room.host !== 'string' ||
    room.host.length > hostNameLimit ||
    typeof room.monday !== 'string' ||
    !/^\d{4}-\d\d-\d\d$/.test(room.monday) ||
    dateOf(room.monday, 0).getDay() !== 1 ||
    dateOf(room.monday, 0).getDate() !== Number(room.monday.slice(-2)) ||
    !Array.isArray(room.people) ||
    room.people.length < 1 ||
    room.people.length > friendCount + 1 ||
    !room.people.every(validParticipant) ||
    new Set(room.people.map((person) => person.id)).size !== room.people.length ||
    typeof room.confirmed !== 'boolean' ||
    (room.confirmed && (!room.name.trim() || !bestTime(room.people)))
  ) {
    return null
  }
  return room
}

export function roomHash(room: Room) {
  const bytes = new TextEncoder().encode(JSON.stringify(room))
  const payload = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
  return '#room=' + payload
}

export function roomFromHash(hash: string) {
  if (!hash.startsWith('#room=') || hash.length > 4096) return null
  try {
    const raw = atob(hash.slice(6).replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0))
    const room = readRoom(new TextDecoder().decode(bytes))
    return room?.name.trim() && room.people.length >= 2 ? room : null
  } catch {
    return null
  }
}

export function openPlanner() {
  const shared = location.hash.startsWith('#room=')
  if (shared) {
    const copy = roomFromHash(location.hash)
    return { room: copy ?? newRoom(), shared, invalid: !copy }
  }
  let draft: Room | null = null
  try {
    const data = localStorage.getItem(storageKey)
    if (data) draft = readRoom(data)
  } catch {
    // Storage can be disabled. The in-memory room still works.
  }
  return { room: draft ?? newRoom(), shared, invalid: false }
}

export function saveDraft(room: Room) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(room))
  } catch {
    // An over-quota or disabled storage area should never block planning.
  }
}

import { toyId, spaceArtwork } from './toys.ts'
import { activities, type Activity } from './catalog.ts'

export type Person = { id: string; name: string; avatar: number }
export type DiscoveryProps = {
  onPlan: (activity: Activity) => void
  onSave: (activity: Activity) => void
  onBucket: (activity: Activity) => void
  canPlan?: boolean
  app?: boolean
  userName?: string
  readIntent?: (query: string) => Promise<string>
  localModelControl?: import('react').ReactNode
  storageKey?: string
  memberPreferences?: string[][]
  saved?: string[]
  bucket?: string[]
  participants?: Person[]
  windowLabel?: string
  timeOfDay?: string
  minutes?: number
  budget?: number
  categories?: string[]
  previous?: string[]
  rejected?: string[]
  onReject?: (activity: Activity) => void
}

export type Criteria = {
  minPeople?: number
  maxPeople?: number
  budget?: number
  floor?: number
  home?: boolean
  funny?: boolean
  minutes?: number
  location?: string
  mood?: string
  energy?: string
  weather?: string
  time?: string
  category?: string
  search?: string
  exclude?: string[]
  previous?: string[]
  preferred?: string[]
  saved?: string[]
  memberPreferences?: string[][]
  custom?: string[]
}

export const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const index = new Map(
  activities.map((a) => [a, fold([a.title, a.description, a.category, a.family].join(' '))]),
)
function contains(a: Activity, query: string) {
  const haystack = index.get(a) ?? fold([a.title, a.description, a.category, a.family].join(' '))
  return fold(query)
    .split(' ')
    .every((term) => haystack.includes(term))
}
export function eligible(a: Activity, c: Criteria) {
  if ((c.home && !a.home) || (c.funny && !a.funny)) return false
  if (c.exclude?.includes(a.id) || (c.custom && !c.custom.includes(a.id))) return false
  if (c.minPeople != null) {
    const max = c.maxPeople ?? c.minPeople
    if (!Number.isInteger(c.minPeople) || !Number.isInteger(max) || c.minPeople < 2 || max < c.minPeople)
      return false
    if (a.minPeople > c.minPeople || a.maxPeople < max) return false
  }
  if (c.budget != null && (!Number.isFinite(c.budget) || a.maxBudget > c.budget)) return false
  if (c.floor != null && (!Number.isFinite(c.floor) || c.floor < 0 || a.minBudget < c.floor)) return false
  if (c.minutes != null && (!Number.isFinite(c.minutes) || a.minutes > c.minutes)) return false
  if (c.location && a.location !== 'Either' && c.location !== a.location) return false
  if (c.energy && a.energy !== c.energy) return false
  if (c.mood && !a.moods.includes(c.mood)) return false
  if (c.time && !a.times.includes(c.time)) return false
  if (
    c.weather &&
    (!a.weather.includes(c.weather) ||
      (c.location === 'Outdoor' && !['Clear', 'Cloudy'].includes(c.weather)))
  )
    return false
  if (c.category && c.category !== a.category) return false
  if (c.search && !contains(a, c.search)) return false
  return true
}

export function recommend(c: Criteria, list = activities) {
  return list
    .filter((a) => eligible(a, c))
    .map((a) => {
      let score = 0
      const reasons: string[] = []
      if (c.preferred?.includes(a.category)) {
        score += 12
        reasons.push('a favorite category')
      }
      const group =
        c.memberPreferences?.filter(
          (tags) => tags.includes(a.category) || tags.some((tag) => a.moods.includes(tag)),
        ).length ?? 0
      if (group) {
        score += (group / (c.memberPreferences?.length || 1)) * 18
        reasons.push('fits ' + group + ' ' + (group === 1 ? 'preference' : 'preferences'))
      }
      if (c.saved?.includes(a.id)) {
        score += 6
        reasons.push('one of your saved ideas')
      }
      if (c.previous?.includes(a.id)) score -= 20
      else if (c.previous?.length) reasons.push('new to your crew')
      if (c.minutes != null) {
        score += Math.min(1, a.minutes / c.minutes) * 5
        reasons.push('fits your ' + duration(c.minutes) + ' window')
      }
      if (c.budget != null) reasons.push(c.budget === 0 ? 'no extra cost' : 'within budget')
      if (c.minPeople) reasons.unshift('fits ' + c.minPeople + ' people')
      if (c.time) reasons.push('works in the ' + c.time.toLowerCase())
      if (c.funny) reasons.unshift('good for a laugh')
      if (c.home) reasons.unshift('play at home')
      if (c.weather)
        reasons.push(
          ['Hot', 'Cold', 'Rain'].includes(c.weather)
            ? 'works indoors'
            : 'suits ' + c.weather.toLowerCase() + ' weather',
        )
      if (!reasons.length && c.mood) reasons.push(c.mood.toLowerCase() + ' mood')
      if (!reasons.length && c.location) reasons.push('works ' + c.location.toLowerCase() + 's')
      if (!reasons.length)
        reasons.push(
          c.minPeople
            ? 'fits your group size'
            : a.moods[0].toLowerCase() + ' · ' + a.energy.toLowerCase() + ' energy',
        )
      return { activity: a, score, reason: reasons.join(' · ') }
    })
    .sort((a, b) => b.score - a.score)
}

export function duration(minutes: number) {
  if (minutes < 60) return minutes + ' min'
  const hours = Math.floor(minutes / 60)
  return hours + ' hr' + (minutes % 60 ? ' ' + (minutes % 60) + ' min' : '')
}
export function estimate(a: Activity, count = 1) {
  return a.maxBudget === 0
    ? 'Free'
    : a.minBudget === a.maxBudget
      ? '$' + a.maxBudget * count
      : '$' + a.minBudget * count + '–' + a.maxBudget * count
}
export type Vote = 0 | 1 | 2
export type Score = { interested: number; points: number }
export type Result = Score & { activity: Activity; unanimous: boolean }
export type Session = {
  ids: string[]
  scores: Score[]
  turn: number
  pass: boolean
  current: Vote[]
  round: number
}

// Assign identical weight to every player. Only the active player has an
// editable ballot. Completed ballots are folded into the running group tally.
export function newSession(
  ideas: Activity[],
  people: Person[],
  round = 0,
  samples: Vote[][] = [],
): Session {
  const choices = [...ideas.slice(round * 5), ...ideas.slice(0, round * 5)]
  const ids = [...new Set(choices.map((a) => a.id))].slice(0, 5)
  if (
    !people.length ||
    new Set(people.map((p) => p.id)).size !== people.length ||
    samples.length >= people.length
  )
    throw new Error('Each player must have a distinct seat.')
  let session: Session = {
    ids,
    scores: ids.map(() => ({ interested: 0, points: 0 })),
    turn: 0,
    pass: false,
    current: [],
    round,
  }
  for (const votes of samples) {
    for (const vote of votes.slice(0, ids.length)) session = castVote(session, vote, people.length)
    session.pass = false
  }
  return session
}
export function validSession(s: Session, ideas: Activity[], people: Person[]) {
  return (
    Array.isArray(s?.ids) &&
    s.ids.length > 0 &&
    s.ids.length <= 5 &&
    s.ids.every((id) => ideas.some((a) => a.id === id)) &&
    new Set(s.ids).size === s.ids.length &&
    Number.isInteger(s.turn) &&
    s.turn >= 0 &&
    s.turn <= people.length &&
    Number.isInteger(s.round) &&
    s.round >= 0 &&
    typeof s.pass === 'boolean' &&
    (!s.pass || (s.turn > 0 && s.turn < people.length)) &&
    Array.isArray(s.current) &&
    s.current.length < s.ids.length &&
    s.current.every((v) => [0, 1, 2].includes(v)) &&
    (!s.current.length || (!s.pass && s.turn !== people.length)) &&
    Array.isArray(s.scores) &&
    s.scores.length === s.ids.length &&
    s.scores.every(
      (score) =>
        score &&
        Number.isInteger(score.interested) &&
        Number.isInteger(score.points) &&
        score.interested >= 0 &&
        score.interested <= s.turn &&
        score.points >= score.interested &&
        score.points <= 2 * score.interested,
    )
  )
}
export function castVote(s: Session, vote: Vote, count: number): Session {
  if (s.pass || s.turn >= count || !s.ids.length || ![0, 1, 2].includes(vote)) return s
  const current = [...s.current, vote]
  if (current.length < s.ids.length) return { ...s, current }
  const scores = s.scores.map(({ interested, points }, i) => ({
    interested: interested + Number(current[i] > 0),
    points: points + current[i],
  }))
  const turn = s.turn + 1
  return { ...s, scores, turn, current: [], pass: turn < count }
}
export function rankVotes(deck: Activity[], people: Person[], s: Session): Result[] {
  if (
    !people.length ||
    s.turn !== people.length ||
    new Set(people.map((p) => p.id)).size !== people.length ||
    !validSession(s, deck, people)
  )
    return []
  return s.ids
    .map((id, i) => ({
      activity: deck.find((a) => a.id === id)!,
      ...s.scores[i],
      unanimous: s.scores[i].interested === people.length,
    }))
    .sort((a, b) => b.interested - a.interested || b.points - a.points)
}

export function wheelTarget(current: number, index: number, size: number) {
  if (
    size < 1 ||
    !Number.isInteger(size) ||
    !Number.isFinite(current) ||
    index < 0 ||
    index >= size ||
    !Number.isInteger(index)
  )
    throw new RangeError('Choose a segment on the wheel.')
  // A slice begins centered at twelve o’clock. Positive turns are clockwise.
  return current + 4 * 360 + (((-index * 360) / size - (current % 360) + 720) % 360)
}
export function wheelIndex(rotation: number, size: number) {
  return Math.round((((360 - (rotation % 360)) % 360) / 360) * size) % size
}
export function wheelSlice(pool: Activity[], limit = 8, random = Math.random) {
  // Draw without replacement, rotating the artwork where possible.
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const unique: Activity[] = [],
    extras: Activity[] = []
  for (const a of shuffled) (unique.some((x) => toyId(x) === toyId(a)) ? extras : unique).push(a)
  return spaceArtwork([...unique, ...extras].slice(0, limit), (a) => a)
}

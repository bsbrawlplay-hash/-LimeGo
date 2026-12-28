import { spaceArtwork } from './toys.ts'
import { activities, type Activity } from './catalog.ts'
import { duration, eligible, fold, recommend, type Criteria, type DiscoveryProps } from './engine.ts'

const numbers =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(
    ' ',
  )
const amounts: Record<string, number> = {
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  ninety: 90,
  hundred: 100,
}
const subjects: [RegExp, string][] = [
  [/\b(hoops|basketball)\b/, 'basketball'],
  [/soccer|football/, 'soccer'],
  [/table tennis|ping pong/, 'table tennis'],
  [/board game|tabletop/, 'board games'],
  [/co op|cooperative/, 'cooperative'],
  [/video game/, 'gaming'],
  [/cafe|coffee/, 'coffee'],
  [/gym|workout/, 'gym'],
  [/thrift|shopping/, 'shopping'],
  [/swim|pool/, 'swimming'],
  [/photo/, 'photography'],
  [/hike|hiking/, 'hiking'],
  [/bike|cycling/, 'cycling'],
  [/movie|film|cinema/, 'movie'],
  [/run(ning)?\b/, 'running'],
  [/restaurant|dinner|lunch/, 'restaurant'],
  [/draw(ing)?\b/, 'drawing'],
  ...Array.from(new Set(activities.flatMap((a) => (a.family ? [fold(a.family)] : []))))
    .sort((a, b) => b.length - a.length)
    .map((s): [RegExp, string] => [new RegExp('\\b' + s + '\\b'), s]),
  [
    /\b(pizza|dessert|sushi|camping|picnic|burger|fish(ing)?|beach|coffee|dance|bowling|karaoke|tennis|volleyball|badminton|skateboarding|museum|chess|baking|barbecue)s?\b/,
    '',
  ],
]
export function parseIntent(query: string): Criteria {
  const c: Criteria = {}
  const raw = query
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\b(one|an?|1) (?:and a half hours?|hour and a half)\b/g, '90 minutes')
    .replace(/\bhalf an? hour\b/g, '30 minutes')
    .replace(/\b(an?|one) (hour|hr)\b/g, '1 hour')
    .replace(/\b[a-z]+\b/g, (word) =>
      numbers.includes(word) ? String(numbers.indexOf(word)) : String(amounts[word] ?? word),
    )
  const q = fold(raw)
  const people = fold(raw.replace(/\$\s*\d+(?:\.\d+)?/g, 'money')).match(
    /\b(\d+)\s*(people|of us|friends?|persons?|players?|guys|pals|participants?)\b|\b(?:group|party|crew) of (\d+)|\b(?:were|we are|for|us) (\d+)\b(?! (?:hour|minute|hr|min|dollar|usd|each|bucks))/,
  )
  if (people) c.minPeople = Number(people[1] ?? people[3] ?? people[4])
  else if (/\b(couple|date|pair|duo|for two)\b/.test(q)) c.minPeople = 2
  const cost = raw.match(
    /(?:(?:under|below|less than|up to|budget(?: of)?|max)\s*)?(?:\$|usd\s*)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:dollars?|usd|bucks?|each|per person)\b|\b(?:under|below|less than|up to|budget(?: of)?)\s+(\d+(?:\.\d+)?)\b(?!\s*(?:hour|minute|min|hr))/,
  )
  if (/\b(free|no money|no cost|zero budget)\b/.test(q)) c.budget = 0
  else if (cost)
    c.budget = Math.max(
      0,
      +(Number(cost[1] ?? cost[2] ?? cost[3]) - (/under|below|less than/.test(cost[0]) ? 0.01 : 0)).toFixed(
        2,
      ),
    )
  if (c.budget !== undefined && c.minPeople && /\b(total|altogether|between us)\b/.test(q))
    c.budget = Math.floor((c.budget * 100) / c.minPeople) / 100
  const hours = raw.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/)
  const mins = raw.match(/(\d+)\s*(?:minutes?|mins?|m)\b/)
  if (hours || mins)
    c.minutes =
      Math.round(Number(hours?.[1] ?? 0) * 60) +
      Number(mins?.[1] ?? 0) -
      (/\b(?:under|less than)\s+\d+\s*(?:hour|minute|min|hr)/.test(raw) ? 1 : 0)
  if (/\b(home|stay in|staying in|house)\b/.test(q)) c.home = true
  if (/\b(indoors?|inside)\b/.test(q) || c.home) c.location = 'Indoor'
  else if (/\b(outdoors?|outside)\b/.test(q)) c.location = 'Outdoor'
  if (/\b(crazy|wild|ridiculous|funny|hilarious|silly|goofy|laugh)\b/.test(q)) c.funny = true
  const find = (pairs: [RegExp, string][]) => pairs.find(([re]) => re.test(q))?.[1]
  const tags = {
    mood: find([
      [/chill|relax|calm|cozy/, 'Chill'],
      [/creative|artsy/, 'Creative'],
      [/adventure/, 'Adventurous'],
      [/active|sporty/, 'Active'],
      [/social/, 'Social'],
    ]),
    energy: find([
      [/low energy|lazy/, 'Low'],
      [/energetic|high energy/, 'High'],
      [/medium energy/, 'Medium'],
    ]),
    time: find([
      [/tonight|evening|sunset/, 'Evening'],
      [/morning|sunrise/, 'Morning'],
      [/afternoon/, 'Afternoon'],
      [/night/, 'Night'],
    ]),
    weather: find([
      [/rain|wet/, 'Rain'],
      [/sunny|clear/, 'Clear'],
      [/cloud/, 'Cloudy'],
      [/cold|winter/, 'Cold'],
      [/hot weather|hot day/, 'Hot'],
    ]),
  }
  for (const [k, v] of Object.entries(tags)) if (v) Object.assign(c, { [k]: v })
  const subject = subjects.find(([re]) => re.test(q))
  if (subject) c.search = subject[1] || q.match(subject[0])![1]
  else {
    const category = find([
      [/sports?/, 'Sports'],
      [/gaming|games?/, 'Gaming'],
      [/food|drinks?/, 'Food & drinks'],
      [/cook/, 'Cooking'],
      [/fitness/, 'Fitness'],
      [/travel/, 'Travel'],
      [/creative/, 'Creative'],
    ])
    if (category) c.category = category
    else if (!Object.keys(c).length && !/surprise|anything|something fun/.test(q) && q)
      c.search = query.trim()
  }
  return c
}

export const collections = [
  'Limy’s Picks',
  'Free things to do',
  'Tonight',
  'Perfect for summer',
  'Stay at home',
  'Big groups',
  'Just the two of you',
  'Something ridiculous but fun',
  'Under 30 minutes',
  'Try something new',
  'Saved ideas',
]
export function criteriaFor(filters: Criteria, p: DiscoveryProps, collection = 0): Criteria {
  const n = p.participants?.length
  const c: Criteria = {
    ...filters,
    preferred: p.categories,
    memberPreferences: p.memberPreferences,
    saved: p.saved,
    previous: p.previous,
    exclude: p.rejected,
  }
  if (n && n > 1) {
    c.minPeople = n
    c.maxPeople = n
  }
  if (p.timeOfDay) c.time = p.timeOfDay
  if (p.minutes != null) c.minutes = Math.min(p.minutes, c.minutes ?? Infinity)
  const sets = [
    () => true,
    (a: Activity) => !a.maxBudget,
    (a: Activity) => a.times.includes('Evening'),
    (a: Activity) => a.location === 'Outdoor' && a.weather.includes('Clear'),
    (a: Activity) => a.home,
    (a: Activity) => a.maxPeople >= 10,
    (a: Activity) => a.minPeople === 2,
    (a: Activity) => a.funny,
    (a: Activity) => a.minutes < 30,
    (a: Activity) => !p.previous?.includes(a.id) && !p.saved?.includes(a.id),
    (a: Activity) => p.saved?.includes(a.id),
  ]
  if (collection) c.custom = activities.filter((a) => sets[collection](a)).map((a) => a.id)
  // A selected calendar window and invited friends constrain a plan even when
  // a natural-language request asks for a conflicting time or group size.
  if (
    (n && n > 1 && filters.minPeople != null && filters.minPeople !== n) ||
    (p.timeOfDay && filters.time && filters.time !== p.timeOfDay) ||
    (collection === 6 && c.minPeople != null && c.minPeople !== 2) ||
    (collection === 5 && c.minPeople != null && c.minPeople < 10) ||
    (collection === 2 && c.time && c.time !== 'Evening') ||
    (collection === 3 && c.location === 'Indoor')
  )
    c.custom = []
  return c
}

export function matches(c: Criteria, refresh = 0) {
  const ranked = recommend(c)
  // Mix the editorial picks with personal preferences, then alternate families
  // so multiple formats for a sport don't crowd out other activities.
  const picks = [
    'three-on-three-basketball',
    'pizza-by-the-slice',
    'kart-racing-cup',
    'beach-volleyball',
    'ten-pin-bowling',
    'movie-night',
    'sunset-picnic',
    'coffee-shop-adventure',
    'scenic-road-trip',
    'sushi-date',
    'table-tennis-match',
    'photography-walk',
  ]
  const seen = new Map<string, number>()
  const priority = ranked
    .map((r, i) => {
      const a = r.activity
      const index = picks.indexOf(a.id)
      const weight = refresh
        ? Math.sin((refresh + 1) * (i + 1) * 729.43) * 5
        : index < 0
          ? 0
          : 4 - index * 0.23
      return { ...r, rank: r.score + weight }
    })
    .sort((a, b) => b.rank - a.rank)
  for (const r of priority) {
    const key = r.activity.family ?? r.activity.category
    const n = seen.get(key) ?? 0
    seen.set(key, n + 1)
    r.rank -= n * 6
  }
  return spaceArtwork(
    priority.sort((a, b) => b.rank - a.rank),
    (r) => r.activity,
  )
}
export function chips(f: Criteria): [string, Criteria][] {
  const list: [string, Criteria][] = []
  if (f.minPeople != null)
    list.push([f.minPeople + ' people', { minPeople: undefined, maxPeople: undefined }])
  if (f.budget != null) list.push([f.budget ? 'Up to $' + f.budget : 'Free', { budget: undefined }])
  if (f.floor) list.push(['From $' + f.floor, { floor: undefined }])
  if (f.minutes != null) list.push([duration(f.minutes) + ' max', { minutes: undefined }])
  if (f.funny) list.push(['Funny', { funny: undefined }])
  if (f.home) list.push(['At home', { home: undefined }])
  for (const k of ['search', 'mood', 'category', 'energy', 'location', 'time', 'weather'] as const) {
    const v = f[k]
    if (v)
      list.push([k === 'energy' ? v + ' energy' : k === 'search' ? '“' + v + '”' : v, { [k]: undefined }])
  }
  return list
}
export function alternatives(f: Criteria, p: DiscoveryProps, collection = 0) {
  const changes: [string, Criteria][] = chips(f).map(([label, change]) => ['Remove ' + label, change])
  if (collection) changes.push(['Browse all collections', {}])
  if (f.minutes)
    for (const n of [120, 90, 60, 45, 30, 20, 15])
      if (f.minutes < n) changes.unshift(['Allow ' + duration(n), { minutes: n }])
  const found = new Set<string>()
  return changes.flatMap(([label, change]) => {
    const next = { ...f, ...change }
    const section = Object.keys(change).length ? collection : 0
    const c = criteriaFor(next, p, section)
    const count = activities.filter((a) => eligible(a, c)).length
    const key = Object.keys(change).join()
    if (!count || found.has(key)) return []
    found.add(key)
    return [{ label, next, section, count }]
  })
}

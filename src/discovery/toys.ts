import type { Activity } from './catalog.ts'

// Artwork for the original stable IDs, plus exceptions within a family. Never
// infer illustrations from title substrings, the position or translated copy.
const designs: Record<string, string[]> = {
  'go-kart': ['kart-racing-cup', 'go-kart', 'kart-racing', 'go-kart-racing'],
  basketball: ['three-on-three-basketball'],
  soccer: ['beach-soccer'],
  volleyball: ['beach-volleyball'],
  'ping-pong': ['table-tennis-around-the-world', 'table-tennis'],
  racket: ['badminton-doubles'],
  bowling: ['mini-bowling-alley'],
  swimming: ['indoor-swim-meetup'],
  beach: ['tide-pool-walk'],
  hiking: ['indoor-climbing-taster'],
  camping: ['campground-supper'],
  cycling: ['bike-bakery-loop'],
  sneakers: ['park-run-club', 'jump-rope-jam', 'volunteer-morning'],
  dumbbell: ['outdoor-yoga', 'group-fitness-challenge'],
  park: [
    'kite-day',
    'frisbee-golf',
    'hammock-hour',
    'lantern-walk',
    'pocket-park-tour',
    'screen-free-reset',
  ],
  map: [
    'park-orienteering',
    'postcard-day-trip',
    'old-town-audio-tour',
    'travel-planning-brunch',
    'nature-scavenger-hunt',
    'two-person-treasure-trail',
    'memory-lane-map',
  ],
  'road-trip': ['scenic-road-trip'],
  boat: ['ferry-day-out'],
  train: ['end-of-line-tour', 'train-window-sketches'],
  binoculars: ['birdwatching-breakfast', 'stargazing-night', 'skyline-spotting', 'camp-wildlife-watch'],
  plant: ['seedling-exchange', 'spring-blossom-tour', 'public-garden-tour', 'wildflower-walk'],
  shopping: ['market-color-quest', 'thrift-store-challenge', 'closet-swap', 'farmers-market-walk'],
  museum: ['gallery-crawl', 'architecture-walk', 'local-history-walk'],
  snacks: ['five-dollar-snack-challenge'],
  coffee: [
    'coffee-shop-adventure',
    'tea-flight',
    'slow-coffee-ritual',
    'mock-interview-cafe',
    'winter-cocoa-bar',
  ],
  dessert: ['mystery-dessert-night', 'cookie-decorating', 'cookie-sketch-date'],
  'ice-cream': ['ice-cream-dash', 'summer-fruit-ice-pops'],
  restaurant: [
    'potluck-dinner',
    'long-table-lunch',
    'lunch-break-catch-up',
    'sunrise-breakfast',
    'roadside-diner-run',
  ],
  cooking: ['mystery-ingredient-cooking', 'dumpling-workshop', 'soup-club', 'recipe-book-club'],
  pizza: ['home-pizza-competition'],
  picnic: ['sunset-picnic', 'trail-picnic', 'hangout'],
  burger: ['burger-dinner', 'portobello-burgers'],
  mocktail: ['homemade-mocktails'],
  'board-games': ['board-game-tournament', 'one-shot-roleplay', 'home-quiz-league', 'game-show-night'],
  'playing-cards': ['flashcard-face-off'],
  party: ['improv-cafe', 'powerpoint-party', 'twenty-questions'],
  balloon: ['balloon-keep-up'],
  chess: ['speed-chess-cafe', 'chess-match', 'checkers'],
  gaming: ['co-op-quest', 'retro-arcade-circuit', 'build-battle'],
  fort: ['living-room-fort'],
  puzzle: [
    'homemade-escape-room',
    'jigsaw-relay',
    'puzzle-magazine-break',
    'paper-tower-challenge',
    'puzzle-box-exchange',
    'mind-map-lab',
  ],
  music: ['vinyl-listening-club', 'city-sound-map'],
  karaoke: ['karaoke-night'],
  dance: ['dance-break', 'pocket-dance-party', 'dance-fitness'],
  movies: [
    'movie-marathon',
    'backyard-cinema',
    'silent-film-dubbing',
    'neighborhood-matinee',
    'one-take-film',
    'drive-in-movie',
  ],
  photography: [
    'photo-finish-relay',
    'photography-walk',
    'neighborhood-photo-bingo',
    'portrait-studio',
    'tiny-worlds',
    'photo-time-capsule',
    'photography-exhibit',
  ],
  'paint-pot': ['clay-charm-studio', 'pottery', 'ceramics'],
  painting: [
    'art-swap',
    'picnic-painting',
    'tote-printing-party',
    'sidewalk-mural',
    'coloring-circle',
    'public-art-safari',
    'blind-drawing-relay',
    'cloud-sketchbook',
    'autumn-leaf-palette',
    'two-minute-portraits',
    'street-art-stroll',
    'beach-art',
  ],
  book: [
    'tiny-zine-workshop',
    'silent-reading-club',
    'library-treasure-hunt',
    'focus-sprint',
    'teach-it-in-five',
    'language-exchange',
    'holiday-card-exchange',
    'benchside-stories',
    'bookshop-blind-pick',
    'postcards-to-the-future',
  ],
  coin: ['coin-toss-walk'],
}
const byId = new Map(Object.entries(designs).flatMap(([name, ids]) => ids.map((id) => [id, name] as const)))
const fallback: Record<string, string> = {
  Sports: 'sneakers',
  Creative: 'painting',
  Photography: 'photography',
  Fitness: 'dumbbell',
  'Outdoor adventures': 'hiking',
  'Food & drinks': 'restaurant',
  Gaming: 'gaming',
  'Group challenges': 'party',
  Travel: 'map',
  Cooking: 'cooking',
  Music: 'music',
  Learning: 'book',
}
export function toyId(a: Activity) {
  return byId.get(a.id) ?? a.toy ?? fallback[a.category] ?? 'map'
}
export const toyUrl = (a: Activity) => '/art/toys/' + toyId(a) + '.webp'

// Match each clay material to a contrasting pastel. Backgrounds stay stable
// from the discovery card to a swipe, detail view or quick plan.
const colors: Record<string, string[]> = {
  '#DDF5FF': [
    'basketball',
    'camping',
    'movies',
    'barbecue',
    'party',
    'dessert',
    'hiking',
    'boat',
    'book',
    'plant',
    'burger',
  ],
  '#FFE5D9': ['coffee', 'swimming', 'bowling', 'tennis', 'binoculars', 'map', 'train', 'chess', 'music'],
  '#E4F7D3': [
    'pizza',
    'photography',
    'shopping',
    'playing-cards',
    'karaoke',
    'ping-pong',
    'dumbbell',
    'ice-cream',
  ],
  '#FFF0B8': [
    'gaming',
    'board-games',
    'cycling',
    'racket',
    'skateboard',
    'park',
    'puzzle',
    'balloon',
    'fishing',
    'mocktail',
  ],
  '#EDE4FF': [
    'go-kart',
    'sushi',
    'beach',
    'soccer',
    'snacks',
    'restaurant',
    'sneakers',
    'paint-pot',
    'museum',
  ],
  '#FFE2EF': ['volleyball', 'picnic', 'fort', 'cooking', 'dance'],
  '#D9F6ED': ['painting', 'road-trip', 'coin', 'piggy'],
}
const tones = new Map(
  Object.entries(colors).flatMap(([color, ids]) => ids.map((id) => [id, color] as const)),
)
export const toyTone = (a: Activity) => tones.get(toyId(a)) ?? '#D9F6ED'

// Keep the first ranked item. Separate consecutive duplicates with the next
// different eligible design. Never change scores, participants or stored decks.
export function spaceArtwork<T>(items: T[], activity: (item: T) => Activity) {
  const out = items.slice()
  const art = (item: T) => toyId(activity(item))
  for (let i = 1; i < out.length; i++) {
    const previous = art(out[i - 1])
    if (art(out[i]) !== previous) continue
    let j = i + 1
    while (j < out.length && art(out[j]) === previous) j++
    if (j === out.length) break
    out.splice(i, 0, ...out.splice(j, 1))
  }
  return out
}

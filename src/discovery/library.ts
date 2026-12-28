import type { Activity, Energy, Setting } from './catalog.ts'

// Each line defines the range of players, minutes, title and a concrete way to play.
// Related formats share their venue, equipment and setup. Stable slugs are also
// used by saved ideas, calendar links and the group-vote allowlist.
export const expanded: Activity[] = []
const day = ['Morning', 'Afternoon', 'Evening']
const all = [...day, 'Night']
type Rules = [
  category: string,
  energy: Energy,
  moods: string[],
  access: string,
  safety: string,
  finish: string,
]
const sports: Rules = [
  'Sports',
  'High',
  ['Active', 'Social'],
  'Shorten the playing area or rotate through scoring and coaching.',
  'Check the surface, warm up together and stop for water breaks.',
  'Switch ends or swap roles before the final round.',
]
const trips: Rules = [
  'Outdoor adventures',
  'Medium',
  ['Adventurous', 'Social'],
  'Choose a step-free route with regular rest stops.',
  'Check conditions, stay together on public paths and turn back before dark.',
  'Regroup at the meeting point and check everyone has a way back.',
]
const food: Rules = [
  'Food & drinks',
  'Low',
  ['Chill', 'Social'],
  'Confirm seating, step-free access and dietary options.',
  'Check ingredients for allergies before ordering or sharing.',
  'Split the bill as agreed and save the group’s favorite order.',
]
const cooking: Rules = [
  'Cooking',
  'Medium',
  ['Creative', 'Social'],
  'Set up a seated prep station with ingredients in reach.',
  'Check allergies, wash hands and separate raw ingredients from ready-to-eat food.',
  'Serve small portions together and clean the kitchen as a team.',
]
const games: Rules = [
  'Gaming',
  'Low',
  ['Chill', 'Social'],
  'Enable captions or use a partner to read instructions aloud.',
  'Agree on breaks and keep in-game purchases off.',
  'Let a different player choose the next round.',
]
const art: Rules = [
  'Creative',
  'Low',
  ['Creative', 'Chill'],
  'Offer large tools, voice notes or a partner for fine details.',
  'Ask before including people or sharing their work.',
  'Display the results together and share a detail you love.',
]
const party: Rules = [
  'Group challenges',
  'Medium',
  ['Creative', 'Social'],
  'Pass freely or take part as a seated judge or narrator.',
  'Keep jokes kind and let anyone skip a prompt without explaining.',
  'Vote for the funniest moment and let the winner pick an encore.',
]
type Place = Setting | 'Home'
function make(
  rules: Rules,
  family: string,
  toy: string,
  where: Place,
  kit: string,
  setup: string,
  formats: string,
  low = 0,
  high = low,
) {
  const [category, energy, moods, accessibility, safety, finish] = rules
  const location = where === 'Home' ? 'Indoor' : where
  for (const line of formats.trim().split(/\n+/)) {
    const [head, play, price] = line.trim().split('|')
    const [range, length, ...words] = head.split(' ')
    const [minPeople, maxPeople = minPeople] = range.split('-').map(Number)
    const [minBudget, maxBudget = minBudget] = price ? price.split('-').map(Number) : [low, high]
    const title = words.join(' ').replace(/^!/, '')
    const materials = kit.split(', ')
    const id = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-$/, '')
    if (!play || !length || !title) throw Error('Invalid activity ' + line)
    expanded.push({
      id,
      title,
      family,
      toy,
      icon: toy,
      category,
      minutes: Number(length),
      minPeople,
      maxPeople,
      minBudget,
      maxBudget,
      currency: 'USD',
      moods,
      energy,
      location,
      home: where === 'Home',
      funny: words[0].startsWith('!') || rules === party,
      times: /sunset|twilight/.test(id)
        ? ['Evening']
        : /sunrise/.test(id)
          ? ['Morning']
          : location === 'Outdoor'
            ? day
            : all,
      weather: location === 'Outdoor' ? ['Clear', 'Cloudy'] : ['Clear', 'Cloudy', 'Rain', 'Hot', 'Cold'],
      description: play + '.',
      materials,
      safety,
      accessibility,
      instructions: [setup, play + '.', finish],
      checklist: [setup, ...materials.map((m) => 'Bring ' + m)],
    })
  }
}

// A match, a rotating league, a coached session and a cooperative drill
// are different ways to use the same court. Only apply these to suitable games.
function court(
  family: string,
  toy: string,
  where: Place,
  kit: string,
  setup: string,
  formats: string,
  drill: string,
  team = 1,
) {
  const sides = team * 2
  make(
    sports,
    family,
    toy,
    where,
    kit,
    setup,
    formats +
      '\n' +
      [
        [
          sides,
          40,
          family + ' match',
          'Play a friendly ' +
            family.toLowerCase() +
            ' game with ' +
            team +
            ' per side and take a break at halftime',
        ],
        [
          team * 4,
          90,
          family + ' mini league',
          'Draw four ' +
            family.toLowerCase() +
            ' teams of ' +
            team +
            ' and play six short matches so every team meets once',
        ],
        [
          sides + '-' + sides * 2,
          25,
          family + ' for beginners',
          'Pair first-timers with returning players and practice ' + drill + ' before a friendly game',
        ],
        [
          sides + '-' + sides * 2,
          15,
          family + ' warm-up',
          'Work together on ' + drill + ' and count how many repetitions you can complete in a row',
        ],
      ]
        .map(([n, t, title, play]) => n + ' ' + t + ' ' + title + '|' + play)
        .join('\n'),
  )
}
court(
  'Basketball',
  'basketball',
  'Either',
  'basketball, water',
  'Find a free half court and choose a check-in spot.',
  `
2 30 One-on-one basketball|Alternate attacks from the top of the key and play to seven
2-6 20 HORSE|Set a shot for everyone to copy and give a letter for each miss until only one player remains
3-10 25 Three-point contest|Take three shots from each of five spots and compare totals
2-8 15 Free throw challenge|Shoot ten free throws each and try to beat your personal best
2-6 20 !Trick shot showdown|Invent a standing bank shot and judge each other on accuracy and style
4-10 60 Sunset basketball|Meet an hour before sunset and switch partners each time a team reaches five
4-12 90 Basketball and pizza|Play short pickup games then share a pizza near the court after checking allergies|5-12
3-10 25 Basketball knockout|Line up with two balls and try to score before the shooter ahead of you
`,
  'chest passes',
  2,
)

court(
  'Soccer',
  'soccer',
  'Outdoor',
  'soccer ball, markers',
  'Mark two goals in a clear stretch of grass.',
  `
4-12 30 Penalty shootout|Rotate keepers and alternate five kicks per team
3-10 20 Keepy-uppies|Keep the ball off the ground and aim for one touch per player
6-16 45 Walking football|Play two short halves at walking pace with no contact
4-12 20 Soccer rondo|Form a passing circle and switch the middle player after each interception
10 60 Five-a-side soccer|Rotate goalkeepers every ten minutes during two halves
4-10 25 Dribble relay|Set up parallel slaloms and pass back to start the next turn
`,
  'short passes',
  3,
)
court(
  'Volleyball',
  'volleyball',
  'Either',
  'volleyball, net',
  'Find a free net and mark the court edges.',
  `
4-12 25 Volleyball pepper|Cycle through bump, set and controlled return in pairs
6-12 30 Three-touch volleyball|Count only points that use a pass, a set and a return
2-10 20 Serving targets|Mark three landing zones with towels and alternate serves
4-10 25 Seated volleyball|Lower the net and keep everyone seated on a smooth court
4-12 20 Circle volley|Keep a gentle volley going around the circle in name order
6-18 45 Rotating volleyball|Move one player across the net every five points to mix teams
`,
  'forearm passes',
  3,
)
court(
  'Tennis',
  'tennis',
  'Outdoor',
  'rackets, tennis balls',
  'Book a free public court and check the lines.',
  `
4 60 Mixed-up doubles|Switch tennis partners after every four games
2-4 20 Mini tennis|Use only the service boxes and soft strokes for short rallies
2-6 30 Tennis tie-breaks|Play sets of seven points and rotate the server after every two
2-4 25 Crosscourt rallies|Keep returns inside the opposite diagonal service box
2-4 30 Serve and volley|Have the server approach the net while the receiver aims wide
3 40 Two against one tennis|Give a singles player the full doubles court to aim at and rotate every game
`,
  'groundstrokes',
)
court(
  'Table tennis',
  'ping-pong',
  'Either',
  'paddles, ping pong balls',
  'Find a shared table with space on both sides.',
  `
4 35 Table tennis doubles|Alternate partners on every stroke and switch servers after two points
2-4 20 Ping pong targets|Set paper cups at the far corners and count clean hits
2-6 25 Spin practice|Ask a partner to alternate sidespin and topspin and call each one before returning
3-6 35 King of the table|Play to three points with the winner staying for up to two games
2-4 15 !Wrong-hand ping pong|Swap to your non-dominant hand for five rallies each
2-4 20 Two-bounce table tennis|Allow a second bounce to set up gentle return shots
`,
  'forehand rallies',
)
court(
  'Badminton',
  'racket',
  'Either',
  'rackets, shuttlecocks, net',
  'Use a sheltered free court with plenty of overhead space.',
  `
2-6 25 Badminton drop shots|Try to land the shuttle just over the net while a partner feeds high shots
4-8 35 Front and back doubles|Switch front and rear positions whenever you regain the serve
2-4 20 Shuttle accuracy|Place a towel on each service line and try to land serves on it
3-6 30 Badminton ladder|Swap opponents after seven points and move the winner up one place
2-6 15 Garden badminton|Use a line on the lawn in place of the net and count gentle exchanges
2-4 25 Corner clears|Alternate high returns to the left and right back corners
`,
  'underhand serves',
)
// Outings have one shared plan and a handful of optional formats suited to the route.
function outing(
  family: string,
  toy: string,
  kit: string,
  setup: string,
  formats: string,
  subject: string,
  low = 0,
  high = low,
  rules: Rules = trips,
) {
  make(
    rules,
    family,
    toy,
    'Outdoor',
    kit,
    setup,
    formats +
      '\n2-6 45 Intro to ' +
      family.toLowerCase() +
      '|Let a regular show newcomers ' +
      subject +
      ' before trying a short route together' +
      '\n2-8 60 Sunset ' +
      family.toLowerCase() +
      '|Go ' +
      family.toLowerCase() +
      ' with a west-facing halfway stop and finish the return leg before dusk' +
      '\n4-12 90 ' +
      family +
      ' club|Break into pace groups with a shared halfway break to compare notes on ' +
      subject,
    low,
    high,
  )
}
const fitness: Rules = [...trips]
fitness[0] = 'Fitness'
fitness[1] = 'High'
fitness[2] = ['Active', 'Social']
outing(
  'Cycling',
  'cycling',
  'bikes, helmets, repair kit',
  'Choose a traffic-free bike path and check brakes together.',
  `
2-6 90 Riverside bike ride|Follow the river for half an hour then stop for a rest before riding back
2-8 45 Easy park ride|Choose a quiet flat loop and let a new cyclist set the pace
3-8 75 Bike maintenance class|Learn to check tire pressure and test each bike on a short circuit
2-5 120 Bike to brunch|Link a neighborhood café to a bike trail and lock up together for a meal|8-20
2-6 90 Bicycle picnic|Pack sandwiches in panniers and stop at the first shaded picnic area|3-8
3-8 50 Cycle route swap|Let each rider lead a familiar section and regroup at every turn
2-5 60 Landmark ride|Pick three sculptures on a cycleway and stop for a group photo at each
`,
  'gears and hand signals',
)
outing(
  'Running',
  'sneakers',
  'running shoes, water',
  'Pick a well-lit path and warm up at walking pace.',
  `
2-8 25 Walk and jog|Alternate a minute of easy jogging with two minutes of walking
2-10 40 Social 5K|Choose a flat five-kilometer loop and run at conversation pace
4-16 30 Track relay|Split into teams of four or fewer and hand over after each lap
2-6 20 Hill repeats|Choose a gentle hill and walk down after each controlled climb
2-8 30 Fartlek run|Use trees to mark short stretches of faster running between easy jogs
2-6 60 Trail run|Follow a marked woodland loop and walk the uneven sections
2-8 30 Sunrise jog|Meet just after first light and pause for a stretch at the halfway point
`,
  'steady pacing',
  0,
  0,
  fitness,
)
outing(
  'Hiking',
  'hiking',
  'trail map, water, snacks',
  'Check the trail rating and agree on a turnaround time.',
  `
2-8 120 Waterfall hike|Choose a marked trail to a viewing platform and stay behind barriers
2-10 90 Woodland loop|Follow a forest trail and stop at three different tree species
2-6 180 Ridge walk|Choose a wide signed ridge path with two sheltered rest spots
2-8 60 Wetland boardwalk|Walk a raised trail together and listen for frogs at each viewing deck
2-8 120 Lakeside hike|Take the most level shoreline route and stop at a public overlook
2-6 75 Wildflower walk|Identify flowers from the path and make a list without picking any
2-6 120 Trail picnic|Bring a packed lunch to a rest area and carry out every scrap|3-8
`,
  'trail markers',
)
outing(
  'Skateboarding',
  'skateboard',
  'boards, helmets, pads',
  'Choose an uncrowded flat area at a skate park and check protective gear.',
  `
2-4 20 Balance practice|Steady the board on grass and practice stepping on and off with a friend
2-6 30 Skateboard slalom|Lay out a wide cone course and take turns making slow turns
2-5 25 Skateboard tune-up|Check trucks and bearings together before testing a slow roll
2-5 35 Flatground session|Show each other a familiar flatground move with one rider at a time
2-6 30 Skateboard stop drills|Mark stopping zones with chalk and practice slowing down smoothly
2-5 40 Skate park film crew|Film short cruising clips from outside the lane and swap roles
2-5 25 Chalk curves|Draw sweeping lines on permitted pavement and trace them at walking speed
`,
  'balance and braking',
  0,
  0,
  fitness,
)
outing(
  'City exploring',
  'map',
  'local map, water',
  'Choose a walkable neighborhood and mark a meeting point.',
  `
2-8 45 Street art stroll|Follow a public mural map and find two pieces by the same artist
2-8 60 Local history walk|Read building plaques and piece together a neighborhood timeline
2-6 60 Pocket park tour|Visit three little green spaces and pick the best reading bench
2-6 45 Architecture walk|Choose an era and look for its doorways, roofs and windows
2-8 90 Waterfront promenade|Walk between two piers and stop at the busiest public lookout
2-8 45 Farmers market walk|Compare seasonal produce at neighboring stalls and ask for cooking tips
2-6 75 Public garden tour|Visit a free garden and build an imaginary planting list together
`,
  'local landmarks',
)
const pool: Rules = [
  'Sports',
  'Medium',
  ['Active', 'Chill'],
  'Confirm pool lifts, shallow lanes and changing facilities.',
  'Use a lifeguarded pool, stay within your depth and follow pool rules.',
  'Cool down in the shallow end and check everyone is out.',
]
make(
  pool,
  'Swimming',
  'swimming',
  'Indoor',
  'swimwear, towels, goggles',
  'Check public swim hours and agree on an easy pace.',
  `
2-6 45 Lane swimming|Choose a suitable lane and regroup at the wall every four lengths
2-6 25 Kickboard practice|Use pool boards for short easy lengths with rests at the wall
2-8 45 Aqua aerobics|Join a supervised pool class and adjust the moves to suit your group|6-15
2-6 30 Water walking|Walk side by side through waist-deep water and change direction every minute
4-10 45 Swimming relay|Use reserved lanes and wait for a wall touch before each start
2-6 30 Backstroke practice|Trade observations about arm timing after each easy length
4-10 30 Pool ball passes|Stand in a shallow circle and pass a soft pool ball without splashing
2-6 40 Stroke sampler|Change strokes each length and compare which feel most comfortable
2-8 60 Swim lesson|Book a group class with a qualified instructor and practice together|10-30
2-6 25 Recovery swim|Alternate a relaxed length with a full minute of rest
`,
  3,
  8,
)
make(
  trips,
  'Beach activities',
  'beach',
  'Outdoor',
  'sun protection, water, towels',
  'Check tide times and choose a patrolled beach away from high water.',
  `
2-10 60 Sandcastle village|Give each builder a plot and connect the houses with streets
2-6 45 Beachcombing|Look for five different shell patterns and leave every find in place
4-12 45 Beach soccer|Use towels as goalposts and play short barefoot halves on clean sand
2-6 30 Beach paddleball|Bring paddles and try to keep a soft ball airborne for twenty hits
2-10 25 Beach art|Trace a giant line drawing with a stick and view it from the promenade
2-8 60 Beach picnic|Pack fruit and sandwiches for a shaded lunch on the sand|3-9
2-6 30 Shoreline stroll|Take a level walk along the firm sand at low tide
3-10 40 !Sand sculpture zoo|Assign each team a different animal and guess the species before adding labels
2-8 90 Beach cleanup|Join an organized shoreline cleanup with gloves and litter pickers
2-6 30 Seaside yoga|Use towels as mats and take turns leading gentle seated stretches
`,
)
make(
  trips,
  'Camping',
  'camping',
  'Outdoor',
  'tent, groundsheets, water',
  'Reserve a permitted campsite and check the forecast and site rules.',
  `
2-6 90 Tent pitching practice|Lay everything out and pitch the tent together before packing in reverse order
2-8 120 Camp lunch|Bring a ready-made meal to share after setting up a shaded base
2-6 120 Campsite navigation|Mark water points, toilets and trail exits on a hand-drawn site map
2-8 90 Camp craft|Bring spare cord and teach each other knots for securing baggage
2-6 90 Packing rehearsal|Compare day packs and distribute shared kit before a short test walk
2-8 120 Hammock camp|Use approved stands and swap a favorite short story in the shade
2-8 180 Family camp games|Pack a soft ball and beanbags for a series of lawn games between tents
2-6 90 Shelter setup|Practice pitching a rain tarp on permitted supports and check the drainage
2-8 120 Camp wildlife watch|Settle at a designated viewing point and tally sightings without feeding animals
2-8 90 Leave-no-trace walk|Join a ranger talk about protecting campsites and inspect your own pitch
`,
  5,
  15,
)
make(
  trips,
  'Fishing',
  'fishing',
  'Outdoor',
  'permits, tackle, life jackets',
  'Check licensing, local catch rules and a safe shoreline casting distance.',
  `
2-4 120 Pier fishing|Choose a permitted platform and compare the depth of your catches
2-4 90 Pond fishing|Set up floats at a managed fishery and try different bait
2-4 90 Fly casting lesson|Book a qualified guide for a dry-land casting workshop|20-50
2-6 45 Casting practice|Use hook-free practice plugs and a clear marked area to aim for a hoop
2-6 30 Fishing knots|Practice tying a loop and a clinch knot on blunt rings before heading out
2-4 120 Sunrise fishing|Meet after first light and record changes in surface activity
2-4 90 Lure swap|Each bring two legal lures and swap techniques halfway through
2-6 60 Angling clinic|Visit a club open day to learn responsible handling from local anglers
2-4 60 Fishing rig workshop|Assemble and compare two float setups on the bank
2-4 120 Catch log|Sketch each species seen from shore and record the time and conditions
`,
  4,
  18,
)
make(
  [
    'Travel',
    'Low',
    ['Adventurous', 'Social'],
    'Pick accessible stops and check vehicle access.',
    'Use a licensed rested driver and seat belts. A passenger handles navigation.',
    'Check fuel and take a break before the return drive.',
  ],
  'Road trip',
  'road-trip',
  'Either',
  'vehicle, directions, water',
  'Choose a route, schedule rest stops and agree on fuel costs.',
  `
2-5 180 Coastal road trip|Follow the shoreline and pull into two designated sea overlooks
2-5 120 Small town drive|Park near the main square and explore independent shops on foot
2-5 150 Farm stand tour|Connect two local farms and sample what is in season|8-20
2-5 120 Scenic overlook drive|Find a hilltop parking area and watch the view from a legal lookout
2-5 180 Roadside diner run|Find an old diner along a scenic highway and share lunch|12-30
2-5 120 Childhood neighborhood tour|Let each passenger choose one public place from their childhood
2-5 180 Mountain road trip|Pick a paved scenic route and stop at a visitor center for local history
2-5 120 Drive-in movie|Reserve a parking spot for an outdoor screening and tune in together|10-25
2-5 150 Covered bridge tour|Plot a loop past two historic bridges with legal parking nearby
2-5 120 Orchard outing|Book a seasonal picking slot and bring home a shared basket|8-22
`,
  4,
  12,
)
function tasting(
  family: string,
  toy: string,
  setup: string,
  formats: string,
  low: number,
  high: number,
  item: string,
  place: Place = 'Indoor',
) {
  make(
    food,
    family,
    toy,
    place,
    'payment, menu',
    setup,
    formats +
      '\n2-4 35 ' +
      family +
      ' tasting|Order two small portions of ' +
      item +
      ' in contrasting styles and compare textures' +
      '\n2 45 ' +
      family +
      ' date|Choose ' +
      item +
      ' for each other from a shortlist of three favorites' +
      '\n3-8 90 ' +
      family +
      ' crawl|Map two nearby spots for ' +
      item +
      ' and split a different specialty at each|' +
      low * 2 +
      '-' +
      high * 2,
    low,
    high,
  )
}
tasting(
  'Coffee',
  'coffee',
  'Find a café with enough seats and check its opening hours.',
  `
2-8 45 Morning coffee|Meet before work and share one thing you are looking forward to
2-4 30 Espresso stop|Ask about the house blend and try a small espresso together
2-6 45 Latte art lesson|Join a barista demo and practice pouring a simple heart|10-25
2-6 90 Café study hour|Set two focus blocks with a drink break in between
2-8 45 Iced coffee break|Compare cold brew and iced filter coffee with a shared pastry
2-6 75 Café sketch session|Bring pencils and sketch the view through the window
2-8 60 Coffee and crossword|Bring a newspaper and solve the weekend puzzle over hot drinks
`,
  3,
  8,
  'coffee',
)
tasting(
  'Pizza',
  'pizza',
  'Pick a pizzeria and agree on crust and dietary preferences.',
  `
2-8 30 Pizza by the slice|Stop at a counter and mix slices to build a shared pie
3-10 60 Half-and-half pizza|Pair two topping choices per pie so everyone gets a favorite
2-6 45 Neapolitan pizza night|Watch a wood-fired oven at work and share a classic margherita
3-10 90 Deep dish dinner|Order ahead for a slow-baked pie and split a salad|10-22
2-8 60 Pizza and trivia|Bring question cards and play short rounds between slices
2-6 45 White pizza lunch|Try a tomato-free pie and guess the cheese blend
4-16 75 Team pizza supper|Reserve a long table and let each end order a pie for the other
`,
  5,
  12,
  'pizza',
)
tasting(
  'Sushi',
  'sushi',
  'Choose a sushi restaurant with clearly labeled ingredients.',
  `
2-6 60 Conveyor belt sushi|Agree on a plate limit and count colors as you go
2-6 45 Vegetarian sushi lunch|Order avocado, cucumber and pickled vegetable rolls to share
2-4 45 Hand roll bar|Sit at the counter and choose one made-to-order roll at a time
2-6 60 Bento dinner|Try mixed boxes with cooked rolls and compare side dishes
2-6 45 Sushi set lunch|Choose the lunch special and learn the names of each piece
4-12 60 Sushi platter party|Split a party tray and make a guide to the different fillings
2-4 90 Chef’s sushi menu|Reserve a counter spot and let the chef choose the sequence|30-65
`,
  9,
  20,
  'sushi',
)
tasting(
  'Dessert',
  'dessert',
  'Check bakery hours and choose a counter with seating.',
  `
2-6 30 Pastry break|Choose one flaky and one filled pastry to split over tea
2-6 40 Cake by the slice|Share contrasting cakes and match each with a drink
2-8 30 Doughnut box|Build a mixed box and divide each doughnut into tasting bites
2-4 45 Chocolate café|Pair small squares of chocolate with fruit or warm cocoa
2-8 30 Waffle stop|Split a waffle with individual bowls of toppings
2-6 25 Macaron sampler|Order a color spectrum of macarons and guess each filling
2-6 30 Bakery breakfast|Pick warm rolls as the bakery opens and enjoy a slow start
`,
  3,
  9,
  'dessert',
)
tasting(
  'Ice cream',
  'ice-cream',
  'Choose a scoop shop that can accommodate everyone’s allergies.',
  `
2-8 20 Gelato stop|Pair a familiar scoop with the shop’s seasonal flavor
2-6 30 Sundae bar|Build matching sundaes with one different topping each
2-6 25 Sorbet break|Pick fruit sorbets and see which pair makes the best blend
2-8 30 Milkshake meetup|Order small shakes and invent a name for each mix
2-4 25 Ice cream sandwiches|Choose cookies to complement a favorite scoop
2-6 20 Affogato afternoon|Order vanilla scoops topped with espresso or decaf and compare melting times
2-6 25 Soft serve swirl|Find a two-flavor machine and choose contrasting crunchy toppings
`,
  3,
  7,
  'ice cream',
)
make(
  food,
  'Restaurants',
  'restaurant',
  'Indoor',
  'payment, reservation',
  'Pick a restaurant within reach and confirm the menu and table size.',
  `
2-10 60 Taco night|Order individual tacos and pass around a salsa sampler
2-8 75 Noodle house|Choose different broths and compare the noodle styles
3-10 90 Dim sum brunch|Order small steamer baskets in waves so everyone can choose
2-6 60 Burger dinner|Share sides and compare a house burger with a custom build
2-6 75 Pasta night|Choose a neighborhood Italian spot and match sauces with pasta shapes
3-12 90 Family-style dinner|Order one dish per pair and pass plates around the table
2-10 60 Food hall lunch|Meet at a central table and bring back a personal favorite from any stall
4-12 90 Birthday brunch|Reserve a table and collect a favorite memory for the guest of honor
2-8 75 Breakfast for dinner|Find an all-day diner and split sweet and savory breakfast plates
3-10 90 Tapas night|Let a different person choose the next small plate each round
`,
  10,
  24,
)
make(
  cooking,
  'Home cooking',
  'cooking',
  'Home',
  'ingredients, cookware, utensils',
  'Choose a recipe and divide shopping, prep and cleanup.',
  `
2-6 60 Fresh pasta|Roll a simple dough into sheets and slice ribbons for a quick sauce
2-8 45 Taco bar|Set out warm beans, tortillas and chopped toppings for everyone to assemble
2-8 30 Sandwich swap|Build two sandwich halves each and trade one with a partner
2-6 45 Homemade sushi|Roll nori around cooked rice and sliced vegetables on a bamboo mat
2-8 45 Pancake brunch|Take turns at the pan while the rest prepare fruit and toppings
2-6 60 Curry night|Build a mild vegetable curry and let everyone season their own bowl
2-6 40 Stir-fry supper|Prep vegetables in separate bowls and cook small batches in a hot pan
2-8 60 Chili cook-off|Make two bean chili recipes and compare them with the same toppings
2-4 25 Salad lunch|Choose a grain, a crunchy topping and a homemade vinaigrette together
2-8 90 Bread workshop|Knead and shape quick flatbreads and serve with a homemade dip
`,
  3,
  8,
)
make(
  cooking,
  'Baking',
  'dessert',
  'Home',
  'baking supplies, oven mitts, mixing bowls',
  'Choose a tested recipe and set up measuring stations.',
  `
2-8 60 Brownie bake|Divide one batter between two tins and add different mix-ins
2-6 75 Banana bread|Mash ripe bananas and bake two small loaves to share
2-6 60 Jam tarts|Line small tins with pastry and fill each with a different preserve
2-8 50 Cookie swap|Bake a batch per pair and pack a mixed bag for each guest
2-8 90 Cupcake studio|Bake plain cupcakes and try three piping tips on cooled cakes
2-6 45 Fruit crumble|Layer seasonal fruit under an oat topping and bake until golden
2-8 45 Muffin morning|Split a base batter between sweet and savory fillings
2-6 60 Homemade pretzels|Twist soft dough into knots and compare salt and cinnamon toppings
2-6 45 Scone afternoon|Pat out dough and cut triangles to serve with jam
2-8 75 !Ugly cake contest|Turn cooled sponge into the silliest edible creature with colored frosting
`,
  2,
  6,
)
make(
  cooking,
  'Barbecue',
  'barbecue',
  'Outdoor',
  'grill, ingredients, serving trays',
  'Use a permitted outdoor grill with one adult cook and separate serving tools.',
  `
3-12 90 Backyard barbecue|Share grilled corn and cooked burgers with a table of condiments
2-8 60 Vegetable skewers|Thread peppers and zucchini by cooking time and finish with herbs
2-8 50 Corn on the cob|Grill ears in foil and try different flavored butters
2-8 60 Grilled flatbreads|Top prepared bases with tomato and cheese and heat under a closed lid
2-8 45 Barbecue fruit|Grill pineapple and peach halves and serve with yogurt
3-12 75 Picnic grill|Reserve a park grill and bring precooked favorites to heat and share
2-8 60 Tofu barbecue|Press and marinate tofu before grilling thick slices
2-8 90 Loaded baked potatoes|Wrap potatoes in foil and build a toppings table while they cook
3-10 60 Grilled sandwiches|Toast filled rolls on a griddle and split each into tasting portions
2-8 60 Portobello burgers|Grill marinated mushrooms and assemble buns with greens and relish
`,
  4,
  12,
)
make(
  cooking,
  'Snacks',
  'snacks',
  'Home',
  'snacks, bowls, ingredient labels',
  'Set out small bowls and check every ingredient together.',
  `
2-8 15 Trail mix bar|Blend dried fruit, seeds and cereal into individual snack bags
2-8 20 Popcorn flavors|Try two homemade seasoning blends on freshly popped corn
2-10 20 !Snack awards|Nominate a snack for crunch, color and most surprising aftertaste
2-6 20 Dip trio|Blend three bean dips with different herbs and sample with vegetables
3-12 25 Snack board|Give everyone a section of the board and build a shared mosaic
2-8 15 !Cracker engineering|Use crackers and spread to build a freestanding edible tower
2-8 20 Fruit kebabs|Alternate sliced fruits on blunt sticks in a repeating color pattern
2-6 20 Yogurt parfaits|Layer granola, yogurt and fruit in clear glasses and trade recipes
2-8 15 !Snack commercials|Film a dramatic thirty-second pitch for an ordinary cracker
2-8 20 Chips and salsa|Make a fresh tomato salsa and compare three kinds of chips
`,
  1,
  5,
)
make(
  games,
  'Cooperative video games',
  'gaming',
  'Home',
  'shared game, controllers',
  'Choose an owned cooperative game with enough player slots.',
  `
2-4 45 Co-op campaign|Clear one story chapter and pause at a checkpoint together
2-4 30 Couch co-op|Pick a split-screen platformer and help each other through three levels
2-4 60 Survival base|Build a shelter together in a sandbox game before the first in-game night
2-4 25 Puzzle partners|One player reads the clues while the other handles the controls
2-4 45 Farming game night|Share a virtual farm and divide planting, harvesting and decorating
2-4 30 Virtual kitchen|Choose a cooking game and rotate prep, cooking and service each round
2-4 45 Dungeon party|Pick complementary roles and clear a short dungeon without losing a teammate
2-4 20 Boss battle|Practice one boss encounter and swap tactics after each attempt
2-4 45 Co-op treasure hunt|Revisit a familiar game level and find its missing collectibles
2 25 !One controller, two players|Split movement and action buttons between two players in a simple platformer
`,
)
make(
  games,
  'Console gaming',
  'gaming',
  'Home',
  'console, controllers, games',
  'Choose an owned game and check accessibility settings.',
  `
2-8 45 Kart racing cup|Race four tracks and tally finishing positions across heats
2-8 60 Fighting game bracket|Draw a bracket and play best-of-three rounds with a consolation match
2-8 25 Arcade high scores|Take two turns each on a classic score-based game
2-8 45 Virtual soccer league|Pick evenly rated teams and play five-minute fixtures
2-6 25 !Random character battle|Use the random selector and improvise a backstory before each match
2-6 45 Speedrun practice|Choose one short level and trade tips between timed attempts
2-8 40 Rhythm game session|Build a short set and take turns matching the beat
2-6 30 Character design|Use a game editor to create characters from the same written prompt
2-8 45 !Backseat gaming|Let the audience vote on every story choice in a narrative game
2-8 60 Retro console night|Bring out childhood games and let each owner teach a favorite level
`,
)
make(
  games,
  'Board games',
  'board-games',
  'Home',
  'game set, scorepad',
  'Check that you have the game and lay out a shared table.',
  `
2 30 Chess match|Play two short games and swap colors halfway
2 25 Checkers|Alternate colors and compare opening moves after the rematch
2-4 45 Dominoes|Match open ends and count remaining pips when someone empties their hand
2-4 60 Word board game|Build intersecting words on a letter board and score each turn
2-4 45 Tile laying|Build a shared landscape and compare completed roads and cities
2-6 60 Cooperative board game|Choose a shared objective and discuss each turn before moving
2-8 20 Memory pairs|Lay matching cards face down and take another turn after every pair
2-6 30 Dice night|Roll five dice up to three times and keep your highest matching set
2 30 Backgammon|Race your pieces home and reverse the board for a second game
2-6 30 Block tower|Remove a lower block and add it to the top without tipping the tower
`,
)
make(
  games,
  'Playing cards',
  'playing-cards',
  'Home',
  'playing cards, paper',
  'Shuffle a standard deck and clear a playing surface.',
  `
2-6 25 Go fish|Collect sets of four by asking opponents for ranks you hold
2-5 25 Crazy eights|Match suit or rank and use eights to change the active suit
2-4 30 Rummy|Draw and discard to build sets or suited sequences of three or more
2 20 Speed cards|Race to place adjacent ranks on either of two central piles
2-6 20 !Bluff|Discard face down in rank order and challenge suspected bluffs
4 45 Hearts|Avoid winning hearts and the queen of spades in each trick
4 45 Spades|Pair up and bid how many tricks your team can win with spades as trump
2 15 Higher or lower|Predict the next card and try to build the longest correct streak
2-6 15 Card house|Build the tallest structure using only folded pairs of leaning cards
2-6 20 Card magic|Teach one another a simple key-card trick and perform in pairs
`,
)
make(
  [
    'Indoor activities',
    'Medium',
    ['Active', 'Social'],
    'Ask for ramps, bumpers and lightweight balls.',
    'Wait behind the foul line until the lane is clear.',
    'Compare scorecards and return rental equipment.',
  ],
  'Bowling',
  'bowling',
  'Indoor',
  'lane booking, socks',
  'Reserve enough lanes for the group and rent fitted shoes.',
  `
2-6 60 Ten-pin bowling|Play a standard game of ten frames and cheer each spare
4-12 75 Bowling doubles|Pair players and add both scores for a team total
2-8 60 Spare practice|Track only pins cleared on the second ball of each frame
2-8 60 Bumper bowling|Request bumpers for everyone and aim for a personal best
4-12 90 Bowling league night|Play two games and rank teams by improvement|14-30
2-8 60 Glow bowling|Book a neon session and choose team colors
2-6 60 Bowling bingo|Mark a grid of pin counts as you hit them and aim for a full row
2-8 60 Team bowling|Take turns playing one frame each toward a collective target
2-6 60 Precision bowling|Predict a pin count before each frame and score for exact guesses
4-12 75 Baker bowling|Alternate bowlers within each shared team game and rotate the starting order
`,
  7,
  16,
)
make(
  [
    'Movies & shows',
    'Low',
    ['Chill', 'Social'],
    'Choose captioned titles and enable audio description when available.',
    'Agree on a rating and check content warnings together.',
    'Take a break and compare favorite scenes.',
  ],
  'Movies',
  'movies',
  'Home',
  'screen, film access',
  'Choose a film you already have access to and confirm the runtime.',
  `
2-10 120 Movie night|Vote between three films and dim the lights for the winner
2-8 90 Documentary night|Choose a topic nobody knows well and compare what surprised you
2-8 45 Short film festival|Each pick a short under five minutes and vote for audience favorite
2-8 120 Animated feature|Revisit a favorite animated movie and look for background details
2-10 120 Mystery movie|Pause before the final reveal and write down each suspect
2-8 120 Comedy night|Choose a classic comedy and swap favorite lines afterward
2-8 120 Movie bingo|List familiar movie clichés and mark each one as it appears
2-8 60 Pilot episode club|Try two short opening episodes and vote on which series to continue
2-8 120 Film club for two generations|Invite someone to introduce a film from their youth
2-8 20 !Trailer detectives|Mute three unfamiliar trailers and invent a plot before replaying with sound
`,
)
make(
  party,
  'Karaoke',
  'karaoke',
  'Home',
  'karaoke tracks, screen',
  'Queue tracks everyone can access and agree on a comfortable volume.',
  `
2-10 45 Duet night|Choose songs with two parts and switch lead voices on the second verse
3-12 45 Karaoke roulette|Draw a number from an agreed list and sing the matching chorus
2-12 30 Lip sync battle|Mime a favorite chorus and use a household object as a microphone
3-12 30 Karaoke charades|Act out a song title until the room starts singing it
2-10 30 Genre swap|Perform a familiar tune in a completely different style
3-12 25 Chorus relay|Hand the lead to the next person at the end of every line
2-12 30 Living room concert|Give each singer a stage name and introduce their performance
2-8 20 Humming game|Hum a melody without words and award a point for guessing the title
3-12 30 Backing band|Give every non-singer a pretend instrument and choreograph an entrance
2-8 20 Opera errands|Turn a mundane shopping list into a grand improvised aria
`,
)
make(
  art,
  'Drawing',
  'painting',
  'Home',
  'paper, pencils, colors',
  'Set out a page per person and decide on a common subject.',
  `
2-8 25 Still life drawing|Arrange three objects near a window and draw them from different angles
2-8 20 Continuous line portraits|Sketch a partner without lifting your pencil from the page
2-12 20 !Exquisite corpse|Fold each page to hide a drawing and pass it on for the next body part
2-8 45 Comic strip|Draw four panels about an ordinary morning with an unexpected ending
2-8 20 !Scribble monsters|Exchange random squiggles and turn each into a creature
2-6 45 Watercolor postcards|Bring watercolors and paint a view for someone you miss
2-8 30 Character sheets|Draw the same fictional character in three different moods
2-6 20 Shadow tracing|Outline a shadow on paper and turn it into a landscape
2-8 30 Album cover art|Design a record sleeve inspired by a shared playlist
2-10 20 !Drawing telephone|Alternate pictures and written guesses on folded pages and reveal the chain
`,
)
make(
  [
    'Photography',
    'Low',
    ['Creative', 'Social'],
    'Use timers, stands or voice control to frame shots.',
    'Ask permission before taking or sharing portraits.',
    'Pick a favorite frame from each camera for a private album.',
  ],
  'Photography',
  'photography',
  'Either',
  'camera or phone',
  'Find a well-lit spot and agree on a theme.',
  `
2-6 20 Macro photography|Photograph small textures up close and guess the original objects
2-6 30 Reflection portraits|Use mirrors or windows to frame a partner indirectly
2-8 25 Color study|Take five pictures dominated by one shade and build a mosaic
2-6 45 Photo recreation|Recreate a childhood snapshot using whatever props are on hand
2-6 20 !Forced perspective|Line up a tiny object so a friend looks smaller than it
2-6 45 Stop motion|Move a small object between still frames to tell a short story
2-6 30 Black and white photos|Look for strong light and shadow before switching to monochrome
2-8 30 Group portrait|Set a timer and recreate three group poses with different arrangements
2-8 20 !Fake product photography|Stage a luxurious advertising shoot for a boring household item
2-6 40 Photo essay|Tell a wordless story with a beginning, middle and end in six frames
`,
)
make(
  party,
  'Improv',
  'karaoke',
  'Home',
  'paper, pens, timer',
  'Collect lighthearted prompts in a bowl and clear a small stage.',
  `
3-16 20 Fake press conference|Interview a friend who has to guess what ridiculous award they won
2-10 15 One-word story|Build a story around the circle one word at a time
3-12 20 Human sound effects|Two actors mime a scene while others supply the noises
2-12 20 Bad inventions|Pitch a product that solves a problem nobody has
3-12 20 Expert panel|Answer serious questions as experts in entirely made-up subjects
2-10 15 Questions only|Act out a scene using only questions until someone slips
3-14 20 Freeze frame|Pause an improvised scene and swap in an actor with a new context
2-10 15 Wrong answers|Ask easy questions and reward the most convincing incorrect answer
3-12 20 Tiny courtroom|Hold a mock trial over a missing sock with witnesses and a judge
2-10 15 Alphabet actors|Start each line of dialogue with the next letter of the alphabet
`,
)
make(
  party,
  'Party games',
  'party',
  'Home',
  'paper, pens, timer',
  'Split into loose teams and let everyone contribute a prompt.',
  `
4-20 25 Charades|Mime titles without speaking and give each team one minute to guess
4-20 30 Fishbowl|Reuse the same prompt slips for description, single-word clues and mime
3-16 20 Two truths and a lie|Share three harmless claims and let the room spot the invention
3-16 20 Who am I|Hold a mystery name facing out and ask yes-or-no questions
4-24 20 Human bingo|Find someone who fits each square of a homemade facts grid
4-20 25 Forbidden words|Describe a target word without using the three obvious clues
4-18 20 Caption contest|Write anonymous captions for a picture and vote on the funniest
3-16 15 Would you rather|Invent two silly alternatives and argue for the less popular choice
4-24 20 Statue museum|Pose as ridiculous sculptures while a guide invents their histories
4-20 25 Reverse charades|Have the whole team act out a clue for one person to guess
`,
)
make(
  [
    'Indoor activities',
    'Low',
    ['Chill', 'Adventurous'],
    'Check accessible routes, seating and quiet hours.',
    'Follow venue rules and avoid blocking other visitors.',
    'Meet at the exit and compare highlights.',
  ],
  'Museum',
  'museum',
  'Indoor',
  'entry pass, gallery map',
  'Choose a museum and confirm admission prices and opening hours.',
  `
2-8 90 Art museum visit|Choose one gallery per person and share a favorite piece
2-8 90 Science museum|Try three hands-on exhibits and explain one discovery to each other
2-10 90 Natural history museum|Follow the fossil displays from the oldest specimen to the newest
2-8 60 Local history museum|Find an old map and trace a street you both know
2-8 60 Design museum|Pick an everyday object and see how its design changed over time
2-6 60 Museum sketch hour|Bring permitted pencils and sketch the same sculpture from different sides
2-6 45 Free museum afternoon|Find a confirmed free-entry session and explore one wing|0
2-8 90 Guided gallery tour|Join a docent tour and ask one question about the collection
2-6 60 Photography exhibit|Pick two prints with similar subjects and compare how they frame the scene
2-6 45 Museum postcards|Choose an artwork for a friend and explain why it reminds you of them
`,
  5,
  15,
)

make(
  [
    'Fitness',
    'Medium',
    ['Active', 'Social'],
    'Request accessible machines and ask staff about seated adaptations.',
    'Follow the trainer’s advice and stay within your comfort zone.',
    'Wind down with a slow walk and wipe down shared equipment.',
  ],
  'Gym',
  'dumbbell',
  'Indoor',
  'day pass, towel, water',
  'Check guest access and ask staff to demonstrate unfamiliar equipment.',
  `
2-6 45 Gym buddies|Take neighboring cardio machines and switch stations halfway
2-6 30 Gym orientation|Book a guided introduction and choose three stations to revisit
2-8 45 Group spin class|Reserve neighboring bikes for a beginner instructor-led session
2-8 45 Pilates class|Join a beginner mat class and ask about modifications together
2-8 60 Dance fitness|Sign up for a low-impact dance class and practice the last sequence
2-4 30 Rowing session|Set a shared distance goal and add up individual machine totals
2-6 25 Mobility break|Follow a guided stretch class in the gym studio
2-6 30 Indoor walking club|Choose a level treadmill setting and catch up while walking
2-6 45 Strength workshop|Ask a coach to walk you through a beginner circuit|10-25
2-6 45 Boxing fitness|Join a coach-led noncontact class with borrowed gloves|8-20
`,
  4,
  12,
)
make(
  [
    'Indoor activities',
    'Low',
    ['Creative', 'Social'],
    'Choose shops with seating and navigable aisles.',
    'Check resale items before buying and stick to the agreed spending limit.',
    'Return unwanted finds to their racks and compare favorite discoveries.',
  ],
  'Shopping and thrifting',
  'shopping',
  'Indoor',
  'shopping list, reusable bag',
  'Pick a local secondhand shop with a section that interests everyone.',
  `
2-6 60 Vintage shopping|Choose a decade and hunt for a wearable piece from that era|5-20
2-6 45 Thrift shop styling|Pick outfits for each other using only items already on display
2-6 45 Vinyl hunt|Browse used records and find a cover that tells a story
2-6 30 Window shopping|Choose one dream item each and compare without buying anything
2-6 45 Secondhand book swap|Find an inexpensive used book for a friend and exchange at checkout|2-8
2-6 45 !Thrift store detectives|Find a strange gadget and invent three plausible uses for it
2-6 60 Upcycling hunt|Find a plain garment to personalize with fabric scraps at home|3-10
2-6 60 Flea market gifts|Draw names and choose a tiny treasure for your person|1-5
2-6 40 Color matching|Bring a swatch from home and find a perfect match on the racks
2-6 45 !Dream apartment|Plan an imaginary living room together from secondhand furniture
`,
)

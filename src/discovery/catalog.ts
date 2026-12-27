// Prices are estimates per person assuming access to the listed equipment.
// Instructions and materials belong to individual ideas. Access and safety notes
// are shared by related activities unless a particular outing needs more detail.
export type Setting = 'Indoor' | 'Outdoor' | 'Either'
export type Energy = 'Low' | 'Medium' | 'High'
export type Activity = {
  id: string; title: string; description: string; instructions: string[]; category: string
  minBudget: number; maxBudget: number; currency:'USD'; minPeople:number; maxPeople:number
  minutes:number; location:Setting; energy:Energy; moods:string[]; weather:string[]; times:string[]
  materials:string[]; accessibility:string; checklist:string[]; icon:string; safety:string
}
export const moods = ['Chill','Active','Creative','Adventurous','Social'] as const
export const times = ['Morning','Afternoon','Evening','Night']
export const weather = ['Clear','Cloudy','Rain','Hot','Cold']
const L='Low', M='Medium', H='High', I='Indoor', O='Outdoor', E='Either'
const all=times, day=times.slice(0,2), pm=times.slice(1), late=times.slice(2), bright=times.slice(0,3)
const chill='Chill', social='Social', active='Active', creative='Creative', adventure='Adventurous'
type Mood=typeof moods[number]
type Idea=[
 title:string, description:string, steps:string, materials:string,
 low:number, high:number, people:number, cap:number, minutes:number, location:Setting,
 energy:Energy, tags:Mood[], times:string[], icon?:string, safety?:string, accessibility?:string,
]
const rows:Activity[]=[]
function group(category:string, art:string, access:string, care:string, ideas:Idea[]){
 for(const [title,description,steps,kit,minBudget,maxBudget,minPeople,maxPeople,minutes,location,energy,moods,times,icon=art,safety=care,accessibility=access] of ideas){
   const materials=kit.split(', ')
   const instructions=steps.split(' / ')
   rows.push({
     id:title.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''), title, description, category, instructions, materials,
     minBudget,maxBudget,minPeople,maxPeople,currency:'USD',minutes,location,energy,moods,times,icon,safety,accessibility,
     weather: title==='Stargazing Night'?['Clear']:location==='Outdoor' ? ['Clear','Cloudy'] : weather,
     checklist:[location==='Indoor'?'Confirm a space to meet':location==='Outdoor'?'Check the weather and route':'Choose a meeting spot',...materials.map(m=>'Bring '+m),instructions[0]],
   })
 }
}

group('Food & drinks','Coffee','Pick a step-free venue with seating, a quiet corner and readable menus.','Check everyone’s allergies and dietary needs before ordering or sharing.',[
 ['Five-Dollar Snack Challenge','Turn a tiny shopping budget into a blind tasting.','Agree on a five-dollar limit / Buy one unusual snack each and keep the label / Number the dishes and vote for the best surprise','snacks, labels, napkins',2,5,3,8,60,E,L,[social,adventure],bright,'Snack'],
 ['Coffee Shop Adventure','Explore a new café and compare signature drinks.','Choose a café everyone can reach / Order individual drinks within budget / Score the atmosphere and sketch the best cup','a notebook, pencils',3,9,2,6,60,I,L,[chill,social],bright],
 ['Mystery Dessert Night','Guess the flavor in each unmarked dessert cup.','Agree on dietary limits and collect ingredient lists / Divide desserts into numbered cups / Guess the flavors and reveal the ingredients','small cups, desserts, spoons',4,12,3,10,60,I,L,[creative,social],late,'Snack'],
 ['Market Color Quest','Make a bright rainbow of market finds.','Pick a walkable market and assign a color to each pair / Find a small item in your color / Meet at the entrance for a rainbow group photo','a shopping bag, a camera',2,8,3,12,90,O,M,[creative,active],day,'Camera'],
 ['Tea Flight','Build a tasting menu from everyone’s tea cupboard.','Choose three contrasting teas / Brew one pot at a time and note the aromas / Trade tasting notes and crown a favorite','tea, mugs, a kettle',0,4,2,8,45,I,L,[chill,social],all],
 ['Sunrise Breakfast','Meet for pastries while the sky turns gold.','Check local sunrise and pick a public viewpoint / Bring breakfast in individual bags / Eat together as the light changes','breakfast, a thermos, a blanket',2,9,2,10,60,O,L,[adventure,chill],['Morning'],'Picnic'],
])

group('Outdoor adventures','Walking','Check surfaces and rest stops. Offer a shorter step-free loop to the same meeting point.','Check conditions and daylight before setting out. Stay on open public routes.',[
 ['Sunset Picnic','Pack your favorite bites and catch the last golden rays.','Choose a level public spot with a sunset view / Split snacks, fruit and drinks between friends / Arrive before golden hour and pack everything out','a blanket, picnic snacks, water',5,10,2,12,90,O,L,[chill,social],['Afternoon','Evening'],'Picnic','Check allergies, sunset time and the route back.'],
 ['Bike & Bakery Loop','Ride an easy loop with a bakery break halfway.','Trace a low-traffic loop / Check bikes and agree on regroup points / Stop for buns halfway and ride home together','bikes, helmets, water',3,12,2,8,120,O,M,[active,adventure],day,'Road trip','Use appropriate cycle paths and keep a comfortable pace for the whole group.','Check the route for adapted cycles. Offer a meetup at the bakery.'],
 ['Park Orienteering','Map a miniature navigation course under the trees.','Mark five public landmarks on a park map / Swap routes in pairs / Note one clue from every stop and meet at the finish','park maps, pens, water',0,0,4,16,90,O,M,[adventure,active],day,'Map'],
 ['Ferry Day Out','See your own skyline from the water.','Check the public timetable and return fare / Choose an accessible crossing and pack lunch / Walk the waterfront before the return sailing','fare money, packed lunch',6,24,2,8,180,O,L,[chill,adventure],day,'Map','Confirm sailings and weather with the operator. Follow crew instructions.'],
 ['Campground Supper','Cook and tell stories at a public campsite.','Reserve a permitted site / Plan a no-flame picnic supper / Swap stories at dusk and clear up together','a picnic meal, lanterns, chairs',5,20,3,10,180,O,M,[social,adventure],['Afternoon','Evening'],'Picnic','Check site rules, allergies and sunset time. Keep food and waste secured.'],
 ['Kite Day','Turn a breeze into a colorful sky show.','Find an open field where kites are allowed / Pair up for launch and line handling / Take turns flying and reel the lines in slowly','kites, string, gloves',0,8,2,10,60,O,M,[active,creative],day,'Kite','Keep well clear of roads, power lines, airfields and stormy weather.'],
])

group('Indoor activities','Puzzle','Offer seated roles, large-print clues and plenty of time to participate.','Keep exits clear and ask before using anyone else’s belongings.',[
 ['Homemade Escape Room','Design a trail of clues around one room.','Pick a final hidden message / Link three puzzles with envelopes / Switch teams and try to crack the trail without locking doors','paper, envelopes, a timer',0,5,3,8,90,I,M,[creative,adventure],pm],
 ['Thrift Store Challenge','Find an outfit for an imaginary premiere.','Set a small spending cap / Draw a theme and browse in pairs / Share your best finds without buying more than you need','theme cards, a tote bag',0,15,2,8,90,I,M,[creative,social],day,'Camera'],
 ['Living Room Fort','Make a reading nook from chairs and blankets.','Choose a clear corner / Drape light sheets over stable chairs / Bring in cushions and read a favorite short story','sheets, cushions, books',0,0,2,5,60,I,L,[creative,chill],pm,'Book'],
 ['Jigsaw Relay','Fit a puzzle together in rotating teams.','Sort edge pieces and colors / Rotate puzzlers every ten minutes / Add the final pieces as a group','a jigsaw puzzle, a timer',0,0,2,8,120,I,L,[social,chill],all],
 ['Vinyl Listening Club','Play one favorite album from start to finish.','Choose an album and a comfortable volume / Listen without scrolling / Compare favorite moments and pick the next host','an album, speakers, chairs',0,0,2,12,60,I,L,[social,chill],late,'Music'],
 ['Mini Bowling Alley','Roll a soft ball toward a homemade strike.','Clear a flat lane / Arrange empty bottles in a triangle / Take two rolls each and record the pins down','empty bottles, a soft ball, tape',0,0,2,10,30,I,M,[active,social],all,'Basketball'],
])

group('Sports','Basketball','Offer shorter rounds, seated variants or a rotating scorekeeper role.','Use a suitable play area and equipment. Agree on a pace, breaks and contact rules.',[
 ['Beach Volleyball','Start a friendly rally with your toes in the sand.','Check for a usable public net / Make even teams and agree on short sets / Rotate servers so everyone gets a turn','a volleyball, water, a net',0,6,4,12,90,O,H,[active,social],bright],
 ['Three-on-Three Basketball','Make a half-court into a mini league.','Pick an open court / Form two teams with rolling subs / Play short games to seven and swap captains','a basketball, water',0,0,6,12,60,O,H,[active,social],bright],
 ['Badminton Doubles','Learn the drop shot in a doubles bracket.','Confirm a court / Practice gentle serves / Switch partners after each short match','rackets, a shuttlecock, a net',0,8,4,8,60,E,M,[active,social],bright],
 ['Table Tennis Around the World','Rotate around one table after every return.','Find an accessible table / Split into two lines / Return a shot and move to the opposite line','paddles, balls, a table',0,6,4,10,30,I,M,[active,social],pm],
 ['Frisbee Golf','Build a short throwing course in the park.','Choose three unoccupied target areas / Mark a tee line with a bag / Count throws and change the course designer','a disc, bags, a scorecard',0,0,2,12,60,O,M,[active,adventure],day],
 ['Indoor Climbing Taster','Try a beginner session together at a climbing gym.','Check beginner session requirements / Reserve places with an instructor / Attend the induction and try the introductory routes','a booking, rental gear, water',15,40,2,8,120,I,H,[adventure,active],bright,'Walking','Follow staff guidance and use supervised beginner facilities.','Ask about adaptive instruction and step-free spectator spaces.'],
])

group('Gaming','Gaming','Offer shared controls, screen-reader support or a non-timed role. Avoid color-only clues.','Agree on screen breaks and keep accounts, contact details and passwords private.',[
 ['Board Game Tournament','Make a tiny league of your favorite tabletop games.','Choose two games with equal player limits / Teach a practice round / Award points for each finish and tally the league','board games, a scorepad',0,0,3,8,120,I,L,[social,chill],pm,'Puzzle'],
 ['Co-op Quest','Clear a cooperative level with rotating leadership.','Choose a game everyone can access / Agree on a shared objective / Change leaders after each checkpoint','a co-op game, controllers',0,0,2,4,60,I,M,[adventure,social],late],
 ['Retro Arcade Circuit','Take turns chasing old-school high scores.','Choose three games on a shared device / Give each person two attempts / Record personal bests on a paper leaderboard','a console, a scorecard',0,0,2,8,90,I,M,[social,active],pm],
 ['Speed Chess Café','Play five-minute games over a drink.','Set out boards and timers / Pair players by experience / Rotate opponents after each quick game','chess sets, a timer',0,8,2,10,60,I,M,[chill,social],bright,'Coffee'],
 ['One-Shot Roleplay','Tell a complete fantasy story in a single evening.','Pick a narrator and a shared theme / Give each character a goal / Resolve three scenes with dice and improvise an ending','dice, paper, pencils',0,4,3,7,180,I,L,[creative,adventure],late,'Book'],
 ['Build Battle','Race a timer to build the wildest virtual clubhouse.','Pick a shared building game / Draw a theme and build for twenty minutes / Give each other guided tours','devices, a sandbox game',0,0,2,8,45,I,L,[creative,social],pm],
])


group('Creative','Paint','Offer tactile materials, large tools and alternatives to drawing by hand.','Use age-appropriate supplies and protect shared surfaces.',[
 ['Art Swap','Take home a tiny work made by a friend.','Pick a shared postcard size / Draw for twenty minutes / Shuffle the pieces in envelopes and swap','card stock, pencils, envelopes',0,5,2,16,45,E,L,[creative,chill],all],
 ['Picnic Painting','Paint the view between bites of fruit.','Pick an accessible picnic table / Set out washable paints and snacks separately / Paint the same horizon and show the results','paper, watercolor sets, fruit',3,10,2,10,90,O,L,[creative,chill],day,'Picnic'],
 ['Clay Charm Studio','Shape miniature keepsakes for your keys.','Divide air-dry clay / Shape a charm and make a hole for the ring / Label each piece and leave it to dry','air-dry clay, key rings, a mat',4,12,2,10,60,I,L,[creative,social],bright],
 ['Tiny Zine Workshop','Fold one sheet into a pocket-sized magazine.','Choose a common theme / Fold paper into eight panels and fill the pages / Read the finished issues together','paper, pens, collage scraps',0,4,2,15,60,I,L,[creative,chill],pm,'Book'],
 ['Tote Printing Party','Stamp bright patterns onto reusable bags.','Cover the table / Test foam stamps with fabric ink / Print a tote and follow the ink drying instructions','canvas totes, stamps, fabric ink',6,18,2,8,90,I,M,[creative,social],day],
 ['Sidewalk Mural','Build one enormous drawing square by square.','Find a public chalk area with permission / Assign each person a tile / Connect lines at the edges and photograph the whole piece','washable chalk, a camera',0,4,3,20,45,O,M,[creative,active],day],
])

group('Movies & shows','Movies','Look for captions, audio descriptions, clear sight lines and adjustable volume.','Check audience preferences before choosing content. Keep cables and exits clear.',[
 ['Movie Marathon','Pair two short films and vote for the better ending.','Pick two short features within the time limit / Set a snack break between them / Discuss the endings over popcorn','films, popcorn, a screen',0,10,2,12,180,I,L,[chill,social],late],
 ['Backyard Cinema','Watch a favorite film beneath the stars.','Check the forecast and agree on a film / Set up a borrowed projector before dark / Test the sound and bring out blankets','projector, film, blankets',0,12,2,14,150,O,L,[chill,social],late],
 ['Karaoke Night','Turn the living room into a tiny stage.','Collect one song choice per person / Pair first-time singers for duets / Finish with a group performance','a speaker, a karaoke setup',0,8,3,16,90,I,M,[social,creative],late,'Music'],
 ['Silent Film Dubbing','Invent a new soundtrack to a silent short.','Find a short silent clip / Assign characters and sound effects / Rehearse once and dub it live','a screen, a silent film, props',0,0,3,10,45,I,M,[creative,social],pm],
 ['Neighborhood Matinee','Catch a weekday showing and compare reviews.','Check a real local program / Choose a screening and confirm prices / Compare three-word reviews afterward','tickets, fare money',8,24,2,8,180,I,L,[chill,social],['Afternoon']],
 ['Improv Café','Act out scenes from prompts in a mug.','Write settings and characters on slips / Draw one of each and perform in pairs / Swap actors when someone calls scene','paper, a mug',0,0,4,18,45,I,M,[creative,active],pm,'Music'],
])

group('Travel','Road trip','Check accessible transit, restroom access and step-free routes before choosing a stop.','Verify schedules, fares and return routes. Appoint a rested driver when traveling by car.',[
 ['Scenic Road Trip','Take the slow route to two scenic overlooks.','Choose a route and share driving costs / Set two legal stops and a return time / Let passengers choose a road-trip playlist','fuel money, a map, snacks',8,25,2,5,240,O,L,[adventure,chill],day],
 ['End-of-Line Tour','Explore the last stop on a transit route.','Pick a line with a frequent return service / Research one public point of interest / Ride to the end and explore together','transit fares, a map',3,12,2,8,180,E,M,[adventure,social],day,'Map'],
 ['Postcard Day Trip','Send postcards home from the next town over.','Choose a nearby town and check transit / Find a view to draw or a postcard rack / Write and mail one card each','postage, pens, tickets',8,30,2,8,300,O,M,[creative,adventure],day,'Camera'],
 ['Old Town Audio Tour','Narrate a walking tour for your crew.','Choose four landmarks / Read a reliable account of each place / Take turns giving one-minute introductions','a route map, notes',0,0,2,12,90,O,M,[adventure,active],day,'Map'],
 ['Train Window Sketches','Draw a changing landscape from the train.','Choose a short return journey / Pack pocket sketchbooks / Sketch a new frame between each pair of stations','train tickets, paper, pencils',5,24,2,6,150,I,L,[creative,chill],day,'Paint'],
 ['Travel Planning Brunch','Build a shared itinerary over breakfast.','Choose one possible destination / Compare dates, actual fares and accessibility / Draft a one-page itinerary without booking','maps, breakfast, a notebook',3,14,2,10,90,I,L,[adventure,social],['Morning'],'Map'],
])

group('Relaxation','Book','Offer quiet seating and large-print, tactile or audio options.','Check sensory preferences and let anyone opt out of an exercise.',[
 ['Silent Reading Club','Read your own book in good company.','Pick a quiet space / Read independently for twenty minutes / Share the most memorable sentence','a book, a bookmark',0,0,2,20,30,E,L,[chill],all],
 ['Hammock Hour','Leave the phones behind for an hour in the shade.','Find a shaded rest area / Lay out mats or use existing hammocks / Spend half the session in silence','blankets, water',0,0,2,6,60,O,L,[chill],day,'Picnic'],
 ['Slow Coffee Ritual','Learn a pour-over routine without rushing.','Choose a brewing method / Weigh or measure the same blend twice / Compare the two cups and jot down what changed','coffee, a brewer, mugs',1,6,2,5,30,I,L,[chill,creative],['Morning'],'Coffee'],
 ['Coloring Circle','Unwind with pens and intricate patterns.','Choose a favorite color palette / Draw repeating shapes and pass the page around / Finish one another’s patterns','markers, coloring pages',0,3,2,12,45,I,L,[chill,creative],all,'Paint'],
 ['Screen-Free Reset','Trade notifications for an unhurried conversation.','Put devices away by agreement / Pick a comfortable place to sit / Give everyone a turn to share a good moment','comfortable seats, tea',0,0,2,8,30,E,L,[chill,social],all,'Coffee'],
 ['Puzzle Magazine Break','Work on one crossword without searching online.','Choose a crossword / Take turns reading clues / Compare guesses before checking the answers','a crossword, pencils',0,3,2,6,45,E,L,[chill,social],all,'Puzzle'],
])

group('Free outings','Walking','Favor accessible public spaces with nearby seating. Share route details in advance.','Check public access, opening times and the return route before heading out.',[
 ['Gallery Crawl','Find a favorite piece in a free exhibition.','Confirm free entry / Let everyone pick a work in silence / Meet near the exit for a short discussion','gallery details, a notebook',0,0,2,10,90,I,L,[chill,creative],day,'Paint'],
 ['Library Treasure Hunt','Find the strangest title on the shelves.','Agree on five book prompts / Search in pairs while respecting library rules / Compare finds and return them correctly','a prompt list, pens',0,0,2,8,45,I,L,[adventure,chill],day,'Book'],
 ['Public Art Safari','Trace a route between three outdoor sculptures.','Choose three pieces on a map / Compare their shapes up close / Invent a connecting story on the way back','a map, notes',0,0,2,12,60,O,M,[creative,active],bright,'Paint'],
 ['Volunteer Morning','Join an organized neighborhood service project.','Find a local group accepting volunteers / Confirm tasks and access needs / Complete a shift together and thank the host','a confirmed slot, water',0,0,2,16,180,E,M,[social,active],['Morning']],
 ['Skyline Spotting','Identify the silhouettes on your horizon.','Pick a legal public viewpoint / Sketch the skyline from memory / Compare with the view and name three landmarks','paper, pencils',0,0,2,10,30,O,L,[adventure,chill],bright,'Camera'],
 ['City Sound Map','Map the sounds of a city block.','Choose four safe public stops / Listen at each stop for one minute / Mark sounds with symbols on a shared map','a map, pens',0,0,2,8,30,O,L,[creative,chill],day,'Music',undefined,'Pair sound observations with visible movement or vibrations.'],
])

group('Group challenges','Puzzle','Offer seated versions and let teammates choose creative, speaking or timing roles.','Keep challenges voluntary, agree on boundaries and avoid risky dares.',[
 ['Paper Tower Challenge','Build the tallest freestanding tower from one sheet.','Give each team identical supplies / Set a ten-minute construction timer / Measure towers that stand on their own','paper, tape, a ruler',0,2,4,20,30,I,M,[creative,social],all],
 ['Home Quiz League','Write a quiz where everyone gets to host.','Pair up and write five questions per team / Rotate hosts after every round / Score answers on a shared board','question cards, pens',0,0,4,24,60,I,L,[social,chill],pm],
 ['Blind Drawing Relay','Describe a picture to a teammate who cannot see it.','Choose a simple reference / Give verbal directions without naming the subject / Compare drawings and trade roles','reference images, paper, pens',0,0,4,16,30,I,L,[creative,social],all,'Paint'],
 ['Balloon Keep-Up','Find out how long your crew can keep a balloon aloft.','Clear the play area / Inflate a suitable balloon / Count taps without the same person going twice','a latex-free balloon, a timer',0,3,3,10,30,I,M,[active,social],bright,'Basketball'],
 ['Puzzle Box Exchange','Build an original riddle for another team.','Choose a short secret phrase / Encode it as pictures or clues / Swap puzzles and give a hint after ten minutes','envelopes, pens, paper',0,0,4,20,45,I,L,[adventure,creative],pm],
 ['Photo Finish Relay','Recreate a series of dramatic team poses.','Choose three poses everyone can adapt / Set a timer for each recreation / Take group photos with consent and compare','a camera, pose cards',0,0,4,18,30,E,M,[active,creative],bright,'Camera'],
])

group('Study','Book','Share accessible notes and provide quiet focus blocks with scheduled breaks.','Respect academic integrity and keep personal records out of shared notes.',[
 ['Focus Sprint','Finish one small task in a shared quiet block.','Write one achievable goal / Work for twenty-five minutes / Compare progress and decide the next step','study materials, a timer',0,0,2,20,30,I,L,[chill],all],
 ['Flashcard Face-Off','Quiz one another on this week’s toughest topic.','Write ten flashcards each / Shuffle cards and split into pairs / Review missed questions together','index cards, pens',0,0,2,10,45,I,M,[social,active],bright],
 ['Teach It in Five','Explain a tricky concept in five minutes.','Choose a topic per friend / Prepare one example and one question / Take turns teaching and checking understanding','notes, a timer',0,0,2,6,60,I,L,[social,creative],bright],
 ['Language Exchange','Trade short conversations in two languages.','Pick a shared conversation prompt / Spend fifteen minutes in each language / Swap a useful phrase to remember','conversation prompts, a notebook',0,0,2,8,45,E,L,[social,adventure],all],
 ['Mind Map Lab','Turn a chapter into a visual map.','Choose a central concept / Add one branch per person / Connect related ideas with labeled arrows','large paper, markers',0,3,2,8,60,I,L,[creative,chill],day,'Paint'],
 ['Mock Interview Café','Practice answering a tough interview question.','Agree on a role and a few prompts / Rotate interviewer and candidate / Give specific feedback with permission','question cards, a timer',0,0,2,6,45,I,M,[social],bright,'Coffee'],
])


group('Fitness','Walking','Offer low-impact, seated and shorter alternatives. Let everyone set their own pace.','Choose familiar movements, respect individual limits and leave room for water breaks.',[
 ['Outdoor Yoga','Stretch under an open sky.','Find a quiet level spot / Choose a familiar gentle sequence / Finish with a few minutes of rest','mats, water',0,0,2,12,45,O,L,[chill,active],day],
 ['Group Fitness Challenge','Team up for a circuit where every round counts.','Choose three familiar movements / Rotate through timed stations with breaks / Add the group’s rounds together','water, a timer',0,0,3,18,45,E,H,[active,social],bright],
 ['Dance Break','Learn a short routine from one another.','Clear a floor space / Teach one move per person / Combine the moves into a short routine','music, a speaker',0,0,2,12,30,I,M,[active,creative],pm,'Music'],
 ['Park Run Club','Set a shared finish point for a relaxed run.','Pick a short loop / Agree on walk and run groups / Regroup for water at the finish','running shoes, water',0,0,2,24,60,O,H,[active,social],day],
 ['Jump Rope Jam','Try a few new skipping patterns.','Choose an open level area / Trade short skipping patterns / Take turns counting a comfortable round','jump ropes, water',0,0,2,10,30,E,H,[active],bright],
 ['Indoor Swim Meetup','Book a relaxed lane session with friends.','Check supervised pool times / Pick lanes by confidence / Agree on a meeting point after the session','swimwear, towels, entry fees',3,14,2,8,60,I,M,[active,chill],bright,undefined,'Use a supervised pool and follow lifeguard instructions.','Verify accessible changing rooms and pool lifts in advance.'],
])

group('Nature','Kite','Choose maintained paths, sheltered viewing points and accessible seating.','Respect local guidance and wildlife. Leave plants and natural objects where they are.',[
 ['Nature Scavenger Hunt','Spot six tiny details in a nearby park.','List common shapes, sounds and textures / Search from the path in pairs / Tick off discoveries without collecting them','a checklist, pencils',0,0,2,16,60,O,M,[active,adventure],day,'Map'],
 ['Birdwatching Breakfast','Start early and learn three local bird calls.','Choose a public viewing spot / Compare calls to a field guide / Eat breakfast away from nesting areas','a bird guide, breakfast',0,6,2,8,90,O,L,[chill,adventure],['Morning']],
 ['Stargazing Night','Find a constellation from a quiet public spot.','Check sunset and cloud cover / Pick a safe open site with evening access / Trace a constellation on a sky chart','a star chart, warm layers, a light',0,0,2,10,60,O,L,[adventure,chill],['Night'],'Star','Confirm night access and a safe route home. Stay with the group.'],
 ['Seedling Exchange','Start a miniature indoor garden.','Choose locally suitable seeds / Label pots and plant according to the packets / Swap care instructions and set a check-in date','potting mix, pots, seeds',2,9,2,12,60,I,L,[chill,creative],day],
 ['Cloud Sketchbook','Collect a page of imaginary sky creatures.','Find a shaded seat with a sky view / Draw changing cloud shapes / Trade drawings and add names to the creatures','paper, colored pencils',0,0,2,12,30,O,L,[chill,creative],day,'Paint'],
 ['Tide Pool Walk','Watch small marine life from an accessible lookout.','Check official tide and access information / Visit a designated viewpoint / Record sightings in a shared notebook','a field guide, a notebook',0,4,2,8,90,O,M,[adventure,active],day,'Map','Use designated paths and watch from a safe distance. Follow tide warnings.'],
])

group('Photography','Camera','Use accessible viewpoints and offer roles in styling, framing or captioning.','Ask before photographing people or publishing photos. Stay clear of roads and private areas.',[
 ['Photography Walk','Find the best light on a familiar street.','Choose a short accessible route / Take turns picking a subject / Compare three favorite frames at the end','a charged camera, water',0,0,2,12,60,O,M,[creative,active],bright],
 ['Neighborhood Photo Bingo','Fill a grid with playful neighborhood details.','Draw a three-by-three list of objects / Walk in pairs and photograph each find / Share the first completed row','a phone camera, bingo cards',0,0,2,16,60,O,M,[adventure,creative],day],
 ['Portrait Studio','Give friends a new portrait in natural light.','Pick a plain backdrop near a window / Let each person direct their own pose / Send the chosen frame privately','a camera, a sheet',0,0,2,6,60,I,L,[creative,social],day],
 ['Tiny Worlds','Stage a miniature scene with everyday objects.','Gather two small objects per person / Build a tabletop landscape / Photograph it from a low angle','a camera, small objects, colored paper',0,5,2,8,45,I,L,[creative,chill],bright],
 ['One-Take Film','Capture a complete story in sixty seconds.','Agree on a beginning, middle and end / Rehearse a route for the camera / Shoot one continuous take and watch it back','a camera, props',0,0,3,10,60,E,M,[creative,social],pm,'Movies'],
 ['Photo Time Capsule','Recreate an old photo in the present day.','Find a photo everyone agrees to revisit / Match the framing and expressions / Put the pictures side by side in a private album','a camera, an old photo',0,0,2,8,30,E,L,[creative,chill],bright],
])

group('Cooking','Food','Offer seated prep, accessible worktops and alternatives for dietary requirements.','Check ingredient labels and allergies together. Keep hot items and sharp tools in designated areas.',[
 ['Home Pizza Competition','Make tiny pizzas and vote for the boldest topping.','Prepare small bases / Choose one familiar topping and one surprise / Bake following the base instructions and vote','pizza bases, sauce, toppings',5,12,2,10,120,I,M,[creative,social],pm],
 ['Homemade Mocktails','Shake up a signature drink with a fruit garnish.','Choose two juices and a sparkling mixer / Experiment with small alcohol-free blends / Name each drink and share the recipes','fruit juice, sparkling water, ice',3,8,2,10,45,I,L,[creative,social],pm,'Coffee'],
 ['Mystery Ingredient Cooking','Give a familiar dish an unexpected twist.','Agree on a dish everyone can eat / Choose a surprise ingredient from a safe shortlist / Cook in pairs and compare ideas','recipe ingredients, cookware, a timer',4,14,4,10,90,I,M,[adventure,creative],pm],
 ['Dumpling Workshop','Practice a new fold around a shared table.','Select a filling and a tested recipe / Set up wrapping stations / Cook according to the recipe and compare folds','wrappers, filling, dipping sauce',5,12,2,8,120,I,M,[creative,social],bright],
 ['Cookie Decorating','Turn a tray of plain cookies into a tiny gallery.','Choose a theme / Set out icing and toppings / Swap a boxed cookie with a friend','plain cookies, icing, sprinkles',2,8,2,12,60,I,L,[creative,chill],pm,'Snack'],
 ['Soup Club','Cook one big pot and trade family recipes.','Agree on a soup and divide ingredients / Follow the recipe together / Share bowls and write down any changes','soup ingredients, a pot, bowls',3,10,2,8,90,I,L,[social,chill],pm],
])

group('Seasonal','Star','Look for accessible venues and indoor rest areas away from crowds.','Check local conditions and opening hours. Agree on a backup meeting point.',[
 ['Autumn Leaf Palette','Match the colors of fallen leaves to a paint chart.','Sketch a color chart / Find matching leaves along a public path / Photograph the closest pair for each color','a color chart, a camera',0,0,2,10,45,O,L,[creative,chill],day,'Paint'],
 ['Spring Blossom Tour','Find the first blossoms on a local trail.','Check public garden notices / Choose a short route in bloom / Draw three blossoms without picking them','a sketchbook, pencils',0,6,2,12,60,O,L,[chill,adventure],day,'Walking'],
 ['Winter Cocoa Bar','Trade cozy toppings over mugs of cocoa.','Check dietary needs / Arrange a topping station / Mix a signature mug and write down the recipe','cocoa, milk alternatives, toppings',2,8,2,16,45,I,L,[chill,social],late,'Coffee','Label allergens and use care with hot drinks.'],
 ['Summer Fruit Ice Pops','Blend bright fruit into homemade ice pops.','Choose fruit everyone can enjoy / Blend and pour into labeled molds / Leave to freeze for a later tasting','fruit, ice pop molds, juice',2,6,2,8,30,I,L,[creative,chill],day,'Snack','Check food allergies and handle the blender according to its instructions.'],
 ['Lantern Walk','Trace a short evening route with colorful lights.','Choose a lit public route / Decorate battery lanterns / Walk together and compare shadow patterns','battery lights, paper lanterns',1,5,2,16,60,O,M,[adventure,social],late,'Kite','Use battery lights only and stay on well-lit public paths.'],
 ['Holiday Card Exchange','Post a handmade greeting to a friend.','Choose a seasonal motif / Make a folded paper card / Exchange cards or mail them with consent','card stock, pens, stamps',1,6,2,20,45,I,L,[creative,social],all,'Paint'],
])

group('Spontaneous','Star','Choose somewhere close to everyone with seating and a step-free meeting point.','Agree on boundaries and make sure everyone can get home comfortably.',[
 ['Coin Toss Walk','Let a coin choose your next three turns.','Choose a familiar pedestrian zone / Flip a coin for left or right at each safe fork / Turn back halfway through the time limit','a coin, a map',0,0,2,6,30,O,M,[adventure,active],day,'Walking'],
 ['Ice Cream Dash','Meet for a scoop and swap flavor reviews.','Check a nearby shop is open / Choose a flavor you rarely order / Compare reviews outside','dessert money, napkins',2,8,2,10,30,E,L,[social,chill],pm,'Snack','Check for allergens and cross-contact with the vendor.'],
 ['Twenty Questions','Guess a secret object before the timer runs out.','Choose a caller and a secret object / Ask up to twenty yes-or-no questions / Pass the next turn to the best guesser','a timer, a tally sheet',0,0,2,12,15,E,L,[social],all,'Puzzle'],
 ['Pocket Dance Party','Take one song each and make a mini dance floor.','Choose a room where sound is welcome / Add one song per person / Trade a favorite dance move','a speaker, a playlist',0,0,2,8,30,I,H,[active,social],pm,'Music'],
 ['Two-Minute Portraits','Sketch a friend before the timer rings.','Pair up with paper and pens / Take turns posing for two minutes / Exchange portraits and sign the back','pens, paper, a timer',0,0,2,14,15,E,L,[creative,social],all,'Paint'],
 ['Benchside Stories','Tell a different ending to the same story.','Sit somewhere comfortable / Start a story and stop at a turning point / Let everyone imagine their own ending','a story prompt, a timer',0,0,2,10,30,E,L,[creative,chill],all,'Book'],
])

group('Gatherings','Picnic','Choose a welcoming space with enough seating and a quiet area.','Check guest preferences, capacity and dietary needs before finalizing the invitation.',[
 ['Potluck Dinner','Build a feast from everyone’s signature dishes.','List dietary needs and label ingredients / Assign mains, sides and drinks / Share the stories behind the recipes','prepared dishes, labels, serving spoons',4,15,3,20,120,I,L,[social,chill],late,'Food'],
 ['PowerPoint Party','Make a five-slide case for a ridiculous opinion.','Agree on a playful theme / Prepare five slides each / Give three-minute talks and take audience questions','a screen, presentations',0,0,3,16,90,I,M,[creative,social],late,'Movies'],
 ['Closet Swap','Give favorite pieces a second life.','Bring clean items in good condition / Sort by type on a shared table / Take turns picking and reclaim unchosen pieces','clothing, hangers, tote bags',0,0,3,18,60,I,L,[social,chill],bright,'Star'],
 ['Game Show Night','Host an evening of quick team challenges.','Nominate a host / Prepare three short rounds of trivia and drawing / Mix teams before the final act','prompt cards, a timer, paper',0,6,5,24,90,I,M,[social,active],late,'Puzzle'],
 ['Recipe Book Club','Collect six favorite recipes in a shared booklet.','Bring a family recipe / Decorate a page with notes and substitutions / Copy the finished collection for the group','recipes, folders, pens',0,4,3,12,90,I,L,[creative,social],all,'Book'],
 ['Long Table Lunch','Turn a park table into a festive lunch spot.','Check group access and public table rules / Assign seating, food and cleanup / Eat together and leave the spot clean','lunch, reusable plates, a tablecloth',3,12,4,24,120,O,L,[chill,social],['Afternoon']],
])

group('Small groups','Coffee','Check access needs together in advance and choose a comfortable pace.','Agree on the plan together and respect personal boundaries and photo preferences.',[
 ['Bookshop Blind Pick','Choose a book for a friend from a single clue.','Share a one-word reading mood / Browse separately for fifteen minutes / Exchange recommendations without a purchase requirement','a clue card, a pen',0,0,2,4,45,I,L,[chill,adventure],day,'Book'],
 ['Two-Person Treasure Trail','Leave a trail of clues for one favorite person.','Choose a familiar space / Place three riddles in safe spots / Follow the trail and swap roles','riddle cards, envelopes',0,3,2,2,45,I,M,[creative,adventure],all,'Map'],
 ['Cookie & Sketch Date','Design a portrait around a favorite pastry.','Pick a pastry each after checking ingredients / Sketch the pastry as a character / Exchange drawings and invent a name','a pastry, sketchbooks, pencils',2,8,2,4,60,I,L,[creative,chill],bright,'Snack'],
 ['Lunch Break Catch-Up','Get outside for a short reset with a friend.','Choose a bench close to both of you / Bring your usual lunch / Share a highlight and a hope for the week','packed lunches, water',0,0,2,4,30,O,L,[chill,social],['Afternoon'],'Picnic'],
 ['Postcards to the Future','Write a note to open in a year.','Choose a date to reopen the notes / Write down one wish and one memory / Seal each envelope and keep your own','paper, pens, envelopes',0,2,2,4,30,E,L,[creative,chill],all,'Book'],
 ['Memory Lane Map','Draw the places that shaped your friendship.','Pick a time period / Sketch places with playful symbols instead of precise addresses / Compare the routes and plan a revisit','a sheet of paper, markers',0,0,2,4,45,E,L,[creative,social],all,'Map'],
])

export const activities = rows
export const categories = [...new Set(rows.map(a=>a.category))]


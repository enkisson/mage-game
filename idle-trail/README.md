# Idle adventure trail: concept art

A separate game idea from Gloamtide: a mobile idle tycoon where adventurers cross a forest to a treasure chest.
Finished images are in `concepts/`.

- `src/gorge.js`, `src/goblin.js`, `src/tree.js`: the three forest obstacles. Each takes a tier from 1 to 30.
- `src/env.js`: how each obstacle changes the land around it (canyon, blight, enchanted forest), and the obstacle scale.
- `src/main.js`: the scenes (`m=sheet` for obstacles side by side, `m=world` for the whole forest).
- `npm install && mkdir -p out && ./go.sh 'name.png::m=world&t=10,10,10&w=600&h=1300&n=6'` renders to `out/`. Needs Playwright with Chromium.
- `sheet.cjs` adds the labels and the mock game screen to the `f_*.png` renders.
- `src/look.js`: the shared look (sky and clouds, brick, water, metal, leaves, haze). `src/post.js`: the film picture chain (contact shading, light shafts, bloom, colour grade).
- `REVIEW.md`: the visual review, with judges' scores and what is left to fix.

## Hero routes

- Only one adventurer is inside an obstacle at a time. The next one waits at the entrance.
- There is no speed upgrade and no capacity upgrade. Each obstacle has two upgrades: Grandeur (tier and looks, gold per crossing) and Thrills (adds moments to the route, gold per moment).
- Moments chain: the first pays x1, the second x2, and so on. The films show the counter, the chain and progress dots.
- Tier 30 routes, filmed with sound in `concepts/route-*.mp4`. Each one is built like an action scene: a chase, a boss with a name card, and a final hero shot.
  - Gorge (knight, boss: Old Fathom the serpent): scale the gate, outrun the collapsing bridge, slide under the serpent, leap of faith, caught by the giant, thrown over the towers, swallowed whole, coughed back up, ride the serpent, loop the loop, zip line through the falls, the final strike.
  - Stronghold (barbarian, boss: Grumgar the goblin king): storm of arrows, under the war beast, catapult launch, chased by explosions, troll toss, dodge the green fire, the king wakes up, steal the king's flag, the tower comes down, run up the king's arm, steal the crown, outrun the blast, don't look back.
  - Tree (wizard, boss: Umbra the shadow dragon): up the living root, mushroom bounce, the tree wakes up, blown sky high, floating islands, tiptoe past the dragon, it opens an eye, dragon ride, wizard against dragon, leap off the dragon, call the lightning, ride the golden leaf.
- `src/clips.js` holds the choreography (route, moving props, effects, camera). `src/film.js` holds the animated hero and the renderer.
- Film one: `npx esbuild src/main.js --bundle --minify --outfile=out/b.js && node filmr.cjs gorge gorge.mp4 720 1280 30 0 1 "&dirs=30&ty=-.1"`. The last two numbers before the options are the start and end as fractions. Needs ffmpeg. It prints how much of the time the hero is hidden from the camera.
- Sound: each film render also writes `out/<kind>.json` with timed cues. `python3 sound.py gorge out/gorge.wav` turns them into music and effects (needs numpy), then add the file with ffmpeg.
- In `src/clips.js` a camera key with `cut:1` is a hard cut, `raw:1` turns off the automatic camera that avoids blocked views, `mood` changes the light and sky, and `cards` are the boss names.
- `onef.cjs` saves single frames for a quick look: `node onef.cjs gorge "4.9 12.2" 330 586`. `full.sh` renders all three films in parallel halves, joins them and adds the sound.
- `node audit.cjs gorge` reports triangles, draw calls, shader counts, console messages and whether frames repeat exactly. Run it after any visual change.

## Finished 3D files

`models/` has the three tier 30 buildings as GLB files for use in other projects, with their own README. `export.mjs` makes them.

## Playable game: Gorge and Goblin Stronghold

`play/` is the playable game, made for an iPhone held upright. Adventurers land, cross the gorge, storm the stronghold (opens at gorge tier 10), touch the chest and leave by eagle. It reuses the obstacle, hero and film code in `src/`.

- `node play/build.mjs` makes one self-contained page, `out/gorge.html`, with the Home Screen icon from `play/icon.png`. Add `#test` to the address for the test hooks (the game then only moves when told to), or `#test-live` for hooks on the running game.
- `economy.js`: all gold rules, one entry per obstacle in `SITE`. Grandeur is many small upgrades per tier: 10 to leave tier 1, slowly rising to 500 to leave tier 29 (`STEPS`). `sim.mjs` prints the timeline (gorge tier 30 in about 37 minutes of play, everything in about 78) and lists any purchase that would lower income.
- `land.js` builds the world as two strips that meet at z = 0, one per obstacle, so an upgrade rebuilds only its own strip. `pack.js` bakes its light and records when each piece drops into place for the build animation. Both run in a worker, one tier ahead.
- `routes.js` (gorge) and `hold.js` (stronghold): the route made from the thrills you own, with three versions of each (`v` 0 to 2). From tier 25 they play the film's route, and the boss needs the ninth thrill.
- `ways.js`: how each hero gets across a gap between two thrills: the knight charges up and power-leaps, the wizard sprouts wings, the barbarian whirls axes like a propeller, the elf glides under a leaf, the dwarf fires a rocket keg, the rider gallops on light. A route marks these steps `a:'way'`; every hero takes the same time, so income doesn't depend on who comes.
- `../src/extras.js`: what grows up around the obstacles. Every tier adds at least one piece you can see from the overview, and the tier before a new look shows it being built. A piece with a radius `r` keeps trees away and is skipped where the film route flies.
- Sizes: `BIG` in `src/env.js` is how much bigger the obstacles are than people were drawn for; `Y.u` is the size of people, `H`, `CZ` and `PACE` in `show.js` fit the ride camera and speed to it.
- `phase.cjs world tier ...` plays every obstacle and counts passing through solid things, running on air and jumps over nothing (`PAGE=` the built page). `delta.cjs world place from to` measures how much of the picture each tier changes. `through.cjs` is older, only knew the first two obstacles and no longer runs; `sight.cjs` checks that the hero stays in view.
- `actors.js`: six kinds of adventurer, each with its own trail, landing and tumbling style, plus the golden ones. `weather.js`: a day of just under five minutes with sunset, night and storms. `goals.js`: the small targets. `sound.js`: effects and the music that builds with the chain.
- `decor.js`: trail decorations that appear while the Grandeur bar fills, in wood, then stone, then gold.
- `show.js` runs a crossing, its effects and the ride camera. `flow()` turns the camera wishes of a route into one unbroken move that keeps walls and trees out of the way; `glide` in `main.js` joins it to the trail. The picture may only change size right before a frame is drawn (`size()`), because resizing wipes it to black.
- Adding a third obstacle: a `SITE` entry, a routes file like `hold.js`, a strip in `land.js`, and an entry in `sites` in `main.js`.
- Checks: `sh play/checks.sh` (every tier, thrill set and version of both obstacles, saves, goals, balance; a few seconds), `robot.cjs climb|play|save|small|black|bugs` and `robot.cjs ride 14:6:9:4 ...` (gorge tier:thrills:stronghold tier:thrills, real taps on the real page), `shots.cjs` (stills), `strip.cjs` (contact sheet of a ride), `sight.cjs` (is the hero hidden, does a route go through stone).
- Speed on a real iPhone has to be read from the phone: Settings, Show frames per second.

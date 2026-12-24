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

## Playable gorge

`play/` is the first playable piece: the Gorge on its own, made for an iPhone held upright. It reuses the obstacle, hero and film code in `src/`.

- `node play/build.mjs` makes one self-contained page, `out/gorge.html`. Add `#test` to the address for the test hooks (the game then only moves when told to).
- `economy.js`: all gold rules. Grandeur is many small upgrades per tier: 10 to leave tier 1, slowly rising to 500 to leave tier 29 (`STEPS`), priced by `FIRST`. `sim.mjs` prints the timeline (tier 10 in under 3 minutes, 20 in 12, 30 in 42), and `sim.mjs fit` works out new prices.
- `land.js` builds the world for a tier, `pack.js` bakes its light and packs it. Both run in a worker, and the next tier is built ahead of time, so an upgrade swaps in at once.
- `routes.js`: the route made from the thrills you own (tiers 1 to 24). From tier 25 it plays the film's route, and the boss needs the ninth thrill.
- `decor.js`: trail decorations that appear while the Grandeur bar fills, in wood, then stone, then gold.
- `show.js` runs a crossing, its effects and the ride camera. `flow()` turns the camera wishes of a route into one unbroken move that keeps walls and trees out of the way; `glide` in `main.js` flies back to the next adventurer. The picture may only change size right before a frame is drawn (`size()`), because resizing wipes it to black.
- Checks: `check.mjs` (every tier with every set of thrills), `robot.cjs climb|play|save|small|black|bugs` and `robot.cjs ride 12:5 ...` (real taps on the real page), `shots.cjs` (stills), `strip.cjs` (contact sheet of a ride), `sight.cjs` (is the hero hidden, does a route go through stone). The `.mjs` checks need bundling with esbuild first.
- Speed on a real iPhone has to be read from the phone: Settings, Show frames per second.

# Idle adventure trail: concept art

A separate game idea from Gloamtide: a mobile idle tycoon where adventurers cross a forest to a treasure chest.
Finished images are in `concepts/`.

- `src/gorge.js`, `src/goblin.js`, `src/tree.js`: the three forest obstacles. Each takes a tier from 1 to 30.
- `src/env.js`: how each obstacle changes the land around it (canyon, blight, enchanted forest), and the obstacle scale.
- `src/main.js`: the scenes (`m=sheet` for obstacles side by side, `m=world` for the whole forest).
- `npm install && mkdir -p out && ./go.sh 'name.png::m=world&t=10,10,10&w=600&h=1300&n=6'` renders to `out/`. Needs Playwright with Chromium.
- `sheet.cjs` adds the labels and the mock game screen to the `f_*.png` renders.

## Hero routes

- Only one adventurer is inside an obstacle at a time. The next one waits at the entrance.
- There is no speed upgrade and no capacity upgrade. Each obstacle has two upgrades: Grandeur (tier and looks, gold per crossing) and Thrills (adds moments to the route, gold per moment).
- Moments chain: the first pays x1, the second x2, and so on. The films show the counter, the chain and progress dots.
- Tier 30 routes, filmed with sound in `concepts/route-*.mp4`:
  - Gorge: scale the gate, slide under the serpent, leap of faith, caught by the giant, thrown over the towers, ride the serpent, loop the loop, zip line through the falls.
  - Stronghold: under the war beast, catapult launch, bowl over the guards, troll toss, dodge the green fire, the king wakes up, steal the king's flag, the tower comes down, steal the crown, stolen glider.
  - Tree: up the living root, mushroom bounce, the tree wakes up, blown sky high, floating islands, tiptoe past the dragon, it opens an eye, dragon ride, leap off the dragon, ride the golden leaf.
- `src/clips.js` holds the choreography (route, moving props, effects, camera). `src/film.js` holds the animated hero and the renderer.
- Film one: `npx esbuild src/main.js --bundle --minify --outfile=out/b.js && node filmr.cjs gorge gorge.mp4 720 1280 30 0 1 "&dirs=30&ty=-.1"`. The last two numbers before the options are the start and end as fractions. Needs ffmpeg. It prints how much of the time the hero is hidden from the camera.
- Sound: each film render also writes `out/<kind>.json` with timed cues. `python3 sound.py gorge out/gorge.wav` turns them into music and effects (needs numpy), then add the file with ffmpeg.

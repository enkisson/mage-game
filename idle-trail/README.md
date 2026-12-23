# Idle adventure trail: concept art

A separate game idea from Gloamtide: a mobile idle tycoon where adventurers cross a forest to a treasure chest.
Finished images are in `concepts/`.

- `src/gorge.js`, `src/goblin.js`, `src/tree.js`: the three forest obstacles. Each takes a tier from 1 to 25.
- `src/env.js`: how each obstacle changes the land around it (canyon, blight, enchanted forest), and the obstacle scale.
- `src/main.js`: the scenes (`m=sheet` for obstacles side by side, `m=world` for the whole forest).
- `npm install && mkdir -p out && ./go.sh 'name.png::m=world&t=10,10,10&w=600&h=1300&n=6'` renders to `out/`. Needs Playwright with Chromium.
- `sheet.cjs` adds the labels and the mock game screen to the `f_*.png` renders.

# Idle Adventure Tycoon

A calm idle game for a phone held upright. One hero, one obstacle, one upgrade button. Each story world is a chain of obstacles: the finger scrolls around a large landscape, a quick swipe goes on to the next place.

The first world is ancient Greece, and its first obstacle is a giant statue that grows from one foot on a headland to a god holding lightning (30 tiers).

- `npm run build` puts the whole game into one page, `out/game.html`
- `npm run check` runs every check side by side (needs Playwright with Chromium). `tests/moves.cjs` looks for clipping, floating and sliding feet, `tests/smooth.cjs` for jerks and for coins, light and bubble that fail to come or go

| File | What it does |
| --- | --- |
| `src/tiers.js` | The upgrade path: places in the scene that grow level by level |
| `src/economy.js` | Coins, prices, time away, saving format |
| `src/view.js` | The fixed high view, the stops of the world and the glide between them |
| `src/land.js`, `src/things.js`, `src/look.js` | Land, buildings and objects, materials, light and water |
| `src/moves.js`, `src/route.js`, `src/hero.js` | How the hero moves, where the route goes, the hero's body and cape |
| `src/shows.js`, `src/effects.js` | What happens at the big upgrades; sparks, dust, coins, rings |
| `src/endings.js` | The secret ways down from the lookout: eagle, crane, great landing |
| `src/world.js`, `src/main.js` | Puts the scene together; touch, buttons, saving |
| `tools/` | Bakes the statue models |

Rules worth keeping: the view never turns and never moves by itself, every purchase visibly changes the picture, the hero never passes through stone or floats, and nothing is loaded or compiled in the middle of play.

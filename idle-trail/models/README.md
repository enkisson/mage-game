# The three tier 30 buildings

![preview](preview.jpg)

| File | What it is |
|---|---|
| `gorge-crossing-tier30.glb` | Castle bridge held by two stone giants, with its canyon and waterfalls |
| `goblin-stronghold-tier30.glb` | Goblin mountain fortress, with the giant goblin king |
| `elder-tree-tier30.glb` | Giant golden tree with treehouses, crystals and a dragon |

Standard GLB files (glTF 2.0): they open in three.js (`GLTFLoader`), Blender, Godot, Unity (with a glTF package) and Unreal. No other files are needed.

- Y is up, the front faces +Z, and the entrance trail sits at height 0. A hero is about 3 units tall. Shrink or grow the whole thing with one scale.
- 40,000 to 60,000 triangles each, 8 to 14 draw calls.
- Each file is split into named pieces: `solid`, `stone`, `leaf`, `metal`, `water`, `glow` (lights and fire), `beam` (the light pillar), `cloud`, `soft`, and `ground`. Remove `ground` to put a building on your own land, or `beam` to drop the pillar. The goblin king is every piece that starts with `king-`.
- Colours are stored on the corners (`COLOR_0`), with one small brick picture for stone. Use flat, simple materials.
- Nothing is animated. Moving water, swaying leaves, glow, haze and lighting come from the game code: `../src/look.js`.

## The original code

The models are built by code, which is better when a game needs other tiers (1 to 30), separate moving parts or the exact look of the films:

- `../src/gorge.js` `gorge(B, tier)`, `../src/goblin.js` `gob(B, tier)`, `../src/tree.js` `elder(B, tier)`; `B` is a `Builder` from `../src/kit.js`.
- `../export.mjs` makes these files. For another tier: `npx esbuild export.mjs --bundle --platform=node --format=esm --outfile=out/export.mjs && node out/export.mjs models 15` (run in `idle-trail`, after `npm install`).

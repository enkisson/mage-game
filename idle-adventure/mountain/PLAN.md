# The mountain: the first obstacle, new and large

Built from eight pictures by the owner. They are private: never store them, or anything made from them, in this repository.

## Decided
- Look: as realistic as possible, close copies of the pictures. View: phone upright, from a height, one finger drags around, two fingers zoom. The next obstacle needs a hard flick or an arrow at the bottom right. The view never moves by itself.
- The mountain grows at tiers 8, 16, 24 and 30. Pictures: 1 = tier 1, 2 = later in the first stage, 3 = second stage, 4 = third stage, 5 to 8 = tiers 24 to 28. How one stage turns into the next comes later.
- Zeus sits on his throne, complete from the start, and gets larger and finer.
- Small upgrades build the next piece: a wall gets higher, a bridge gets its planks. A full bar finishes it.
- Light as in the pictures, warm and misty. The storm comes only at tier 30.
- Tier 30: Zeus rises and hurls lightning at the hero on the way up. The hero jumps off at the temple, swings around on the great crane (picture 7), catches a bolt out of the air, throws it back, Zeus falls back onto his throne, and the hero dives into the water. The small crane (picture 8) comes at about tier 27.
- Hero starts plain (leather, bare head, spear) and earns gear. People as small as in the pictures, a marker above the hero.
- Runs may take 2 to 3 minutes at the top, then two adventurers at a time, far apart. Stairs first; stunts as the bridges, rings and cranes arrive. Way down: hay at first, the dive into the falls once there is water, swing and dive at 30.
- Soldiers: most are sneaked past, a few short fights, crossbows and archers shoot, one captain at the upper fort.
- Model first, moves later: the hero may float for now. At most one or two helpers.
- The dive plank stands at the foot of Zeus' stairs, not on the far cliff. This mountain gets refined until the owner is happy; only then the other pictures.
- The current game stays online until the owner says otherwise. The mountain has its own page.

## How it works
The world is solid; the picture is projected onto it from the place it was taken. What the picture does not show (backs, tops, hidden places) gets stone, wood, grass or marble of its own, with one sun, real shadows and less light in corners. Only upright walls and Zeus carry the picture (`Kit.painted`); tops, battlements, stairs, wood, cloth and temples are their own material.

- `space.js`: the picture's camera and helpers. A place in the picture is x, y (2000 x 1125 points) and its nearness (height of a 1.8 m person there, in points).
- `kit.js`: building pieces (tower, wall, stairs, bridge, scaffold, temple, tent ...). `fort.js`: picture 8 made of them, every number read off the picture.
- `solid.js`: ground, pieces, trees and the projection. `main.js`: page, view, fire, mist, hero. `scenes.js`: water, fires, mist and route in picture points.
- `zeus.js`: Zeus as one smooth body made of soft shapes. `people.js`: guards. `greens.js`: trees, bushes, rocks. Places of the guards and the route: `scenes.js`; the hero's height always comes from `surface()` in `solid.js`.
- `tiles.jpg`: rock, wall stone, planks, grass, roof tiles, marble slabs, yard ground, floor stones, two kinds of cliff rock (Poly Haven, CC0). `tiles.py TEXDIR` makes it from the downloaded color maps.
- `hero.js`: the hero, a small jointed figure (linen tunic, blue cloak, bare head, spear) posed by rules: run, sneak, stairs, bridge, climb, swing, leap, dive, fight. Steps follow the distance covered; a soft shadow sits under his feet.
- `far.js`: land of our own beyond the picture, behind and to the right: hills, cheap far trees, peaks in haze, and a real sky. It shows as soon as the view is lifted; the exact original view still shows the painting.
- Where the picture is no good for the ground (painted in under buildings and trees, or stretched over a cliff or hillside it only grazes), the page keeps the picture's color and draws rock or grass of its own. Cliff or meadow is decided by the broad shape of the land (`wide`), not by single slivers.

Making a picture into a scene (DIR is a private folder, models: Depth Anything ViT-B and LaMa as ONNX):
1. `relief.py PICTURE DEPTH.onnx DIR p8` reads how near everything is.
2. `trees.py DIR p8 LAMA.onnx` lifts single trees out (`p8-clean.jpg`), then `people.py DIR p8 LAMA.onnx` paints out soldiers, flags and the old plank (once, on a fresh p8-clean.jpg), then `relief.py DIR/p8-clean.jpg DEPTH.onnx DIR p8c`.
3. `mask.mjs DIR` draws where the solid pieces are. Again after every change to `fort.js`.
4. `bare.py DIR p8 LAMA.onnx DIR/mask.png` paints the buildings out: the ground's own picture, and the base for early tiers.
5. `ground.py DIR p8 DIR/mask.png` makes the height map, the far background, and `p8-fill.png` (where the ground's picture is a guess).
6. `build.mjs DIR OUT.html` packs the page.

## Steps
1. [x] Picture 8 as a rough model with the whole route.
2. [x] Solid models of the ground, towers, walls, plank, crane, bridges, temples and Zeus. The view tilts from the picture's own angle up to about 35 degrees above it.
   Refined: plank at Zeus, sculpted Zeus, own guards, trees, streams, shadows, closed upper fort, route on real ground. Blurred rock under the buildings and the stretched cliff by the big fall now get real rock detail. The hero is a real figure with a pose for every move. He now holds on for real: `fort.js` records the handholds as data (`T.hang`, `T.crane`, `T.beam`, `T.ledge`, `T.walk`), and `main.js` lays the stretches 'rings', 'walls' and 'crane' out from them. Two logs and a ring under the upper bridge and the crane's rope are hung at their tops and swing; while he hangs, his feet are placed from his hands, so the hands sit on the hold. He slips under the bridge, goes log to log to ring, lets go at the rock and climbs up; he walks the real wall tops and towers of the big fort (before, he ran through the air in front of them), goes out on the beam, leaps to the crane rope and slides down it in one swing onto the ledge. The crane's arm is turned toward the viewer so the rope hangs in front of its tower, and the ledge sits a little nearer; both stay on their lines of sight, so the picture view is unchanged. The long ring and the logs hang higher than in the picture so that a body fits under them; the right side and the back now have land, trees, mountains and sky. Still rough: on climbs his hands and feet do not find single holds; guards do not react or burst into coins; the left edge between painted valley and land is a band of mist.
3. [ ] The other pictures as earlier stages, and the pieces that small upgrades add.
4. [ ] Hero and guards with real moves, then tier 30.

## The real slice (decided with the player, after "he walks across it, not in it")
The player sees all four faults: the world looks like a painting, the light on the hero does not match, he is never behind things, and he looks like a toy.
- Build a real model with own materials, real light and shadow; the picture is the blueprint only. Light, haze and colours are tuned until it looks like the picture side by side. Same layout, own details.
- One slice first: the two rope bridges, the cliff and its stairs. It lives in `slice/` and on its own private page; the mountain page stays as it is.
- Looks first; a steady 30 frames a second on the phone is fine. The view stays as now (drag, zoom, tilt; no turning around), so only what the front can see is built.
- Scene first, people after: the hero and guards are rebuilt to match once the slice looks real.
- In the slice: real mist, torch light, guards, and trees, ropes and banners that move a little.
- Helpers: one builder beside me and two fresh judges per round, who compare the slice with the picture and rate it out of 10. Aim as near 10 as it will go; report the real scores.
- State after the first two rounds: `slice/rock.mjs` sculpts the rock (blocks from scattered points, the chasm cut out, joints on the faces) from `slice/shape.js`; `slice/terrain.js` draws it with rock on steep faces and earth and grass on tops; `slice/pieces.js` puts wood and stone on everything built; `slice/main.js` adds sun with shadows, sky light, mist, torches, scanned plants, the third bridge, the hanging logs and two walking figures. Materials and plant models are CC0 from Poly Haven and are fetched at build time, not stored here.
- Judges, round 1: about 3 to 4 of 10 (washed out, chasm not dark, plain stairs and towers). Still open after round 2: stairs as thin grey slabs with low walls, towers of rough lashed poles that hug the rock, rounder stacked rock columns, grass tufts, guards, a hero that matches, the real route through the slice, and speed on the phone (about 840,000 triangles a frame with shadows: not measured).

## The real slice: state after seven judge rounds
- Page built from `slice/` (`node slice/build.mjs`): sculpted rock (`rock.mjs`), cliffs clad with 603 boulder pieces (`boulders.js`), plants (`green.js`), sky, far land, water, mist and fires (`extras.js`), forts, towers and bridges (`pieces.js`, `realkit.js`), hero run (`run.js`), guards and a crowd (`guards.js`).
- Judges (strict, against the picture): rounds 1 to 7 went 3.5, 3, 4, 5, 6/5, 6/5, 5/5. The last three rounds did not move although each build looked clearly better; what they still name: flatter light than the painting, the yard hidden behind our front wall, thin mist, stairs hard to read from far, the far peak.
- Known open: phone speed is not measured (about 3.9 M triangles a frame with the shadow pass; shadows are drawn every second frame); hero 0.55 m above the ground for one moment at 19.5 s; the timber platform on the right cliff and the far back fall of the picture are not built.

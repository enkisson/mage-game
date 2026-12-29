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
- The current game stays online until the owner says otherwise. The mountain has its own page.

## How it works
`relief.py` reads the distance of every point of a picture (Depth Anything, ViT-B) and sets the scale by the height of the people in it. `main.js` turns that into a surface, cut where near things stand before far ones, with a second surface behind. `scenes.js` holds water, fires, mist and the route in picture points. `build.mjs PICTUREDIR OUT.html` packs a page.

## Steps
1. [x] Picture 8 as a rough model with the whole route.
2. [ ] Real solid models for what one picture cannot show from above: towers, walls, plank, cranes, bridges, Zeus. Then the view can go higher.
3. [ ] The other pictures as earlier stages, and the pieces that small upgrades add.
4. [ ] Soldiers and water of our own in place of the painted ones; then the moves; then tier 30.

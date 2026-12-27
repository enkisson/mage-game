# Plan: the giant statue, next version

Working notes for whoever continues. The player's wishes come first; tick things off here.

## What the player asked for
- Chill game, epic visuals, many cool moments. The view never turns, follows or moves by itself (stepping back at big upgrades is fine).
- Two fingers slide up/down to tilt between the high view and a low one with lots of sky. It opens the way it was left; the first time half way.
- **A run is a small video-game level:** clear the enemies, then climb to the lookout. About 90 s. Through everything: camp at the back, village, harbour, guard posts, the biggest fight at the statue's feet. The player just watches.
- Sneaky first (bushes, roofs), then a short flashy fight. A beaten guard bursts into coins on the spot, a pile that falls to the ground; after a kick the coins fly the way of the kick. No blood.
- Skills appear with the tiers and are never announced. Stronger enemies meet new skills. Soldiers, then a huge captain with a hammer, late a bronze giant that comes to life. The elite fight takes about 10 s, right before the climb to the lookout.
- Same hero, another weapon each run (the route stays): spear (throw it and jump to it), sword (lightning), sword and shield (bull rush), bow (three arrows, fire arrow into jars). Attacks from the air for all.
- Last tier: a small see-through grey bubble slows the bronze giant. The hero moves at normal speed, slides between its legs, slashes the back of its knees, it drops to its knees, the hero jumps up and stabs.
- Between fights: zipline, rope swings, roofs, tents, masts, bushes, a whistle, a prisoner to free, a chest, a horse, a ship, the eagle.
- Three routes taking turns, each with different fights. The hero's gear changes in a few big steps.
- Slow motion about half a second, once or twice a run.
- Down again always with a jump off the lookout, mostly into the hay. 1 run in 20 ends in a secret way, all equally likely (rope on a real crane to a ship, caught by the eagle, flip and hero landing). Nothing comes from nowhere.
- **The animations make or break the game.** Take the time.
- First one perfect route with the spear hero. The player tries it, then the rest is built to match.

## Order
1. [x] Bugs from the review, two-finger tilt, sky, haze
2. [x] Jointed hero playing recorded movement (blended, feet and hands locked to the ground and stone); guards use the same
3. [x] First route with fights, elite, lookout, dive
4. [x] Shows for the big upgrades: head lifted (18), lightning (22), awakening (30), stone grows, ships sail in (14), then the rest. Holding the button waits for them. New things show their name. Thunder once a run
5. [x] Light for each stage: dawn, morning, golden afternoon, red dusk, storm
6. [x] Secret ways down (`endings.js`): the eagle catches the hero (from tier 5), a ride on the stone under the crane (5 to 18, while the crane stands), somersaults and a landing that shakes the ground (from 3). A ship at the end of a rope would be outside an upright screen, so the crane swings the hero round the statue instead. 1 run in 20; with the fast coins on every third run, in turn
7. [x] Polish of the first route: no jerks between moves, feet step instead of sliding, backflip facing the enemy, straight arms on the rope, open stride in leaps, coins lie on slopes, standing lightning from tier 24. enemies walk where they go, the captain is pinned to the ground and stood on. `tests/smooth.cjs` measures every frame of hero and enemies
   Later additions: hands-first leaps onto walls instead of being pulled there, the shaft passes beside the hip, never through the body. `tests/clip.cjs` finds every limb, weapon or body that passes through something, at every tier and in the rare endings
   `tests/seen.cjs` measures when the player cannot see the hero in the everyday view, flames included: the fight on the plaza must be free, and late decoration must not stand in front of the camp
   A small landing on the beach shows what the next step costs: eight marble blocks pile up as the money comes in
8. [ ] After playing the first route: two more routes, other weapons, something to do after the last tier

- **Reserved for later stages (the player's words):** no sphinx and no Medusa anywhere in the first obstacle, not even as decoration; they come as stages of their own.

## Animation sources (free for any use, CC0)
- Quaternius, Universal Animation Library 1 and 2 (opengameart.org/content/universal-animation-library, …-2): running, sneaking, sliding, rolling, sword, shield, hits, the body itself
- KayKit Character Animations by Kay Lousberg (npm package @nice2dev/assets-3d-games, files/kaykit-animations): two-handed stabs, spins, kick, bow; a second skeleton for big heavy fighters

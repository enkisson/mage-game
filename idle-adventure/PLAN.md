# Current direction (newest wishes, they win over everything below)

- About ten obstacles, so each one is **simple, with a couple of things it does really, really well. Animations come above everything.**
- **Upgrades:** one button, tap or hold, fills the bar of the tier (10 small upgrades at first, 70 at tier 20, then 35 bigger ones). No more buying single objects. With every small upgrade the statue grows a bit out of the stone. 30 tiers, 8 of them completely new looks with a big moment.
- **Fewer things, each one richer:** nearly all decorations go; camp, village, harbour, guards, stairs, statue stay. Detail goes into animations first, then statue, cliff and ground, buildings, hero and enemies.
- **Screen:** top only money and settings (income shows on tapping the money). Bottom a slim bar with the tier number and one button with the price. The tier's name shows for a moment when it arrives.
- **Finale:** Zeus and his lightning. No rainbow, trident, floating ruin, sun disc, ring of fire.
- **Run:** one perfect route per obstacle, about 45 s, own hero and weapon per obstacle. At the statue: sneaking in, one takedown, the elite warrior, the climb, the lookout, the dive. No bronze giant.

## The ten obstacles: what each one alone does best
| | Best at | Fight | Hero |
|---|---|---|---|
| 1 Giant statue | climbing something huge | one silent takedown, one elite duel | spear |
| 2 Minotaur's labyrinth | being hunted, walls that move | none, outsmart the beast | bare hands, ball of thread |
| 3 Sea battle | swinging from ship to ship | many quick ones on the move | two short swords |
| 4 Medusa's stone garden | sneaking, freezing, tension | one single blow at the end | mirror shield, curved blade |
| 5 Cyclops' forge | swinging on chains over lava | none, dodge the giant's hammer | hook and chain |
| 6 Temple siege | one against an army, never stopping | nearly all fight | sword and big shield |
| 7 Hydra swamp | one giant monster fight, a head more per big look | one boss | torch and axe |
| 8 The sphinx | clever traps and doors, exact timing | none | bow |
| 9 Olympic arena | speed, driving a chariot | bumping rivals | reins and whip |
| 10 Mount Olympus | flying, the grand finale | duel with a god | winged sandals, lightning spear |

---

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
6. [x] Secret ways down (`endings.js`): the eagle catches the hero (from tier 5), a ride on the stone under the crane (5 to 17, while the crane stands), somersaults and a landing that shakes the ground (from 3). A ship at the end of a rope would be outside an upright screen, so the crane swings the hero round the statue instead. 1 run in 20; with the fast coins on every third run, in turn
7. [x] Polish of the first route: no jerks between moves, feet step instead of sliding, backflip facing the enemy, straight arms on the rope, open stride in leaps, coins lie on slopes, standing lightning from tier 24. enemies walk where they go, the captain is pinned to the ground and stood on. `tests/smooth.cjs` measures every frame of hero and enemies
   Later additions: hands-first leaps onto walls instead of being pulled there, the shaft passes beside the hip, never through the body. `tests/clip.cjs` finds every limb, weapon or body that passes through something, at every tier and in the rare endings
   `tests/seen.cjs` measures when the player cannot see the hero in the everyday view, flames included: the fight on the plaza must be free, and late decoration must not stand in front of the camp
8. [x] New direction: `work.js` (the bar carves the stone, polishes, gilds, wakes; masons hang where the work is), short run in `route.js`, calm panel, `meadow.js` (soft ground, grass and poppies in the wind), old scenery deleted
9. [x] The mountain (asked for by the player: "the hero never goes back there", so the war hall and the camp behind are gone). `sculpt.js` holds the way up as data: `STAIRS` (two flights), `PATHS` (two ledges, also the way the next guards come), `LADDER`, `CRAGS`, `LYING` (the head in the grass). The rock is cut around it, the steps, torches, ladder rungs and the hero's route read the same numbers. After a change: `node tools/bake.mjs .068`. Heights in `land.js` are counted from the old flat island and lowered by `DROP`. Same way up at every tier, more people on it: ledge + statue (1), takedown on the road (2), three on the ledges and two above (5), the captain (8). The crane's swing (`BLOCK`) was searched again so that it ends on the road at the foot of the mountain. More trees: woods on the hills behind, bushes in small groups, grass on the ledges beside the path
10. [x] After tier 20 the mountain keeps changing (`works.js`): every small upgrade adds a real piece, from the bottom up: slabs on the front stairs, paving, marble gates, a bronze ladder, marble on the upper stairs, gold on the ledge edges, then lightning in the rock (28 to 30). Tiers 21 and up have 35 bigger steps at the same total price; old saves are converted.
   The run has two versions that take turns from tier 8 (`route(tier, turn)`, tests: `other:12`). The second throws the spear, slides under a guard and flips over to fetch it. Bronze guards from 21, lightning helps against the captain from 24, a bronze captain from 27. While hiding, the spear lies low beside the crate.
11. [x] Look compared with well-known theme park idle games. They have few, clean, strongly coloured areas, an attraction that itself moves, small people everywhere and upgrades that pop into place. We have better light, sky, scale and hero.
   Done: slate rock in big flat faces, unbroken lawns, a sandy trail that shows the way, pale even statue, hardly any grain, stronger colours. Tiers from 11 on have 35 steps.
   Open: village and harbour simpler and cleaner.
12. [x] Life in the picture. The statue moves from the first day (`alive.js`): toes, breath, fingers, and the head follows the hero. It keeps still while somebody touches it (`tests/alive.cjs`). Upgrades drop in, squash and spring back; each small upgrade flashes and swells the stone. Bigger heads and hands, thicker weapons; hero red and gold, guards blue, captain violet. People on the road and in the village, smoke over the roofs, faster ships (`folk.js`).
10. [ ] After the player tried it: the second obstacle, built with the same parts (route from contacts, one bar, shows, checks). Suggested: the labyrinth

- **Reserved for later stages (the player's words):** no sphinx and no Medusa anywhere in the first obstacle, not even as decoration; they come as stages of their own.

## Animation sources (free for any use, CC0)
- Quaternius, Universal Animation Library 1 and 2 (opengameart.org/content/universal-animation-library, …-2): running, sneaking, sliding, rolling, sword, shield, hits, the body itself
- KayKit Character Animations by Kay Lousberg (npm package @nice2dev/assets-3d-games, files/kaykit-animations): two-handed stabs, spins, kick, bow; a second skeleton for big heavy fighters

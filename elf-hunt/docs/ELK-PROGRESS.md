# Elderhorn refinement: progress

The user asked for the elk to be refined until a board of five independent critics passes it on look, style, uniqueness,
coolness and lack of glitches. The pass mark is in the chat and is left out here on purpose, because critics read this repository.
Same brief and same scale every round. Report scores honestly.

- `src/elk-rig.ts` skeleton and crown; `tools/elk-sculpt.ts` bakes `src/elk-skin.json`; `src/beast.ts` movement; `src/beast-body.ts` fur, crown, heart, relics.
- `tools/elk-look.cjs <out> [shot ...]` takes stills and film strips from the built game.
- `tests/elk-motion.test.ts` checks planted hooves, smooth motion and crown clearance.

## Rounds

### Round 1
| critic | look | style | uniqueness | coolness | polish |
|---|---|---|---|---|---|
| art director | 7.1 | 6.8 | 6.8 | 7.3 | 6.0 |
| creature artist | 6.9 | 7.1 | 6.8 | 7.0 | 5.8 |
| hunt designer | 7.1 | 7.3 | 6.6 | 6.8 | 6.0 |
| technical QA | 6.8 | 7.0 | 7.4 | 7.1 | 5.0 |
| animator | 7.5 | 7.8 | 7.4 | 7.1 | 5.0 |
| **average** | **7.1** | **7.2** | **7.0** | **7.1** | **5.6** |

What they agreed on:
1. The call is mute: shut mouth, frozen pose, no breath.
2. No weight: the fall is a curtsy, both knees fold though one is broken, nothing pushes the rise, the crown is rigid, the head turns too fast.
3. The heart is a hole with forest behind it. Its light turns the thighs scarlet.
4. Antlers do not grow out of the skull; tree parts are decoration on an ordinary elk; the archetype is familiar.
5. Too many surface styles; crushed blacks underneath; props look stuck on; weak points are small with grey halos beside them.
6. Front view: black nose disc, neck a grey post.
7. Glitches: legs climbed the high rock (trail too close, fixed since), sitting legs skate, a hoof detaches on rising, the walk hitches when the trailing hind leg hits its reach limit.

Round 2 build (done): one tree has grown through the animal. Its left foreleg is the trunk on a gripping root foot, the trunk opens at the
ribs around the heart, stands broken and hollow on the shoulders (a chimney for the call) and runs up the neck and half the face into
one living bough; the right horn is still bone, broad and palmed. One painted brushwork for hide, bark and bone.

Also in round 2: every fall, rise, sit and call re-timed with weight; blows felt in the ground; faded elven paint on the hide side;
broader stance and a lower head; real lids and a natural eye on the living side; moss no longer borrows the canopy's dithering.
Checks before judging: 18 of 18 tests, the playtest, 0.5 ms a frame for the elk, 1.21 M triangles in view.

### Round 2
| critic | look | style | uniqueness | coolness | polish |
|---|---|---|---|---|---|
| art director | 7.4 | 7.9 | 7.8 | 8.0 | 6.3 |
| creature artist | 7.6 | 8.0 | 7.7 | 8.0 | 6.7 |
| hunt designer | 7.3 | 7.9 | 7.9 | 7.6 | 6.3 |
| animator | 7.7 | 8.2 | 8.2 | 8.1 | 6.6 |
| technical QA | 7.5 | 7.7 | 8.0 | 7.9 | 6.3 |
| **average** | **7.5** | **7.9** | **7.9** | **7.9** | **6.4** |

What they agreed on, most costly first:
1. Sitting on a broken hock: thigh and shank melt into a wedge, hock and rump hang in the air (all five).
2. The head: jaw a toothless peg with pink slits when shut, eyes stuck on with plastic lids, no brow or socket (all five).
3. The walk is carried by the legs alone; back, neck and crown stay level (all five).
4. Ember seams break into pixel glitter; heart like glazed clay; throat glow has a hard edge (four).
5. Kneeling: the root foot is dragged under the knee, the wooden leg bends like rubber, the toes clench under load (three).
6. No payoff: no shards, sap or dust when the amber breaks and the knee lands; it steps during its call (three).
7. Ornaments flatter than the body, ferns too big, all alike and over the weak points; mane and hoof hair start at hard edges (three).
8. The rider sinks into the bark of the back; the palmed horn has no solid (QA).
Keep: the split design, root foot and trunk shoulder, crown against lantern-hung horn, the call, the caught fall, brushwork.

Round 3, done: true sit, kneel over the planted hoof, weight on each step, feet planted for the call; a broken knee bursts into
splinters and drips sap, the fall throws dust and turf and flattens the grass; head resculpted (jaw, lips, teeth, sockets, brow,
nostrils); dark bark / russet hide / pale mane as three clear groups; knapped amber with an acorn sprouting in the heart; soft ember
seams; sturdier legs, ragged mane and fetlocks, scalloped palm horn, woven ribbons, sedge, broadleaf and bluebells; solids raised so the
elf stands on the bark, and added to the palm horn. Fixed: a hair that dipped below ground was packed as a point 28 m up (now tested).

Round 3 of the board (five new critics, same brief):

| critic | look | style | uniqueness | coolness | polish |
|---|---|---|---|---|---|
| art director | 7.8 | 8.3 | 8.1 | 8.3 | 7.0 |
| creature artist | 7.7 | 8.3 | 8.1 | 8.3 | 6.8 |
| hunt designer | 8.3 | 8.5 | 8.4 | 8.5 | 7.5 |
| animator | 8.1 | 8.5 | 8.6 | 8.4 | 7.2 |
| technical QA | 8.0 | 8.4 | 8.2 | 8.4 | 6.9 |
| **average** | **8.0** | **8.4** | **8.3** | **8.4** | **7.1** |

What they agree on, and the work list for round 4:
1. Kneeling front leg bends like rubber: rigid joints (burls), bark plates that split, knee ring on the forearm so the wound shows.
2. Heart looks like a pumpkin face: smooth resin, bright sprout, no dark blotch; root ribs open when it is down.
3. Little weight in the walk and only the neck acts in the call; mane does not follow; dust comes late. Film a stretch where it walks.
4. Head more horse than elk; torn mouth corner; breath from the nose instead of the mouth.
5. Bark side needs three large light and dark masses; lichen patches, floating splinters, hovering fungi, broken spiral, plain hooves,
   ragged bark end on the hind thigh, crown fading into dots near the camera.
6. Solids: right shoulder, rump, toes.

Round 4, done: the trunk leg is rigid logs with burls and split plates; haunches fold as thigh, shank and cannon; heart is a smooth
drop of resin with a bright sprouting seed, seen through a clean window with two ribs that swing open when it is down; heavier walk
(bob, neck lag, dust, clods and leaves under each step), mane on a spring, a rise in three heaves, favours the hurt leg, the whole
body acts in the call and the breath leaves the mouth; elk's head (short deep muzzle, long ears, beard), cloven hooves, bark in three
values, softer lichen, sap that burns like cracks of fire in the call; leaves near the camera shrink instead of dissolving into dots.
Fixed by the wider motion test: root toes that snapped or flipped, a tick at 80 % of every step. Solids: rump, shoulder, brisket, jaw, toes.

Round 4 of the board (five new critics, same brief):

| critic | look | style | uniqueness | coolness | polish |
|---|---|---|---|---|---|
| art director | 8.0 | 8.1 | 8.1 | 8.3 | 7.2 |
| creature artist | 8.1 | 8.5 | 8.2 | 8.5 | 7.0 |
| hunt designer | 8.0 | 8.5 | 8.2 | 8.4 | 7.1 |
| animator | 8.0 | 8.4 | 8.5 | 8.3 | 7.3 |
| technical QA | 8.3 | 8.7 | 8.8 | 8.5 | 7.2 |
| **average** | **8.1** | **8.4** | **8.4** | **8.4** | **7.2** |

What they agreed on, and the work list for round 5:
1. Hooves and knees jump in one frame when a joint breaks mid-step (QA, measured up to 1.9 m).
2. The call: neck kinks, stump swings like a lever, flat orange patches, separate puffs of breath.
3. Falls and rises too light and too fast for eleven metres.
4. Bark as dark as the trees behind it; hard-edged moss; heart too clean and brighter than the weak points; fungi like ticks.
5. More mass in chest and haunches, roots that grow into the hide, ruff with an edge.

Round 5, done: a foot in the air carries its speed over when its goal changes, tested at many places and moments; pain, a fight to stay
up, a crash with rebound, one failed try to rise, then the real one; the neck shares its bend over four joints; the stump has a bone of
its own; the call stamps the root foot, leans back and drives forward, with cracks measured in true distance (white core, orange edge,
charred lips, light in the mouth) and breath laid down in long strokes; heart dim and caged until a joint breaks, with a bowed seedling
asleep in it; broken knots are dark hollow sockets; sun-silvered bark; the bone horn is one palm with every point growing out of its rim;
the stump is torn into shards; fungi gone. New test: nothing in the sculpture floats.

Round 5 of the board (five new critics, same brief):

| critic | look | style | uniqueness | coolness | polish |
|---|---|---|---|---|---|
| art director | 8.3 | 8.5 | 8.4 | 8.7 | 7.5 |
| creature artist | 8.3 | 8.7 | 8.6 | 8.8 | 7.7 |
| hunt designer | 8.2 | 8.5 | 8.4 | 8.5 | 7.5 |
| animator | 8.4 | 8.7 | 8.5 | 8.7 | 7.7 |
| technical QA | 8.2 | 8.5 | 8.4 | 8.5 | 7.4 |
| **average** | **8.3** | **8.6** | **8.5** | **8.6** | **7.6** |

What they agreed on, and the work list for round 6:
1. Hindquarters (all five): balloon rump, ball of a thigh when kneeling, one smooth wedge when sitting; no hip point, stifle, tendon or heel.
2. Sitting: the front leg lies almost flat instead of propping the chest; the haunches drop in a quarter of a second.
3. The trunk leg comes away from the bole when it kneels; the folded ear looks like a pine cone.
4. Holds are too still after a fall and in the call; chest hardly shifts over the feet in the walk; hind leg snaps from straight to square.
5. Stuck-on fur: tail, lone chest tuft, fetlock collars. Bone antler lost behind the crown; crown too evenly noisy.
6. Cracks of light even in width, with stray hairlines; sap falls as sticks; leaves swarm over the haunch and heart.
Keep: split design, root foot, seedling heart and its flare, staging of the fall and the rise.

Round 6, done: hindquarters rebuilt (hip point, flank hollow, two-part thigh, tapering shank, free tendon, heel, longer cannon, dock and
tail); light and shadow painted into the coat; it steps its forefeet back and sits propped on an upright trunk leg, slower; chest falls
forward over the kneeling knee, root foot spread behind; knee rides over the hoof when folding; deeper breathing when down, surges in the
call, more sway and roll in the walk; crown in great masses of gold and wine red; paler bone horn twisted to face the right side; cracks of
light of varied width, none at rest; soft curls of breath; rounder sap; fewer leaves. Worst jump when a leg breaks 0.153 (limit now 0.2).

## Round 6 scores (look / style / uniqueness / coolness / polish)
art director 8.3/8.4/8.3/8.6/7.6 - creature artist 8.2/8.5/8.3/8.6/7.5 - hunt designer 8.3/8.6/8.5/8.6/7.7 - animator 8.3/8.5/8.6/8.7/7.8 - QA 8.3/8.5/8.7/8.7/7.7
**Average 8.3/8.5/8.5/8.6/7.7**: flat against round 5 (8.3/8.6/8.5/8.6/7.6).

Round 7, by agreement among the critics:
1. Hindquarters and the sit: broad haunch into the flank, stifle raised in the sit, rump on the ground, taper, tendon; no blocks at push-off.
2. The kneel: shin and root foot apart from the forearm, thick toes showing, brace leg forward and outward, sound leg lifts first.
3. The mouth: curved jaw, cheek skin, tongue, dark lining, opening a third smaller.
4. Artefacts: paint masked by normal, lanterns turned along the cord, leaves kept off the body, rib stubs, antler bases, leg fringes, throat fur.
5. Bark side values: light top planes, one quiet dark. 6. Call: body keeps acting. 7. Lighter model far away.

Round 7, done: broader haunches with roots growing down the near thigh, clear tendon and heel, hind ambers larger and turned a little back,
soft hanging feathering; sits with a folded hind leg, rump down, leaning less; kneels with shin and root foot thrown clear of the forearm, brace
leg farther out, head sinks to the grass and heaves; hauls itself up over the sound side; curved jaw with cheek skin, opening smaller; chest and
hips move through the call and light runs as one web; bark in two values with a silver top plane and a cool sky rim; burrs at the horns, root brow
over the ember eye, hair up the throat; paint only on outward hide; lanterns hang along their cords; leaves slide off the body; pale splinters in
a burst knot. Worst jump when a leg breaks 0.188 (limit 0.2). Not done: lighter model far away, crown shear in the fall.

## Round 7 scores (look / style / uniqueness / coolness / polish)
art director 8.5/8.6/8.5/8.8/7.6 - creature artist 8.2/8.4/8.3/8.5/7.4 - hunt designer 8.2/8.5/8.6/8.7/7.4 - animator 8.1/8.4/8.7/8.5/7.0 - QA 8.0/8.4/8.4/8.5/6.9
**Average 8.2/8.5/8.5/8.6/7.3**: polish fell from 7.7, mostly the seated pose (all five).

Round 8, in order (check every pose from the game camera, not only in clay):
1. Sit: trunk leg nearly straight and planted ahead, no torn sleeve, thigh and rump with volume; a test that measures skin stretch.
2. Knees and hocks grown, not assembled: strands from knot into shin, twisted shaft, heel point and tendon, no red knob.
3. Walk: straight column at midstance, shoulder drop, twice the pelvis drop, neck and crown late.
4. Fall buckles at once; kneel pitches (croup high); toes above the soil; brace leg straight.
5. Mouth never see-through. 6. Leg hair falls with gravity. 7. Shoulder smear. 8. Heart an ember at rest, seedling dark in the flare. 9. Antler edges.

Round 8 done so far: seat and kneel re-posed so that no elbow folds flat (it was 11 degrees, now over 40), thigh and rump spread under weight, knees and hocks grown into the bone with roots down the trunk shin, straight grain on the shoulder, leg hair that lies down, body steps like columns with shoulder blades that rise under load, the broken leg gives at once, kneel pitched with the croup high, toes above the soil, a solid mouth, heart an ember at rest with the seedling dark against the blaze when exposed, dark rim on the bone palm. New test: no leg folds flat and no skin tears, whichever leg breaks. `tools/pose.ts` prints joint heights, angles and stretch.

## Round 8 scores (look / style / uniqueness / coolness / polish)
art director 8.4/8.6/8.4/8.7/7.6 - creature artist 8.5/8.7/8.6/8.8/7.9 - hunt designer 8.6/8.7/8.7/8.9/7.8 - animator 8.4/8.6/8.6/8.6/7.7 - QA 8.0/8.3/8.4/8.5/7.2
**Average 8.4/8.6/8.5/8.7/7.6** (round 7: 8.2/8.5/8.5/8.6/7.3)

Round 9, in order: 1. sit, back half: thigh with a crease and a stifle point beside the belly, shank joined, hock above the soil, hooves flat. 2. Broken knee: closed splintered bowl, shards on the rim, one shaded run of sap; knee on the ground. 3. Root foot: stiff shin, one hinge, toes one after another, soil falling. 4. Walk: even four beats (lateness must speed the clock, not start legs early); shoulder drop; crown late. 5. Rise on the sound leg. 6. Head arrives last in the fall. 7. Ribbons and lanterns hang; nothing through the palm. 8. Bark side in 2-3 big roots. 9. Fur-to-bark border; heart with depth. 10. Lighter shadow mesh.

## Round 9: the big change (dusk, blossom tree on its back, moon gate), scores (look / style / uniqueness / coolness / polish)
art director 8.4/8.5/8.7/8.8/7.5 - creature artist 8.4/8.4/8.8/8.8/7.6 - hunt designer 8.3/8.3/8.7/8.6/7.6 - animator 8.2/8.3/8.4/8.4/7.3 - QA 8.3/8.2/8.8/8.8/7.3
**Average 8.3/8.3/8.7/8.7/7.5**: hardly moved. So three fresh judges compared round 8 and round 9 blind, side by side, in both orders:
all three clearly preferred the new one in look, style, uniqueness and coolness and would ship it (about 8.2-8.5 against 7.1-7.2), but found the old
one slightly cleaner (7.1 against 6.8). The board anchors at about 8.5, whatever it is shown; the comparison shows whether a change is a gain.

Round 10, done: antlers can no longer pass through its own tree or gate (new test; tree leans back in the call, head pose and gate chosen by
measuring); you climb the tree you see; the call is a stream of leaves and petals; the right side is winter (white coat, icicles, ice eye, falling
frost); the heart is dim amber until the animal is down, then the colour of its blossom, while the other knots dim; heavier hindquarters; roots that
follow the hide; the gate turned so that it reads as a ring from the side, its missing stones floating; stamp with a wind-up; sit that gives at once.
Next if needed: hind end acting in the front fall and rise, lighter distant model, more of the ring visible above the blossom.

## Round 10 scores (look / style / uniqueness / coolness / polish)
art director 8.2/8.4/8.8/8.7/7.6 - creature artist 8.2/8.6/8.8/8.8/7.7 - hunt designer 8.4/8.6/8.8/8.8/7.9 - animator 8.3/8.6/8.8/8.6/7.6 - QA 8.6/8.6/8.9/8.9/7.8
**Average 8.3/8.6/8.8/8.8/7.7.** Blind against round 9: three of three would ship round 10 (8.2/8.2/8.7/8.5/7.0 against 7.9/8.1/7.8/7.9/7.1).

Round 11, done: a leg that misses its turn in the walk takes it as soon as it can (the stall is gone, even four beats), body heaves more over its legs;
real cloven hooves, thicker hind cannons, heel and tendon; the broken hind leg sprawls to the side instead of folding into a sack, and is gathered in
before it stands up; winter runs down the right legs, snow with mid-tones; stray chest tuft gone; ear lies along the neck; sky gaps in the red crown;
bark shade is violet; heart amber at the core and coral at the rim; the gate has its own footing on the back, tips only half as far as the animal,
and a thread of light closes the ring; blossom casts its true shadow; icicles no longer glow; lower, thinner dust.
Open: solids thinner than the hide in places (up to 0.65 m), antler tines and floating stones without solids, no lighter far model.

Round 11, also: 36 fitted capsules (`src/elk-solids.ts`, found by `tools/fit-solids.ts`, measured by `tools/fit.ts`) carry the solids out to the hide:
95 % of the hide is now within 0.34 m of a solid (was 0.70), median 0.03; every antler tine can be hit. This exposed a real hitch of the hips
1.5 s after standing up (a hard corner in `heave`), now rounded off (`above`).

## Round 11 scores (look / style / uniqueness / coolness / polish)
hunt designer 8.6/8.7/8.8/9.0/8.0 - art director 8.4/8.5/8.8/8.9/7.8 - creature artist 8.5/8.8/9.1/9.0/7.9 - animator 8.3/8.6/8.9/8.7/7.6 - QA 8.3/8.4/8.9/8.7/7.7
**Average 8.4/8.6/8.9/8.9/7.8.** Blind against round 10: two of three would ship round 11; one prefers round 10 for its fuller crown.
Round 12 plan: rebuild the sitting haunch (all five), deeper back half, joined round sap, full crown back, white dotted outlines, heavier walk (three feet down),
call with the whole body, body settles in two drops, wave through blossom and mane, winter legs warmer, ear, far model.

## Parked

The model is good enough for now (user, December 2026). Critic rounds have stopped. Work has moved to the bow: see [BOW.md](BOW.md).

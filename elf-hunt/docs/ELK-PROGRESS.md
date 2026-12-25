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

# Elderhorn refinement: progress

Goal: five independent critics each score the elk 9.5/10 or better on look, style, uniqueness, coolness and lack of glitches.
Critics are never told the target. Same brief and scale each round. Report scores honestly.

- `src/elk-rig.ts` skeleton and crown; `tools/elk-sculpt.ts` bakes `src/elk-skin.json`; `src/beast.ts` movement; `src/beast-body.ts` fur, crown, heart, relics.
- `tools/elk-look.cjs <out> [shot ...]` takes stills and film strips from the built game.
- `tests/elk-motion.test.ts` checks planted hooves, smooth motion and crown clearance.

## Rounds

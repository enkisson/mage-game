# Review against the visual playbook

Judges saw our shots beside released stylised games, unlabeled and in both orders. Three new judges scored each round out of 10.

| | Before | Round 2 | Round 3 |
|---|---|---|---|
| Lighting and shadow | 6, 6, 6 | 6.5, 6.5, 6.5 | 6, 6.5, 6 |
| Materials | 4, 4, 4 | 5, 5, 5 | 5, 5, 5 |
| Geometry and detail | 5, 5, 5 | 6, 6, 5.5 | 6, 5.5, 6 |
| Atmosphere and depth | 5, 6, 5 | 6.5, 7, 6.5 | 6, 6.5, 6 |
| Reflections | 3, 2, 3 | 3.5, 3, 3 | 3, 3, 3 |
| Animation | 5, 5, 5 | 5.5, 5.5, 5.5 | 6, 6, 6 |
| Image stability | 6, 6, 6 | 7, 7, 7 | 7, 7, 7 |
| Composition and readability | 5, 5, 5 | 5.5, 5.5, 5.5 | 5, 6, 5 |
| **Overall** | **5, 5.5, 5** | **6, 6, 5.5** | **5.5, 6, 6** |
| Pairs won out of 7 | 1, 1, 1 | 3, 2, 2 | 2, 3, 2 |

Old against new, with a judge who had seen nothing else: the new version won 12 of 12 (three were slight or near ties). A last set of fixes after round 3 won 6 and tied 1 of 7. Those fixes were not scored against other games.

## Checklist

| Item | Status |
|---|---|
| Clear main light, baked ambient light | Done |
| Contact shadows | Done (screen-space shading) |
| Sky light from an HDRI | Not used: one painted sky lights the haze and the reflections |
| Normal and roughness maps | Not suited to low-poly. Brick and painted noise are made in the shader |
| Haze, light shafts, clouds | Done |
| Reflections | Partial: metal and water reflect the sky, not the scene |
| Camera, clipping, sliding feet | Partial: steps match distance; the hero is hidden 1.4 to 1.9% of the time |
| Bloom, grade, tone curve, vignette, dither | Done |
| Temporal anti-aliasing | Not used: 4x multisampling instead |
| Shaders compiled before play | Done: the count stays flat through each film |
| Identical shots every run | Done |
| 60 fps on the phone | **Not measured.** Needs a real iPhone |

## Weight (worst frame, shadow pass included)

| | Triangles before | Triangles after | Draw calls before | Draw calls after |
|---|---|---|---|---|
| Gorge | 1.14M | 0.94M | 291 | 329 |
| Stronghold | 1.27M | 0.93M | 308 | 321 |
| Tree | 1.13M | 0.89M | 449 | 460 |

Triangles fell by 18 to 27%, but draw calls rose by 2 to 13%. Still heavy for a phone. The playable version needs simpler distant scenery and quality tiers.

## What holds the score down

1. Heroes are simple shapes and small on screen.
2. Big rocks and tree crowns still read as large plain facets.
3. Reflections are sky only.
4. Busy backgrounds compete with the hero.
5. There is no playable version yet, so nothing about feel or frame rate has been tested.

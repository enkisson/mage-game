# Elf hunt

A third-person hunting game: an elf, a bow, and giant monsters. This is step 1, the movement and
archery test. The design and the plan are in [docs/DESIGN.md](docs/DESIGN.md). It shares nothing
with the older game in this repository.

```
npm install
npm run dev
```

| Input | Action |
| --- | --- |
| W A S D, mouse | Run and look. Run into a tree to climb it. |
| Shift | Sprint. Off the end of a bough it becomes a leap. |
| Space | Jump, or leap to the glowing ring |
| Hold click | Draw the bow; let go to shoot. In mid-air, time slows. Right click cancels. |
| C | Let go and drop |
| Arrow keys | Look, without a mouse |
| M, Esc | Sound, pause |

| Command | What it does |
| --- | --- |
| `npm test` | Rules of movement, checked without graphics |
| `npm run build` | Type-check and build; also writes the one-file `dist/elf-hunt.html` |
| `node tools/playtest.cjs` | Plays the build with real key and mouse events |
| `node tools/bow-look.cjs <folder> [target] [hold seconds]` | Pictures of one shot, moment by moment, from the game view and from beside the elf |
| `node tools/look.cjs <folder>` | Screenshots of set situations |

Everything solid is a tapered capsule (`src/solids.ts`), so a trunk and a walking giant follow the
same climbing rules (`src/mover.ts`). The giant's skeleton is `src/beast.ts`; its looks are
`src/beast-body.ts`.

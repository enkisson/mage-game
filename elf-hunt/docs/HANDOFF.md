# ElfHunt: everything so far, for starting a new conversation

Written 30 December 2026. Point a new Claude conversation at this file first.
Other notes to read with it: `DESIGN.md` (the whole game), `BOW-DECISIONS.md` and `BOW.md` (the bow) in this folder;
and on the Mac, `Docs/OVERNIGHT.md` (the night's log) plus the `README.md` / `PROGRESS.md` in each folder under
`Assets/Blender/` of the ElfHunt Unreal project.

---

## 1. What the game is (your words)

"I want to make like an elven hunting game. Like you're an elf with a bow and you have to hunt down like larger and
larger targets. It would be like open world, and it would be like kind of like Monster Hunter."

- Three parts to a hunt: hunt for the monster, observe it and learn its weaknesses, then fight it.
- Bow and arrow, plus light magic "because you're an elf, but like light magic, not like slinging fireballs":
  enhance your speed, arrows light on fire, things like that.
- Terrain is a big part. An elf climbs trees for vantage points. The world is "very fantastical and epic":
  sea serpents in the ocean, "amazing, perfect, idyllic beaches", orc strongholds that are "super dark and gloomy",
  mountains with dwarves.
- Orcs, dwarves and elves are civilisations. You don't hunt them, except maybe rogue groups. The focus is hunting
  giant monsters, "almost kind of like Horizon Zero Dawn".
- It is for you and your friends. Third person.
- Closest games: Monster Hunter and Horizon. "I really love like bows and like archery, so I really want that to be
  like a main part of it."
- What you dislike in Horizon: you can't disable enemies' limbs, and the environment is flat, "you just run around".
- "You're an elf, I want you to be fast and fluid, like you're leaping over stuff. I want you to be able to climb
  anything." Not straight rock: that needs specialised gear made from a wall-climbing monster, later on.
- You must be able to disable parts of monsters.
- It should feel hard: "you have to know what you're doing and you have to be locked in". An elf is a little tougher
  than a human, so you survive a couple of hits, but then "you're not doing too good".
- No real healing. Maybe light healing magic unlocked later for small wounds in a break. At the end of a quest line,
  a spell that mends broken bones: end-game material. There are no levels; you study things.
- A few core side quests that feel almost like main story, like God of War's. No fetch quests, unless the quest has a
  cool story, takes you to a unique area you would not otherwise visit, has a unique monster and a unique piece of
  gear. Each side quest must feel unique.
- Monsters respawn on a timer so you can't endlessly hunt the same one: about every 30 minutes a new one spawns,
  after 30 minutes it is an adult, after another 30 an elder, each harder. With one elder there could be two adults
  and four babies in an area. Several monster types per area (an elk, a wolf, and so on).
- Monster designs must be "really unique and cool", each fight unique.
- The one moment you most want: on a flying monster, climb a tree, trap it, jump onto it and take it down from the sky.
- **"The scene from Lord of the Rings where Legolas climbs and kills the giant elephant. That's what I want the game
  to feel like every time you do a fight."**
- You accepted all my recommendations 1 to 32 from the first question round; they are written up in `DESIGN.md`.
- "Ignore the repo. Or maybe we could use some of it, but mainly we're not using the repo."

## 2. The bow (your decisions; they win over research)

Full table in `BOW-DECISIONS.md`. In short:

- Best bows you have used: Horizon Zero Dawn / Forbidden West, Zelda Breath of the Wild / Tears, Monster Hunter bow.
- "The bow shooting is going to be most of the game, so it needs to be amazing."
- Two gears: tap for a snap shot, hold for a heavy shot that staggers a giant.
- True arrows that fly and drop, fair help, honest crosshair, no hidden aim assist.
- Shoot during everything: running, sliding, falling, swinging, hanging, riding.
- Snap shots at full run; a heavy draw slows you.
- Slow time is earned by movement only.
- A few arrow types (about six), each a real tool, swapped mid-draw. Basic arrows endless, special ones scarce.
- Stamina on heavy shots only.
- Skills: two or three arrows at once, perfect release, dodge into a shot, trick shots.
- Up close the bow still works. A dodge keeps your draw.
- Rope arrow does both: ties a monster to the world, and pulls you to it.
- Controls: left button does it all. "yes mouse number keys change arrows": mouse wheel and number keys change
  arrows; right-click only cancels.
- A bow from each monster: same moves, one new trick each, and its element.
- Sound: real wood and string, slightly musical.
- Weak points: precision changes the fight. No arrow-sponge monsters, but long fights.
- Movement style: Legolas, effortless and precise.
- Impact: strong but clean. Feedback from the world plus a tiny crosshair mark, no numbers.
- Camera: two levels (wide for snap shots, tightening for a heavy draw).
- One designed male hero, body rebuilt properly; animation is a mix: licensed motion capture as the base, code on top.
- Hip quiver, not a back quiver.
- Would ruin it: floaty weak shots, laggy stiff controls, menus mid-fight, arrow-sponge monsters.
- Order: a small range first, then the Elderhorn (the elk monster) fighting back.

## 3. Engine and tools (your decisions)

- First a browser prototype (repo `enkisson/mage-game`, folder `elf-hunt/`, branch `claude/modest-turing-0jmkdu`).
  It has the Elderhorn elk monster ("okay the model is good for now") and one bow shot. It is now set aside.
- You asked "could we build this in blender and unreal to make our own 3d models and animations", then:
  **"let's switch to unreal."** The game is now the Unreal project `ElfHunt` on your Mac, in
  `Documents/Unreal Projects/ElfHunt`. You said Unreal 5.5; the installed engine and project file say 5.8
  (`/Users/Shared/Epic Games/UE_5.8`).
- "i have blender on my mac, so blender by script". Blender 5.3 is at `/Applications/Blender.app`.
- You said yes to installing Blender and to opening the Unreal editor in the background for imports and test
  pictures. In practice your Mac's rules blocked opening the editor by script, so nothing has been imported yet.
- Look you want: "photorealistic, realistic shadowing, realistic geometry", "as realistic as possible",
  "like an unreal 5.5 game like black myth wukong, or other games with that level of detail".
- Time zone: US Pacific. You asked for a restart message at 2:32 a.m. if the 5-hour limit ran out; it could not be
  scheduled from that session.

## 4. The character (your decisions, in order)

1. "i want the elf to look like legolas from the new game trailer". Claude won't copy another studio's character, so
   you supplied your own character sheets, which are the target.
2. First sheet: a ranger with dual curved blades and a grappling hook. Second sheet: same ranger with recurve bow and
   hip quiver ("the image is essentially exactly what i want").
3. Overnight brief: "work on only the character and the bow. Maybe just set up like a simple blocky target range to
   shoot arrows at." "get this model for the elf down perfectly." "the starter bow is like fairly detailed and nice."
   "focus on one thing" and you chose **models first**, animation after. "get as many agents as you need."
4. "im tired so i wont do the face right now. just put a cloak over the characters head, and a mask over their face,
   and focus on making the model as photoreal as possible for now. its okay to work for a couple days or even a week
   on this, so if you spend the whole night working on making one thing genuinely perfect, thats okay."
5. "add another agent to help you out refine it until it looks like the sheet."
6. Corrections: **steel plate on BOTH shoulders** ("there's a armor detail panel in the bottom left that shows plate
   on both shoulders") and **"the knee plates are obviously steel too"**.
7. Grappling hook: **"build four prongs"**.
8. Newest (30 Dec): "can you redo the underlying body, it feels wrongly shaped. here are two images. base it off of
   these. create the rig underneath to be a perfect model of the second photo."
   - Image 1, "Clothed hunter gear, full-body turnaround": blond elf, hood down, green hooded capelet with brass
     brooch, studded brown leather jerkin with crossing straps and three front closures, steel plates on both
     shoulders, steel bracers, steel knee plates, olive sleeves and split tunic skirt, dark trousers, tall brown
     boots with leather shin plates, fingerless gloves, belts with pouches, rope and four-prong grappling hook on
     the belt, recurve bow, leather hip quiver. Panels: armour details, grappling hook, recurve bow, forest boots.
   - Image 2, "Base anatomy / rigging model, full-body turnaround": the same elf unclothed in shorts and ankle
     wraps: lean athletic build, wide shoulders, narrow waist, long legs, long blond hair with braids, pointed ears.
     Panels: head and ear, torso, hand and wrist, foot and ankle.
   - Your answers before the rebuild: **neck down only** (head stays a stand-in for now); **reshape the MakeHuman
     body** rather than sculpting from scratch; **stop the clothing work now** and redo clothes on the new body;
     clothes follow **the new clothed sheet, but hood up and masked for now** (fingers covered, no skin).
9. Still open, not yet answered by you: the earlier sheet showed no sash knot or tails, so they were removed and
   only the brooch kept; say if you want them back.

**The sheet images are not in the project.** Please drop them into the ElfHunt `Docs/` folder yourself (the earlier
bow-and-quiver sheet, the new clothed turnaround, the new anatomy turnaround). A new conversation will need them
attached again.

## 5. What exists on the Mac now (paths inside the ElfHunt project)

### Unreal project (code compiles; nobody has pressed Play yet)
- `Source/ElfHunt/Bow/`: `BowComponent` (the two-gear draw and release, ported from the browser prototype),
  `ElfArrow` (arrow that flies, drops, sticks), `RangeTarget` (blocky target that rocks and flares on a gold hit),
  `ElfHUD` (dot and closing ticks).
- `ElfHuntGameMode` spawns targets at 12, 20, 30, 45 and 60 m. `ElfHuntCharacter` has the bow, over-shoulder camera.
- Known gaps: no bow in the hand, no draw animation, no sound, placeholder shapes, far targets may be outside the
  small template level.
- Local git only, two commits. Everything under `Docs/`, `Tools/` and `Assets/` is uncommitted. No GitHub repo.

### Bow set: `Assets/Blender/bow/` (accepted as the starter bow)
- `export/SK_StarterBow.fbx` (26 bones, `Draw` animation), `SM_Arrow.fbx`, `SM_HipQuiver.fbx`, textures in
  `textures/`, pictures `renders/*_c3.png`. The arrow material must be Masked and Two Sided in Unreal.
- Still short of a showpiece: grip lace a little chunky, arrow shaft pale, all detail generated not carved.

### Armour and gear: `Assets/Blender/gear/` (second pass, round 2 exported)
- `pauldron_left`, `pauldron_right`, `knee_plate` (two steel plates), `vambrace`, `belt_set` (sash removed),
  `grappling_hook` (four prongs). FBX in `export/`, textures in `textures/`, pictures `renders/*_p2_*.png`.
  First pass kept in `backup_pass1/`.
- Round 3 is written but not built (the Mac refused that Blender command, and you have not yet said whether to run
  it): real rope on the hook reel, hammered iron, smaller gap behind the knee pad. Steel is still too clean; leather
  shows a bit orange in pictures.
- Sized from the old body's measurements; must be re-fitted to the new body. Not yet placed on the hero.

### Hero version 1: `Assets/Blender/hero/` (superseded; kept as a fallback)

### Hero version 2: `Assets/Blender/hero/v2/` (clothes on the OLD body; stopped mid round 8)
- Last complete export: round 7, `export/SK_Hero_r07.fbx` (also `export/SK_Hero.fbx`), `work_before_r08.blend`.
- `work.blend` is in a mixed round-8 state: the detailed model has the dark sheet palette, straight sleeves, flat
  split skirt, reworked jerkin with straps front and back, open-front capelet with brooch, tall boots, tucked
  trousers; but textures, rig and export for it were never finished. Pictures: `renders/r08d_*.png`, `r08c_*.png`.
- All of this was built on the body you called wrongly shaped, so the garments will be re-draped on the new body.
  The scripts (`20_jerkin.py`, `r08_cut.py`, `r08.py`, `mats.py`, `boots.py`, `gloves.py`, `80_rig.py`) are the
  starting point for that.
- A critic compared round 7 with the earlier sheet. Its main points: darker muted palette (capelet #44503A, sash
  #36402E, jerkin leather #5E4534, straps #4E3A2D, sleeves #6D5A45, skirt #5F4D36, trousers #3A3325, boots #4F3B2D,
  gloves #4F3B2E, steel #7D7F80, brass only on the brooch #B08D45), close straight sleeves, flat heavy skirt to
  mid-thigh with open front split and back vent, straight-sided jerkin with seams, rivet rows and shoulder caps,
  wide straps crossing high with one big buckle, capelet open at the front with a clean stitched hem, firm tall
  boots with shin plate, heel and lugged sole, slim tucked trousers, short gloves, mud at hems.

### Hero version 3: `Assets/Blender/hero/v3/` (the new body; part built, stopped at unanswered prompts)
- Built (by the agent's own account; nobody has looked at the pictures yet): the MakeHuman body reshaped to the
  anatomy sheet, neck down, 1.83 m (`fit.blend`, `fit_sheet.blend`, numbers in `fit_table.md`); a first level of
  muscle detail through round 5 (`detail_sheet.blend`); `body_sheetpose.blend`; and `body.blend` with the 101-bone
  skeleton (Unreal mannequin bone names plus hood, cape and skirt bones) bound. Pictures `renders/r01_*` to `r05_*`.
- Not done: pose tests (scripts written, never run), the FBX export, final named pictures, hand and foot
  close-ups, re-measuring the detailed mesh against the sheet. `PROGRESS.md` and `compare_table.md` were never
  written; read `README.md` there instead.
- To resume, from the v3 folder, with Blender run headless (`-b`):
  `fit_sheet.blend -P 03_detail.py`; `fit.blend -P 04_assemble.py -- sheet`; `fit.blend -P 04_assemble.py -- apose`;
  `body_sheetpose.blend -P render.py -- renders/r06_ front,side,back,q3,torso,backmuscles,legs,legsback,hand,foot 40`;
  `body.blend -P 05_poses.py -- relaxed,bow,crouch,run,overhead,fist 32`.
- `_patch.py` there is a one-off helper and can be deleted. Nothing in `v2/` was changed.
- The free MakeHuman add-on (MPFB) was installed into Blender for this. That is the only change outside the project.

## 6. Next steps, in order

1. Finish and approve the new body in `v3/` against the anatomy sheet.
2. Re-drape and rebuild every garment on it, following the new clothed sheet with hood up, mask on, fingers covered.
3. Re-fit the armour to the new body; build armour round 3; put armour, belt, hook, quiver and bow on the hero.
4. Import into Unreal (needs you in the editor, or a route your Mac allows), build the materials, bow in the hand.
5. Then the shooting animation: draw, anchor, release, reload from the hip quiver.
6. Later: the face, pointed ears and blond braided hair; then hood down as on the sheet.
7. You still need to press Play in Unreal and say how the bow shot feels.

## 7. Permissions on this Mac (what happened)

- Your Mac's Auto mode refused several Blender commands (reason shown only as "Auto-Mode Bypass"). Refusals must
  not be worked around; you approved re-running them and switched out of Auto so they ask you instead.
- You created `.claude/settings.local.json` in the ElfHunt folder with allow rules for headless Blender, file edits
  under `Unreal Projects`, and `cp`, `mkdir`, `ls`. They had not visibly taken effect when this was written. Things
  to try: quit and reopen Claude on the Mac; choose "Accept edits" in the mode dropdown; or run the work in a Claude
  Code session opened on the Mac itself in the ElfHunt folder.
- Agents stall if a prompt is left unanswered for 30 minutes, and everything stops if the Mac signs off.
- Your Mac does not let a cloud session change its Claude settings files.
- Not allowed without asking you: creating a GitHub repo for ElfHunt, pushing anything from it, opening pull requests.

## 8. Things you said about how to work

- Ask every question before starting big pieces of work ("/grillme on everything before you start").
- Use agents freely ("get as many agents as you need", "keep working with your agents").
- "If scores aren't changing that much, start making big changes."
- Focus on one thing and get it genuinely right rather than many things half done.
- Check the sheet carefully before saying what it shows.

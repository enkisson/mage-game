# The bow: what great archery games do, and what ours needs

29 December 2026. Your own answers are in [BOW-DECISIONS.md](BOW-DECISIONS.md). They win wherever they disagree with the research.

## In short

1. **A great bow is a promise and a payoff.** The draw builds tension you can hear and see. The release lets it go. The hit proves it mattered. If any of the three is weak, the bow feels like throwing sticks.
2. **Ours has almost none of that yet.** It aims and it hits, but the draw is one short tone, the elf drops his pose the moment he shoots, and a hit has no freeze.
3. **Build one perfect shot first**, then the elf's new body, then shooting on the move, then skills, special arrows, and a fight worth using them in.

## What is wrong with our bow today

Found by reading the code.

| Fault | What you notice |
| --- | --- |
| A very quick tap (under about 0.09 seconds) fires nothing | The fast shot you asked for sometimes does not happen |
| The elf leaves his shooting pose the moment the arrow goes | No follow-through, so no weight in the release |
| A weak shot breaks a knee exactly as well as a full draw | Holding the draw is hardly worth it |
| A full-draw arrow flies 68 metres a second, a weak one 26 | It takes 1.2 seconds or more to cross 80 metres |
| The arrow is quietly bent to land on the crosshair out to 45 metres | Not the honest arrow you chose |
| The hit has no freeze and only a small thud | Weak impact |
| There is no dodge | You cannot dodge with the draw held |
| Mouse speed drops at once when you draw, and the browser's own mouse smoothing is still on | Aiming can feel slightly off |

## What the best games teach

### Horizon: the sound teaches you to shoot

- Guerrilla's sound team made the string sound "much fatter and bigger" at the right tension than when you fire too soon. Players pull back "until the sound is good", with no instructions on screen. [1][2]
- An arrow bouncing off armour gives a dull thump, so you hear a bad shot. [1]
- They put special care into the arrow's trail and into armour pieces flying off, because a small arrow against a huge machine is otherwise hard to follow. [1]
- Weak points are colour coded: orange for weapons and weak points. Some are hidden on purpose, for example only open while the machine tries to bite you. [3]
- Taking a weapon off a machine removes its attacks. The fight changes because of your aim. [4]
- **What players dislike:** large machines called "massive bullet sponges", constant attacks that toss you around, and a rope weapon that was weakened in the second game. [5]

### Zelda: height buys time

- Aiming in the air slows time, and stamina is what you pay with. [6]
- Bows differ in draw speed. The Great Eagle Bow draws 1.8 times faster, which matters most in the air. [7]
- **For us:** leaping is already the best thing the elf does. Slow time should be its reward and nothing else's, as you chose.

### Monster Hunter: the bow as a dance

- Shots have three charge levels. A charging sidestep keeps the charge, so dodging and attacking are the same movement. Players call it "dash dancing". [8]
- A sidestep made just before a hit lands restores stamina and fills the gauge for special arrows. [8]
- The crosshair glows orange when you stand at the best distance. [8]
- Different shots suit different places: a spread up close, a piercing arrow along the length of the body. [8]
- Capcom's Kaname Fujioka says players should be able to read whether a monster is alarmed, enraged or exhausted, and choose tactics from it. [9]

### The Pathless: never missing is boring

- Giant Squid first built arrows that never missed. They dropped it because it "felt too predictable": for a hit to feel like an achievement, "the player needed to be able to miss". [10]
- They moved the skill into timing, so that shooting works at a full run. They describe the result as "rhythm-game like". [10]
- **For us:** this backs your choice of no aim assist, and of a perfect release as a bonus.

### Other games

| Game | Lesson for us |
| --- | --- |
| **Overwatch, Hanzo** | About 0.75 seconds to full draw. Arrows of 110 metres a second at most, lowered from 125 because long shots became too strong [11] |
| **Apex Legends, Bocek** | A perfect release makes the next draw faster, so good timing becomes a rhythm [12] |
| **Gears of War** | A perfect reload takes 1.8 seconds instead of 3. A botched one takes 4.1. We take the bonus and leave out the punishment [13] |
| **The Last of Us 2** | In third person the string, the arrow's speed and its path can visibly disagree, "diminishing the feel of the entire action" [14] |
| **In Death (VR)** | Rumble that grows as you draw feels like real string tension. We have no rumble, so sound, bow bend and camera must do that job [15] |
| **Kingdom Come** | Heavy sway early on splits players. Many add a crosshair with a mod [16] |
| **Elden Ring** | Slow arrows, low damage and weak feedback make a bow feel bad even in a great game [17] |
| **Shadow of the Colossus** | In the second fight, arrows in the giant's soles make it stumble so that you can climb. The bow opens the way up [18] |
| **Dragon's Dogma 2** | A player guide praises the acrobatic movement and an impact that is "very satisfying" [19] |

### Real archery

- Real arrows bend and wobble as they leave the bow, then straighten in flight. [20]
- Hunting recurve bows shoot at roughly 50 to 69 metres a second. Games go faster, because real speed looks slow on screen. [21]
- An archer writing for PC Gamer asks for quivers on the hip or the bow, arrows that break on stone but can be pulled out of soft things, and arrow types with a real purpose. [22]
- Lars Andersen shoots three arrows in 0.6 seconds by using a lighter bow. That is how a quick snap shot can look believable. [23]

### Impact and long fights

- A 2022 study of action games named three things that most shape how a hit feels: a brief freeze, matching sound, and camera control. Leaving one out can ruin it. [24]
- Common advice for the freeze is 2 to 4 frames for a light hit and 8 to 12 for a heavy one. These are rules of thumb. [25]
- For aiming, there is little to gain once the delay from click to screen is under about 40 thousandths of a second. [26]
- Designers agree that each phase of a boss needs its own reason and new behaviour, not just more health. [27]
- Monster Hunter players mention 10 to 15 minutes as a normal hunt. That is forum opinion, but it fits your 5 to 10 minutes for the Elderhorn. [28]

---

## The list

Numbers are **my starting values**, to be tuned by feel on the range. The list is in build order.

### Step 1. One perfect shot

**Controls**
- [x] **Every click fires.** A tap always gives a snap shot, however short.
- [x] **No waiting.** The arrow leaves within 50 thousandths of a second of letting go. A click made slightly too early is remembered.
- [x] **Raw mouse input** where the browser allows it, and aiming speed that changes smoothly as you draw.

**The draw**
- [x] **Two gears.** Released before 0.25 seconds: a snap shot. Full heavy draw at 0.75 seconds.
- [ ] **Tension you can see.** The bow's limbs bend, the string pulls to the cheek, the shoulders open, the fingers tighten, and the arrow settles. *Partly built: limbs, string, arrow and arm are in. Fingers and shoulders wait for the new body in step 2.*
- [x] **Tension you can hear.** Wood creaks, the string tightens in pitch, breath is held. At full draw, one quiet elven tone.
- [x] **Two camera levels.** Wide for snap shots, then a slow tightening from 0.25 seconds on.
- [x] **Perfect release.** Letting go within 0.15 seconds of reaching full draw gives a brighter sound, a cleaner trail, more stagger and a faster next draw. Missing it costs nothing.

**The release**
- [x] **Follow-through.** The string hand flicks back past the ear, the bow rocks forward, the string shivers, the body holds for a moment, then flows on. You can always interrupt it.
- [x] **A layered release sound:** string snap, low thump of the wood, air. Thin when released early, full at full draw.
- [x] **A small kick** of the camera, never a shake that spoils the next aim.

**The flight**
- [x] **Faster arrows:** about 95 metres a second for a heavy shot, 70 for a snap shot.
- [x] **Honest path.** The arrow starts at the bow, meets the crosshair at 25 metres and is never bent afterwards. Up to 30 metres a heavy shot stays within about 12 centimetres of the crosshair. At 80 metres it lands about 3.4 metres low, so you aim higher.
- [ ] **An arrow you can follow:** it wobbles for a moment, spins, and leaves a thin painted trail. It whistles when it passes close. *Partly built: wobble, spin and trail are in. The whistle is not.*

**The hit**
- [x] **Heavy hits freeze** for about 0.1 seconds, perfect ones slightly longer. Snap shots barely, or not at all.
- [ ] **The spot answers:** bark splinters, fur ripples, sap runs, and that part of the body flinches away from the arrow. *Partly built: dust, sap and the flinch scale with the shot. Fur does not ripple yet.*
- [ ] **Three clear sounds:** flesh or weak point (deep and wet), wood (solid knock), armour (dull thump and the arrow springs off). *Partly built: flesh, weak point, wood, straw and stone each have a sound, and arrows spring off rock. The Elderhorn has no armour yet.*
- [x] **A tiny crosshair tick** for a weak point. No numbers.
- [x] **Power matters.** A heavy shot does what several snap shots do.
- [x] **Arrows stay** in the monster, shaking when they land and moving with it.

**The range**
- [x] A forest clearing with still, swinging and running targets, long shots, and shots from a leap.
- [x] A panel with sliders for all these numbers, so you can tune the feel yourself.

**Built, and waiting for your hands.** Everything ticked is in the game and passes its tests: 13 tests of the bow's rules and a playtest in a real browser that hits every target. Whether it *feels* right is yours to judge, and the sounds have not been heard by anyone yet: they are made in code and I cannot listen. Press T on the range to change any number.

Two things changed from the list while building. The longest target stands at 72 metres, not 80, because that is where the trees open. And the view no longer slides sideways as you draw, because that dragged the crosshair off its mark.

*Done when: shooting a plain wooden target for five minutes is fun, and you do not want to stop.*

### Step 2. The elf's body

- [ ] **Design him:** a named hero with a face, a silhouette and a costume. **Hip quiver** instead of a back quiver, so every reach for an arrow is short and visible.
- [ ] **One sculpted body** with fingers, moving hair and cloak, at the Elderhorn's level.
- [ ] **A standard skeleton** that ready-made motion fits.
- [ ] **Licensed motion for the legs and body.** Best source found: Quaternius's two libraries, 120+ and 130+ movements, free of licence limits (CC0). Part is free to download, the full source version costs money. [29]
- [ ] **All bow moves made by us.** Neither library's page mentions archery. Draw, release, reload and hand poses become a small number of strong key poses, with code filling the motion between them. Overgrowth's acrobatic characters were made that way. [30]
- [ ] **Code on top:** the spine turns to aim, the string hand is always exactly on the string, the feet find the ground.

*Done when: a frozen picture at any moment of the shot looks like a good drawing, and the hand never leaves the string.*

### Step 3. Shooting during everything

- [ ] Snap shots at a full run, with no slowing.
- [ ] A heavy draw drops you to a glide, unless you slide or are in the air.
- [ ] **Its own pose for each:** run in any direction, slide, leap, fall, somersault, land, crouch on a bough, hang by one hand, hang by the legs, ride a moving giant.
- [ ] **Hanging shots:** hang by the legs for a heavy draw, by one hand for a snap shot with the string pulled by the teeth.
- [ ] **Slow time is earned** by leaps, falls, slides and near misses. The bigger the leap, the more you get. It fades in and out smoothly.
- [ ] Balance: the hips absorb the giant's walk while the aim stays steady.

*Done when: you can cross the forest without stopping, hitting targets all the way, and it looks like one movement.*

### Step 4. Skills

- [ ] **Dodge that keeps the draw.** A perfect one earns slow time and gives back stamina.
- [ ] **Stamina** pays for heavy draws, dodges and climbing. Snap shots are free.
- [ ] **Two or three arrows at once:** fanned out up close, or stacked into one spot.
- [ ] **Up close:** a point-blank shot, a shove with the bow, an arrow stabbed in by hand.
- [ ] **Trick shots:** glance off stone, cut a hanging bough or rope, hit an arrow already in the monster to drive it deeper.
- [ ] **No menus.** Number keys or the mouse wheel change the arrow in the middle of a draw, and the hand visibly swaps it.

### Step 5. Special arrows

About six in the whole game. Each must change what you *do*. My proposal:

| Arrow | What it is for |
| --- | --- |
| **Piercing** | Runs deep along the body. Rewards a shot lined up from head to tail |
| **Rope** | Ties a monster to a tree or rock, or pulls you to where it sticks. You can run along the line |
| **Blast** | Rips off armour and breaks trees and rock |
| **Element** | Carries the element of the bow you hold |
| **Singing** | A sound that lures, startles, or turns a head to show its weak side |
| **Root** | Grows where it lands: holds a foot, or makes a hold you can climb |

- [ ] The rope must feel strong. Horizon players were angry when theirs was weakened. [5]
- [ ] Special arrows are gathered and made while moving.

### Step 6. A fight worth the bow

- [ ] **The Elderhorn fights back:** antler sweep, root stomp, charge, and trees thrown down.
- [ ] **Something changes about every minute.** For example: it feeds, then notices you; the root leg breaks; it rages and fells your trees; the heart opens and you climb; it calls and heals its bark; a last stand with one antler gone.
- [ ] **Every broken part takes something away from it and gives something to you:** an attack lost, a way up, a new weak point.
- [ ] **No sponge rule.** If ten good shots change nothing you can see, it is a bug.
- [ ] **Well-aimed heavy shots stop attacks,** but never so often that it cannot fight.
- [ ] **You can read its mood:** alert, angry, tired, limping.
- [ ] 5 to 10 minutes for a first win. Skill makes it shorter.

### Step 7. A bow from each monster

- [ ] Same moves for every bow, plus **one new trick** and **one element**.
- [ ] **Elements you can see working.** Dragon fire melts ice armour open. Against a water monster it only hisses into steam.
- [ ] **A poor match makes a fight longer, never hopeless.** Precision still breaks limbs with any bow.
- [ ] **The Elderhorn's bow:** living wood, with roots growing from heavy arrows. Suggested match: strong against stone and water monsters, weak against fire.

---

## Two things, settled

1. **Changing arrows.** You chose: the mouse wheel and the number keys change arrows. Right-click only lowers the bow.
2. **How strong elements are.** Unless you say otherwise: a noticeable difference, about a third faster or slower, and never a monster that is immune.

## How far to trust this

- I read articles, developer posts, guides and player discussions. I have not played these games.
- Read in full or in the relevant parts: 1, 3, 8, 10, 18, 22, 29. Everything else comes from search summaries of the page linked, so check it before relying on an exact number.
- GameSpot, Kotaku, Gematsu and Icy Veins do not allow automated reading. The Last of Us 2 article is the one I most wanted in full. It is worth opening yourself.
- I found no reliable exact figures for Zelda's draw time or arrow speed.

## Sources

1. [What makes Horizon's bow so satisfying, PlayStation LifeStyle](https://www.playstationlifestyle.net/2018/08/29/horizon-zero-dawn-bow-explained/)
2. [Interview with Guerrilla's audio team, The Sound Architect](https://www.thesoundarchitect.co.uk/horizon-zero-dawn-interview-guerilla-games-audio-team/)
3. [Evolving the machines of Forbidden West, Game Developer](https://www.gamedeveloper.com/game-platforms/evolving-the-machine-creatures-of-horizon-forbidden-west)
4. [How to defeat a Tremortusk, Pro Game Guides](https://progameguides.com/horizon-forbidden-west/how-to-defeat-a-tremortusk-in-horizon-forbidden-west/)
5. Player discussions of Forbidden West: [one](https://teddit.ggc-project.de/r/horizon/comments/t2n962/is_it_just_me_or_is_forbidden_west_a_more/), [two](https://steamcommunity.com/app/2420110/discussions/0/4355617421473808973)
6. [Zelda slow-motion bow, Twinfinite](https://twinfinite.net/guides/zelda-breath-of-the-wild-slow-motion-shoot-bow-how-to/)
7. [Great Eagle Bow, Zelda Wiki](https://zeldawiki.wiki/wiki/Great_Eagle_Bow)
8. [Monster Hunter Wilds bow guide, Game8](https://game8.co/games/Monster-Hunter-Wilds/archives/481399)
9. [Designing and animating monsters, Siliconera](https://www.siliconera.com/challenges-designing-animating-monsters-monster-hunter/)
10. [Archery in The Pathless: Timing, Not Aiming, Giant Squid](https://giantsquidstudios.com/Archery-in-The-Pathless-Timing-Not-Aiming)
11. Hanzo's arrow speed, Blizzard forums: [one](https://us.forums.blizzard.com/en/overwatch/t/hanzo-arrow-speeds-before-and-current/459277), [two](https://us.forums.blizzard.com/en/overwatch/t/can-hanzo-reach-max-projectile-speed-at-75-charge-pls/560947)
12. [Bocek and Deadeye's Tempo, TheGamer](https://www.thegamer.com/apex-legends-bocek-bow-shatter-caps-deadeyes-tempo/)
13. [Active Reload, Gears of War Wiki](https://gearsofwar.fandom.com/wiki/Active_Reload)
14. [How The Last of Us Part 2 solved third-person bows, GameSpot](https://www.gamespot.com/articles/how-the-last-of-us-part-2-solved-the-tricky-problem-of-third-person-bows-and-arrows/1100-6516109/)
15. [In Death review, Road to VR](https://www.roadtovr.com/?p=82117)
16. [Archery mods for Kingdom Come, PC Gamer](https://www.pcgamer.com/uk/this-trio-of-mods-will-make-archery-easier-in-kingdom-come-deliverance)
17. [How a bow should feel, player forum](https://forum.norestforthewicked.com/t/how-a-bow-should-feel/25914)
18. [The art of Shadow of the Colossus, Game Developer](https://www.gamedeveloper.com/design/the-art-of-shadow-of-the-colossus-2-6-gameplay-and-story)
19. [Dragon's Dogma 2: the Archer, GameGrin](https://www.gamegrin.com/articles/dragons-dogma-2-vocations-101-the-archer/)
20. [Why do arrows bend? World Archery](https://worldarchery.org/news/146270/why-do-arrows-bend)
21. Arrow speeds: [Trad Gang forum](https://www.tradgang.com/tgsmf/index.php?topic=51.0), [Omni Calculator](https://www.omnicalculator.com/physics/arrow-speed)
22. [Archery in games is bad: here's how to make it better, PC Gamer](https://www.pcgamer.com/archery-in-games-is-bad-heres-how-to-make-it-better)
23. Lars Andersen: [speed](https://www.medievalists.net/?p=55678), [criticism and his reply](https://dailydot.com/lars-andersen-archery-video-debunked)
24. [What features influence impact feel? arXiv](https://arxiv.org/abs/2208.06155)
25. [How to use hit pause, Bugnet](https://bugnet.io/blog/how-to-use-hit-pause-to-make-impacts-feel-powerful)
26. [Study of delay in first-person aiming, arXiv](https://arxiv.org/pdf/2105.10498)
27. [Boss battle design and structure, Game Developer](https://www.gamedeveloper.com/design/boss-battle-design-and-structure), [game boss design, Game Design Skills](https://gamedesignskills.com/game-design/game-boss-design/)
28. [Time to kill in Monster Hunter Wilds, Steam](https://steamcommunity.com/app/2246340/discussions/0/597391905481841503/)
29. Quaternius: [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), [Library 2](https://quaternius.com/packs/universalanimationlibrary2.html)
30. [An indie approach to procedural animation, David Rosen, GDC 2014](https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach)

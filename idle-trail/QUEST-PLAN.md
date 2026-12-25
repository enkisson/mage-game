# One long quest per world

The owner's choices: one long winding quest per world (about 3 minutes at the top), three worlds, Grandeur and Thrills stay (one pair per world),
Grandeur makes the world bigger and richer, Thrills add big events and make the route longer, several heroes far apart (one per place),
a finished world keeps earning and gives a lasting bonus, everyone starts fresh, one fixed route like a perfect cutscene.

## Worlds and places (in walking order)
1. River Gorge (green valley): harbour > Old Mill > Fallen Watchtower > Crystal Mine > the Gorge > treasure
2. Volcanic Badlands (red canyons, lava, bones): black harbour > Bone Canyon > Lava River > Warg Camp > Goblin Stronghold > treasure
3. Glowing Forest (always dusk): misty shore > Mushroom Heights > Moonwater > Spider Ruins > Giant Tree > treasure
A new quest starts with shore > landmark > treasure. Each new place is bought as a thrill and is slotted in on the way, so the route grows.

## How it is built
- A world is a list of legs (play/worlds.js). Each leg is a stretch of land with its own local coordinates; stretches meet at seams along -z where
  every world has the same height profile, so a new stretch can be slotted in and the rest moves back.
- S.o[w] is the state of world w {tier, lv, thrill, pk}; S.w is the world on show. Only the world on show is in memory.
- A leg's level comes from the world's tier (def.lv = list of tiers); the landmark grows with every tier.
- World thrills are one ordered list; each belongs to a leg. A place exists once its first thrill (its opening) is owned.
- Income is designed as gold per second (economy.js `rate`), and a hero's quest pays rate x time between heroes, so a longer route never earns less.
- One hero per place; heroes leave the ship every `period` seconds.

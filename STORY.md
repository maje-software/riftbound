# The story of RIFTBOUND

What is true in this world, in what order the player finds out, and how everybody talks. Read this before writing a quest
or a line of dialogue. The texts themselves: `src/quests/book/` (quests) and `src/quests/cast/` (people).

## What is true

- **Nine years ago** the Rift opened in a barley field. Edda Voss and Ysolde, best friends, were standing there. Edda's sons
  Tomas and Wil and Ysolde's husband were further down the field and were lost. The two women dragged each other out. Each
  believes she could have saved her family if the other had let go. They haven't spoken since.
- **The Dawnward Legion** (Edda, Dawnhold) wants to close the Rift. Its Ember fires really do push the Rift back.
- **The Veilborn Court** (Ysolde, Veilspire) wants it kept open. Its people write letters to their dead and get answers.
- **Both are being used by Seraphel**, a creature of light behind a breathing door in the far north (the Cleansing Maw, the
  raid). It feeds on the dead of both armies and on the memories of everybody who sits near the Ember, and it forges the
  letters so that the war goes on. It means it when it says that it loves everyone.
- **The real dead** were never behind the Rift. The Hollow Judge turned them away on the road to the Pale Mother.
- **The Deathless March** (far east): 400 years ago a king asked the light that none of his people should ever die. That was
  Seraphel too. They can't stop marching. Sir Evander stands at the end of the March and holds the light back.

There are no Ember Shards, no beacon and no Rift Warden any more. They were the objective of the first version and were
removed on purpose. Don't bring them back.

## What the player finds out

| Chapter (level) | Legion (`dawn1`–`dawn8`) | Court (`veil1`–`veil8`) |
|---|---|---|
| 1 (5) | Clears the road; why Edda fights | Clears the road; the letters from the dead |
| 2 (8) | Varn deserted; his letter warns of a ninth fire | A moth stole the librarian's name and carried it north |
| 3 (12) | Corvin finds bite marks in old cinders; people forget | Ossian finds one handwriting in all letters |
| 4 (16) | Edda keeps it secret, needs a banner to win time | Ysolde keeps it secret, needs a banner to win time |
| 5 (20) | Jory, the Ash Prophet, at the ninth fire | The Hollow Judge; the real dead come home |
| 6 (25) | Password “the barley field”: Sorrel, then Ivo | Password “the two chairs”: Sorrel, then Ivo |
| 7 (32) | The cantor; Corvin remembers his brother Emmerich | The cantor; Wilhelmina learns the name Seraphel |
| 8 (45) | Both armies hold the field, the player enters the raid | The same |

Chapter 6 tells both sides the same facts. If you change one, change the other.

## How people talk

Plain spoken English with contractions. Two to four short pages. Say what happened, where to go and why. The last page of an
`intro` is the task itself, because it is repeated when the player asks again. A page longer than about 320 letters no longer
fits the window.

**Avoid** what made the first version sound artificial: riddles and wise sayings, “It is not X. It is Y.”, three short
fragments in a row, a clever last line on every page, capitals for stress, dramatic pauses, and everybody sounding the same.
Only a few people are funny, and they don't know it.

| Who | Voice |
|---|---|
| Edda | Tired farmer turned commander. Short, practical, gives orders, warm only by accident |
| Ysolde | Duchess. Polite, dry, composed; admits feelings as if they were a small inconvenience |
| Corvin | Fussy scholar, delighted by details, gets distracted |
| The Librarian (Wilhelmina) | 81, formal, precise, unimpressed |
| Ilka · Nocturne | Kind and feeling guilty · a motherly old nun who calls you “dear” |
| Ossian | Humble old man, talks about his wife |
| Sorrel · Ivo | Friendly, chatty diplomat · a working man of few words |
| Dunstan · Osk | Gruff horseman · cheerful old pilgrim |
| Gerda · Vae | Loud and hospitable · short and factual |
| Anselm · Pip · Lark | Children: eager, literal, honest. Anselm has waited for 400 years and never complains |
| The Cow Whisperer, Pierre, the Architect | The jokes. Completely serious about their nonsense |
| Seraphel | Gentle and patient, like a nurse. Never shouts, never threatens |

Use they/them for people whose gender isn't given (Moth, for example). `after` in a person's entry gives them other lines once a
task is done, so that nobody talks about a problem that the player has already solved.

## First Light field notes

Hale keeps a fire burning at Emberwatch so that newcomers survive their first night. Her husband marked his patrol cart with a red feather. When the player mends its signal basket, the north wall answers. The light means someone on the patrol is alive. Hale gives the player her old lantern. Sorrel gives travellers a way to hear both cities before they choose. The people who once tended the old keep now work out of Hearthmere. Their expeditions run alongside the eight chapters.

The [six accounts of the retreat](src/quests/book/patrol.js) can all be true at once. The cart lantern caught a memory of a single night. Its figures cannot be killed or looted. The cook’s boy Kit held the road, the courier stole a map, the smith finished the floodgate key and the wheelwright was framed for signalling the raiders. Two sisters, Bess and Orra, left one letter for their father. A scout named Fen needs a certain rhythm to steady her heart. Hale remembers what the player brought back. The lantern’s light can repeat past events. It gives no answers about the afterlife.

- Nels is owed a tide clock. Above Briarfall, Flint and Orla guard the machinery that keeps the debt unpaid.
- Oren looks for signs of the Rift below ground, in fallen stars and above the clouds. The last trail takes flight.
- Bram keeps the accounts of missing workers around the Blood Altar and the furnace. Amathis waits for an invitation.
- Elira hears the buried god at the Violet Seal. Her patrol follows the disturbances through the Pale Exile and on towards the northern door.
- Mira investigates roots in the Verdant Covenant, the fungal forests and the circle that leads to NULL.

Rook and Linnet are the Hemomancer’s two sworn companions. Their bond belongs to the travelling party. The choice between the two cities still belongs to the player.

## The Southern Reaches

South of the old continent lie the homelands where the other races begin, far from the war and the Rift. Each people has
one camp, one elder and a few things it remembers (the lore stones, in `src/world/southlands.js`). None of them has taken a
side; the elders send their young to Sorrel so that they hear both cities before they choose.

- **Gullrest Isle** (Tidekin, Beaconkeeper Maren at Gullrest Landing): an island in the south-western sea, reached by the
  ferry. Gulls, salt, nets, and a beacon that must not go out. They ring a ship’s bell for every boat that didn’t come home.
- **Ashfall Vale** (Dreadborn, Matron Veshka at Smokehollow): grey ash and old lava south of the Cinder Sea. Nobody else
  wanted the valley. The Kindred are patient, dry and proud of their forge.
- **Cairnmoor** (Stonekin, Cairnwarden Brannoc at Wintercairn): moor, heather and standing stones. One stone on the cairn
  for every winter they outlasted, forty-one so far. They speak little and mean all of it.
- **Thornglade** (Sylvan, Elder Thessaly at the Thorn Circle): old thorn-trees and fireflies. The trees are said to know a
  Sylvan’s step. They take from the top of a plant, never from the root.
- **The Crooked Claw** (neutral, Old Russet at Foxholt): a long hooked peninsula of autumn woods in the south-eastern sea.
  The trappers and storytellers of the Foxholt Lodge welcome travellers. Russet’s father said a giant fox lay down there and never got up.

## ORISON and the Helix Engine

ORISON says the Engine draws heat from the heart of the earth and feeds it into the ley lines beneath the mountains.
One turn in ten powers the cities. The other nine hold a seal beneath the bedrock, where the makers of the Engine
buried the horrors that walked the world before the first sunrise.

For ten thousand years ORISON kept the wheel turning. Nine years ago, when the Rift opened above a barley field,
the Engine missed a beat. Something below learned to knock. ORISON warns the mortals at the foot of the throne
that shutting down the Engine will break every seal. When the machine falls silent, three knocks answer.

## The Second Breach

“I wanted to see the ground.”

The wheel slows. As the first seal cracks, ORISON turns its head toward the sound.

“I can hear them breathing.”

For the first time in ten thousand years, the wheel stands still.

“Forgive me.”

The ninth seal breaks. The lights go out across the continent. Where the shadow road bends toward the throne,
the earth begins to turn in the wheel’s place. Those who see it from the air call it the Unmaking.
No one who has crossed its lip on foot has returned to say what waits below.

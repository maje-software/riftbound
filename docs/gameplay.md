# Combat, characters and progression

[Development context](../DEVELOPMENT_CONTEXT.md) · [World and encounters](world.md) · [Player experience](direction.md)

## Character identity

**Implemented.** [Origins](../src/player/origins.js) combines race, body and class. Human starts at Emberwatch, Sylvan at Thornglade, Dreadborn at Ashfall Vale, Stonekin at Cairnmoor and Tidekin on Gullrest Isle. Racial starting bonuses and homes give the choice weight. Keep class choice distinct from subsequent faction allegiance. Older notes include a sixth race, Vulpin. [Archive migration](../src/save/archive.js) converts that race to Human, corrects baked-in bonuses and retains the Crooked Claw home. Foxholt remains a neutral settlement.

**Approved design.** Each class should make different decisions under pressure. Earlier kits relied too heavily on a generic fifth-slot escape. Shared jump and dash let slot five express the class. Give melee a reason to commit, ranged attacks a visible release, healers useful solo play and opponents a chance to react. Keep the feel of early weapons distinct from developed builds.

| Class and three trees | Implemented identity and ultimate |
| --- | --- |
| Warrior · Arms, Fury, Guardian | Primarily melee. Third Cleave hits around the hero. Earthshatter, a party War Banner and Second Wind into parry/Riposte reward timing. [Charge](../src/player/onslaught.js) requires a reachable foe and prepares a finisher. Earthbreaker stuns and grants a barrier. |
| Necromancer · Death, Legion, Blood | Soulbolt directs minions. Bone Graves controls space, Raise Dead supplies skeletons, Soul Harvest drains and Grave Pact adds a wraith. The Unburied calls champions. |
| Mage · Arcane, Fire, Frost | Fragile artillery. Combine explosive bolts, Deep Freeze and Meteor with a ward and Blink. Astral Collapse detonates expanding stars. |
| Shadowstalker · Assassination, Subtlety, Duelist | Close cuts or thrown knives, smoke, poison, Crimson Recall and five Edges into Death Mark. Midnight Requiem chains strikes and vanishes. |
| Hemomancer · Pulse, Bloodguard, Covenant | Replaced Lightwarden. Sanguine Orb, Crimson Stream, Crimson Shell, Hemorrhagic Bond and Blood Reservoir support Rook, Linnet and party members. Aim, choose portraits or use smart targeting. Blood Eclipse adds healing rain, protection and a final wave. |
| Ranger · Marksmanship, Beast Mastery, Survival | Aimed Shot, Rain of Arrows, Call Wolf, Survival Instinct and Barbed Volley. Keep the companion and aimed release legible together. Storm of Talons combines a wolf with lightning volleys that interact with wet targets. |

Use [class abilities](../src/player/abilities/), [specialisation signatures](../src/player/signatures.js), [ultimates](../src/player/ultimates.js) and [weapon arts](../src/player/armory.js) for their separate actions. V follows the leading tree, U is the class ultimate and X requires a legendary weapon. Preserve the distinction when adding a hotkey, tooltip or action to the network.

## Pace, equipment and compatibility

- **Implemented.** The player found early progression too fast. [Progress](../src/player/progress.js) uses `round(60 + 12L + 0.48L²)` XP to advance. Attack speed gains one percentage point per level after the first, up to 59 points. This limit applies to the speed contribution. Keep gain rates, attack interval and the level ceiling separate when balancing.
- [Talent ranks](../src/player/talents.js) grant one point per level including level one. Each deeper tier requires five more points in that tree. [Tree definitions](../src/player/talentTrees.js) supply the seven tiers. Most points wins the specialisation, with definition order breaking ties. Recompute learned bonuses after spend, refund and restore. Respect dependencies and encounter restrictions.
- **Early rewards.** The first eligible [introductory quest](../src/quests/journey.js) gives a class weapon once. A [road event](../src/encounters/roadwatch.js) can earn Bellkeeper’s Knot and [manual attunement](../src/encounters/frontier.js) earns the Waystone Compass. These give exploration a payoff before high-rarity drops. If the opening feels slow, inspect time to first talent, gear upgrade and meaningful diversion before raising global XP.
- **Approved economy direction.** Start in plain, visibly poor gear. Epic items should be unusual and legendaries genuinely rare. Preserve reasons to explore, fight optional bosses, craft, trade with vendors and collect reputations, faith benefits, titles, mounts and sets. Check actual rewards and source-specific chances before tuning. Historical drop requests are relative feedback.
- **Implemented.** Cloak has its own slot. Two rings and two trinkets share [destination and effect rules](../src/items/loadout.js). Check the alternate slot, set thresholds, class attributes and preview against the committed swap. The two-piece class and four-piece specialisation bonuses can change the comparison. The gold-only direction simplified spending. Preserve gold conversion for old material IDs in [loot](../src/items/loot.js).
- **Ranger correction.** Restrict equipping and weapon crafting to bows, crossbows and guns through [gear](../src/items/gear.js) and [forge](../src/items/forge.js), including authoritative paths. Bows shoot arrows. Crossbows fire stronger bolts at a slower cadence. Guns fire faster bullets. Wind-up, velocity, damage and interval live together in `shots`. Pair changes with pose, sound and visible ammunition. Legacy untyped drops can receive a subtype. `fitRanger` stows an incompatible explicit weapon and promotes a suitable bag item or basic bow, adjusting baked-in stats. Preserve player investments on campaign and visitor restore.
- [Damage meter](../src/ui/meter.js) includes companions and periodic damage over the first-to-last successful hit interval. Keep its measurement window in mind when comparing bursts. It cannot replace a full fight timeline.

### Why older DPS reports differ

[Wayfinder](../WAYFINDER.md) exposed a large early Shadowstalker advantage and poor Warrior uptime. [Crossroads](../CROSSROADS.md) changed repeated ambushes, passive hit stacking, counters and Charge. In those reports, level-one moving-target Shadowstalker DPS fell from 166.9 to 79.7 and Warrior rose from 55.1 to 74.9. At level 40 Warrior still traded mobile uptime for strong pack damage. The scripted 30-second Crossroads trials used starter gear, no spent talents and no incoming attacks, so could not exercise reactive counters. Keep these as historical diagnostics. A new balance decision needs the relevant gear, actual movement, survival and support context.

## Combat corrections and unresolved reports

**Implemented in specific enemy families.** The Lumenfall screenshot clarification (note 13) asked for real close-range hits between cone specials. [Elite AI](../src/enemies/elites.js) gives knight, beast, rider and golem looks a separate timed jab, locks a victim, then checks reach, elevation and invulnerability again at contact. Movement can avoid it. Ordinary creatures have their own attack paths. Avoid assuming every ranged mob received a melee attack or adding unavoidable damage every frame.

**Verified behaviour, unresolved intent.** A screenshot showed the Royal messenger and caravan with friendly health bars. [Road traffic](../src/world/passers.js) supplies no faction side for those travellers. [Muster](../src/encounters/muster.js) needs a side opposed to the party pledge and an unprotected target. [Combat](../src/player/combat.js) excludes friends. This explains a green bar even after pledging. The exact save, location and runtime scene were unavailable.

The requested burning and decapitation exist in limited form. [Elemental state](../src/combat/elements.js) and muster deaths feed a [brief visual effect](../src/render/muster.js). Active fire or scorch selects burning. Some other deaths show the head variant based on position. The queue expires after about 2.15 seconds. There is no general player-triggered execution here. Confirm which travellers should carry allegiance and what the intended trigger is before changing neutrality, quest protection or faction rules. To reproduce, compare a neutral passer with an unprotected enemy of the opposite faction and record the killing effect.

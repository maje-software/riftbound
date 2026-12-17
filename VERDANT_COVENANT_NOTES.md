# Verdant Covenant — multiplayer expansion

Base: Deep Wilds multiplayer. Client/world revision: `verdant-covenant-1`. Use the same build on all peers. No server API changes are required; the relay still transports the host's snapshots and action packets.

## Character origins

The lobby now offers four classes and four races before starting. Origins are locked when the character enters play, included in host campaign saves and synchronized to guests. Existing characters retain their progression; older saves use the default origin when no origin was recorded. All classes use the existing five ability slots and talent trees, with class-specific names, effects, damage, cooldowns and models. Weapon damage and health contribute to spell scaling. Gear appearances use slot-specific silhouettes, a deterministic item-name palette, rarity trim and enchantment highlights; these are procedural variants, not a bespoke hand-painted model for every item.

- Warrior: Cleave, Earthshatter, Warquake, Second Wind, Charge. High vitality/defense, melee cleave and temporary mitigation.
- Necromancer: Soulbolt, Gravebind, Raise Dead, Siphon, Soulwalk. Three attacking spirits during Raise Dead, short lifesteal buff.
- Mage: Arcane Bolt, Frost, Meteor, Renewal, Blink. Area damage and haste, meteor effects, reduced base vitality.
- Shadowstalker: fast ranged blade attacks, smoke, ambush, lifesteal and enhanced teleport. Movement speed and critical bonuses.
- Human: +5 vitality/+2 critical; Sylvan: +4 critical; Dreadborn: +10 vitality/+1 attack; Stonekin: +15 vitality/+5 defense. Distinct skin tones and head shapes.

## Open-world treasure

At most three chests per biome (24 in seed 12345, down from 137); guarded caches and existing world enemies remain. Guards lock rewards on the host until defeated. Guard respawn is 90 seconds; chest rewards remain per player. Retained chests carry original IDs for save migration. Previously removed chest positions no longer exist, but already collected items remain.

## The Verdant Covenant

Entrance in the Drowned Hollow near (5500,4550), shown on the atlas/minimap with an adjacent discoverable waypoint. Press E at the portal. Entry requires level 25; recommended range 25–30 with gear. There are no overworld routes into the disconnected dungeon space. One isolated shared instance per multiplayer room; participants must enter the portal individually. Existing global encounter coordination prevents starting conflicting major encounters while a dungeon is active. The overworld itself remains explorable. The dungeon is replayable once vacated and reset; active runs are not saved. At the entrance or final completed chamber, press E to exit.

Each wing starts on interaction at the marked circle. Clear the trash pack to spawn the boss. Solo base boss health: Thornmaw 2,350, Veyra 3,350, Auralon 5,400; +64% health per additional living dungeon participant at wing activation. Trash counts: 6 / 8 / 10 plus additional phase summons. Root circles, elemental barrages, spreading blooms and guardians change across phases. Personal rewards require living participation within 1,400 units. Rewards include Thornmaw Carapace (Epic chest), Veyra's Elemental Heart (Epic offhand) and Auralon's Elderbranch (Legendary mainhand), as well as coins, materials and XP. Final clear unlocks Heart of the Wild quest progress.

Four original voiced lines for Auralon are bundled in public/assets as MP3 files; generated using offline eSpeak and pitch/echo processing, not a recorded human performance. Subtitles are synchronized via the host event system. Playback quality has not been independently listened to.

## Validation and limitations

- Node syntax checks on modified source.
- Browser tests with actual HTML/CSS and in-memory concatenated modules (Chromium): all four classes' basic attacks and third abilities, class/race creation, 24 chests / 84 guards for tested seed, chest lock then unlock, level gate, sequential dungeon trash and boss progression, equipment rewards, deterministic world generation.
- Simulated host/guest packets tested guest class selection, portal entry, rejection of cross-region movement, synchronized dungeon snapshots, guest-only rewards and portal exit. Two clients did not use a live relay.
- (Since replaced by `tests/covenant.mjs`.) Optional diagnostics: `python tests/origins-inmemory.py` and `python tests/origins-multiplayer-inmemory.py` require Python Playwright and `/usr/bin/chromium`. These use test-only direct state injection and forced enemy deaths; they are not complete fight playthroughs.
- Updated Deep Wilds smoke test expectations for chest/waypoint/quest counts and guarded caches. Full npm/Vite production build, relay integration suite, sustained FPS, real encounter balance and existing golden replay baseline have not been verified in this environment. Golden replays may need reviewed regeneration for deliberate combat and world changes. No claim of production readiness.
- Existing talent tree framework is reused, not four wholly separate talent trees; procedural gear art is shared across items with variations. One dungeon run per room, not independent concurrent groups within the same room. Guest persistent accounts remain outside scope.

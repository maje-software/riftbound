# Heroes in motion

[Development context](../DEVELOPMENT_CONTEXT.md) · [Opening playtest](world-playtest.md) · [Verification](../TESTING.md)

## Where to look

Walk east through Emberwatch while aiming west. Turn toward the mountains, aim across a shoulder, then turn south while running. Repeat in starting gear and with a closed helmet. Previously the feet travelled while planted, the hero looked straight out of the screen during side aim and the whole helmet reversed near 33 degrees north of the horizontal. A Ranger's string could pass over an eye.

The [leg solver](../src/render/kinematics.js) now holds the planted foot against steady ground travel, then returns it along a curve. [Shoulders and carried gear](../src/render/hero.js) turn around the torso. The eyes, ears, hair and [helmet panels](../src/render/headTurn.js) change angle separately. Shields stay on the outside arm. The bow and chalice can pass behind the cheek. The [field clothes](../src/render/roadKit.js) distinguish the six classes before the first drop, from the Warrior's frayed standard to the Mage's split cuffs. Keep the same equipment fields for old saves, merchants, portraits and remote players. These are presentation changes. Weapons still use their existing grip, attack and simulation events.

## Left and right profiles

At full horizontal aim, [the head](../src/render/ancestry.js) shows the near eye and cheek. Hair covers the far cheek and follows the nape as the head turns back. The brow, horns and braid turn with it. Compare both directions, diagonals and the front pose across all five ancestries. Inspect bare heads, an open cowl and a closed crown. These are drawing changes only. The pose, aim and hit geometry stay the same.

## What was checked

Local Chromium on a working copy based on `f625d9a`. Before refers to the pending campaign and treasure changes just before the hero work. Fixtures below are automated. A visual inspection is separate from the numerical checks.

- **Walking.** Six 56-tick keyboard paths in Emberwatch with staged starting points and aim. All 336 samples matched on position, height and leg phase. In the same settled right-foot contact intervals the projected anchor moved 5.00 → 0.007 world units east, 7.58 → 0.0003 north and 7.38 → 0.007 northeast while looking west. These are anchor distances on flat terrain. [Grounded hero stride](../tests/ground-gait.mjs) covers 60 flat paths across five ancestries and both bodies. Peak slip was 0.0033 world units rounded up. Slowing, abrupt turns and edges can still shorten the contact.
- **Combat.** Seed 12345, normal gameplay zoom, new human Warrior. Fourteen seconds at 60 ticks per second, sampled every two ticks. Turning, running, four primary casts including a northward finisher, jumping, landing, dodging and hit reaction matched on all 420 samples for position, aim, phase, HP and action cues. The casts targeted open ground and the incoming hit was staged. This checks animation timing. It does not measure weapon collision.
- **Outfits.** Compared 108 pairs of stills across six human classes, actual starter gear and debug-equipped sets, nine poses each. [Turning](../tests/turning.mjs) sweeps the right half of a circle in one-degree steps at a fixed clock. [Living rig](../tests/living-rig.mjs) covered 615 poses, 60 heroes, five wing variants and 11 mounts. The cape can cover a rear boot, and changing handed projection at the vertical axis is a separate case from a one-sided turn.
- **Co-op.** A Warrior and Ranger on two local browsers joined through the relay with 34 ms delay and 9 ms jitter per link. Staged positions and equipment, ordinary movement and primary inputs. Both observers received the other player's appearance, saw the switch to full gear and a directional attack, then returned to idle. The Warrior's helmet obscured Nels Reed and the Ranger's name overlapped the trader sign. [Town signs](../src/render/nameplates.js) now reserve space for nearby heroes and move the entire quest mark with its speaker. [Crowd check](../tests/town-labels.mjs) stacks three teammates over Hale, checks the sign and all three names, then exercises offscreen, edge, raised ground, alternate camera and return cases. Other scenes retain their own camera and label ordering.

## Cost of four moving heroes

Seed 12345, Chromium 156, 1280 × 720 high quality, full terrain, software Canvas2D, local slots. Sylvan Ranger in starting gear, Stonekin Warrior in Unburnt, Dreadborn Shadowstalker in Hollow and Tidekin Mage in Abyss. All move with staggered inputs and receive cast cues. This is a render profile without network transport or combat damage.

Separate runs were noisy. The old full scene alone varied from 55 to 96 ms median including the tick. For a closer comparison, the same page loaded the old and revised drawing modules together. It alternated the order of the two paints on each paired sample, with one shared simulation tick and a forced pixel readback after each paint. The isolated pass cycles through the first 24 moving poses on a separate canvas. The scene pass requires four actual hero paints each time. Times are milliseconds and exclude the update.

| Sample | Pairs | Before p50 / p95 / p99 | Revised p50 / p95 / p99 | Median paired change |
| --- | ---: | ---: | ---: | ---: |
| Four heroes with readback | 384 | 13.9 / 22.7 / 43.6 | 14.9 / 24.7 / 38.3 | +0.7 |
| Scene with readback | 128 | 94.1 / 138.6 / 206.8 | 95.8 / 132.2 / 146.7 | +1.7 |
| Hero calls within scene, before readback | 128 | 4.4 / 9.9 / 14.6 | 4.7 / 10.3 / 12.1 | +0.3 |

The revised art costs about 6% more in the isolated paired median ratio. The scene result depends on draw order. Its mean paired difference was −0.19 ms. No conclusion about tail improvement or device frame rate follows from this run. The surface camera skips distant grounded teammates after handling moored boats, with a 480-unit margin and exceptions for airborne actors and descents. This does not help when all four heroes are in view. Next measure actual frame pacing on hardware and investigate repeated drawing during partial turns. Check other camera paths, busy areas and combat separately.

## Verification checkpoint

The focused wardrobe and save check passed. [Heraldry](../tests/heraldry.mjs) passed 240 views and 120 pairs. A separate check of the Crown of the Unburnt and the Cow Mask caught the same gem being painted twice on a partial turn. The socket now follows the helmet once and the final visor sliver tucks inside the casing. Rechecked the turning sweep, catalogue portraits and all 108 gallery pairs. The paired timings above precede the final adjustment to the helmet projection.

The two-client repeat showed both signs clear of the visiting player during attacks. Stacked names can still change rows as players cross, and the protected area around a hero is an estimate. The structure check passed with 706 modules and an unchanged largest cycle of 88. The production build passed with a 3,315 kB entry chunk, 1,410 kB gzipped. The existing size warning remains. No full-suite, public server or physical-device run for this checkpoint.

## Simultaneous casts beyond Emberwatch

On the working copy after `eed3f9d`, [the animation receiver](../src/render/performance.js) keeps the last confirmed skill alongside a new primary attack. Originally a held attack could erase the skill on the very tick it began. [The body](../src/render/gesture.js) leads with the skill for 80 ms, then blends into the active swing by 170 ms. Both clocks keep running. Facing, weapon flashes and the bow’s release use the basic attack. The [class effect](../src/render/afterglow.js) finishes on its own clock. A newer skill takes precedence. Teleports and death clear stale poses.

**Matched run.** Six new Human heroes, 1280 × 720, seed 12345, starter gear. Ultimate training was unlocked for the check and practice targets were placed at the entrance. Hold east and use the ultimate in the same simulation step. Across frames 0–60 for all six classes, all 366 paired samples agreed on position, facing, HP, Ember, cooldowns, per-target damage totals, projectile data and cue names and timing. Previously all six lost the skill pose. Now the body returns to the primary by frame 11 and every class retains the ultimate effect for 54 frames. The Ranger bow state agreed throughout. The eastward stills predate the separate straight-south angle correction. [Cast priority](../tests/cast-priority.mjs) exercises that correction, all six classes, three Ranger releases, a later skill, death and teleport. See [input and hit checks](beyond-the-gate.md#combat-inputs-and-contact).

**Cost of retaining the skill.** A local Chromium comparison loaded the three pose and effect modules from `eed3f9d` and the revised versions in the same page. Each batch advanced four heroes through three 60-frame cast cycles, rotating the six classes and alternating which code ran first. Each run discarded four warm-up pairs and took the median of 20 paired differences. The time covers pose resolution and drawing the spell effects on a 256 × 256 software canvas, including a pixel read per cycle. It excludes hero sprites, the game scene and display presentation.

| Input for all four heroes | Added ms per frame, first run | Repeat |
| --- | ---: | ---: |
| Primary only | −0.005 | +0.003 |
| Ultimate and primary together | +0.183 | +0.198 |

The extra cost buys four simultaneous spell effects which were previously dropped. The small change in basic-only work varied in sign. Other browser tests shared the machine, so these isolated times do not establish a frame rate on player hardware.

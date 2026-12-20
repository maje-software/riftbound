# Riftbound · Wildfire

**Start with the Lab for the melee trial.** Open the Lab HTML in a desktop browser. Pick Warrior, choose your race, accept the appearance and enter. Press **F6** on the river crossing to place practice knights. With clear ground you get one in front, one behind and one farther away. Face right, hold the left mouse button for three attacks, then let go. The first two hit the front target. The third should clip the one behind you too, leaving the distant shield untouched. Walk over to it or use **5** to close the gap.

Each knight displays cumulative damage. Press **Y** for the damage meter. Press **F6** again to clear the targets. **F7** visits the terrain stops and **F8** switches on the elevation overlay. Targets stay put, have no attacks, give no loot and cannot die, so try executes against living enemies. The Lab has its own save. Practice and the terrain shortcuts are available only in the solo Lab release.

## In a campaign

Open the Solo HTML for an offline campaign. For multiplayer, extract the Online ZIP and follow START-HERE.txt. Run the same Wildfire revision on all computers. Back up an existing campaign from Options before changing builds. If the browser treats the new HTML as a different site, use Export Save in the old file and Import Save in the new one.

* **Warrior** chains two forward cuts into a 360° smash at 174% attack damage. Leave less than three seconds between swings. Connecting with the smash restores 6 Ember and staggers ordinary enemies. Shatter hits the first two patches of ground ahead. Second Wind gives you room to recover without scattering the pack. War Banner rewards holding ground. Charge closes gaps. Earthbreaker and Legendary weapon arts retain their wider reach.
* **Shadowstalker** can attack up close with two cuts or throw a fan of three knives at range. Open with Smoke Bomb, get close and strike for three Edges. A second twin strike fills the gauge. Fan of Knives poisons enemies, making the next twin cut and Crimson Recall stronger. Death Mark spends up to five Edges, executes harder below 35% health and resets Smoke Bomb on a kill. Edges expire after ten seconds. An empty Death Mark costs nothing.
* **Ranger** draws and releases a visible arrow. Landing the shot directs the wolf. Casting Call Wolf again refreshes the pack in place and grants 50% faster movement and attacks for four seconds. The Second Wolf talent calls both companions on the first cast.
* Press **C** for equipment, **B** for the bag and **P** for the spellbook. The character panel starts at the head and neck, with main hand and off hand below the hero. Rebind controls in Options.

## Cut a path

Aim at a trunk, crate, cask or clay urn. The hover plate shows durability. Use your primary attack to break it. Axes cut wood faster. Warrior smashes and ground effects can break several objects together. Ranged attacks can target an object without making every tree intercept unrelated shots.

Press **I** near a wooden object to ignite it. Meteor can light several at once. A tree burns for 3.2 seconds, then drops and opens a route. Wooden supplies burn for 1.6 seconds. Clay needs a hit. Fire stays on affected objects. It does not jump across a forest or damage nearby players. Painted background foliage and buildings are scenery. Broken props give no farmable currency or experience.

Trees regrow after 210 seconds when the site is clear, supplies after 95 seconds. Damaged objects recover after 25 seconds without a hit. The host controls destruction and collision, including regrowth delays when the spot is occupied. In-progress burns and fallen trees survive a campaign reload.

## Sound and motion

All six heroes have new poses, cast gestures and equipment animation. There are different strides for mounts and creatures, enemy wind-ups, impact sparks, critical hit accents, surface footsteps and projectile trails. The camera impulse decays with elapsed time. Disable screen shake in Options if desired. Weapon and impact sounds are synthesised locally through the effects mixer.

The separate 25-second preview shows Warrior in Briarfall, Shadowstalker in Pale Exile from 7.1 seconds and Ranger with fire and a wolf from 15 seconds. Enemy positions and health were staged in the test harness. The recording uses live gameplay frames and audio rendered from the combat event log with an ambience mix. The equipment screenshot shows a geared Ranger.

The separate sound reel plays sword, axe, hammer, knives, bow, staff, skull and chalice at 2.3-second intervals, followed by Legendary arts and destruction.

## Source and hosting

The patch is based on maje-software/riftbound main at a1be311dcec443f1dad4ae65f8dba0cf9341612d. From a clean checkout at that revision, run `git apply --check Riftbound-Wildfire.patch`, then `git apply Riftbound-Wildfire.patch`. The Online ZIP already includes the source, standalone files, production client and server. Its music is compressed for packaging. The patch preserves the original source recordings.

Use Node.js 22.12 or newer. Run `npm ci`, `npm test`, `npm run release:lab` and `npm run release` to check and rebuild from source. Browser tests need a local Chromium-based browser. See DEPLOY.md for internet hosting. The room revision is wildfire-1.

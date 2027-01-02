// The guide (H): what the currencies are for, the factions, the gods, mounts, shops, rare beasts, the raid, the keys.
import { learned, requirement } from '../player/training.js';
import { bossTactics, fieldTactics } from './counterplay.js';
import { ULTIMATE_CD, ultimates } from '../player/ultimates.js';
import { CLASS_DEFS } from '../player/classes.js';
import { keyHtml as key, touchControls } from './bindings.js';
const keys = (ids) => ids.map(key).join(' · ');
import { blessings } from '../encounters/boons.js';
import { lootState, state, player } from '../core/state.js';
import { rareTypes, roams } from '../enemies/rares.js';
import { ROSTER } from '../enemies/roster.js';
import { VENDORS } from '../items/vendors.js';
import { FAITHS, FAITH_RANKS, faithOf, faithRank, graceReadyIn, likesText } from '../player/faith.js';
import { HOME_FACTIONS as STANDING, standing } from '../player/standing.js';
import { goldPrice } from '../items/loot.js';
import { inCity } from '../world/city.js';
import { districtAt, districts } from '../world/relief.js';
const districtName = (id) => districts.find((o) => o.id === id)?.name || id;
import { regionAt, regions } from '../world/regions.js';
import { MOUNTS, stable } from '../player/mounts.js';
import { progress } from '../player/progress.js';
import { rankOf, serviceOf } from '../player/service.js';
import { BOOK, story, isActive, ready, stepOf } from '../quests/journey.js';
import { people, secrets, personById } from '../quests/people.js';
import { dispatchBoard } from './dispatches.js';
import { FACTIONS } from '../world/front.js';
import { campaignHome } from '../world/homelands.js';
import { practiceKnight } from '../world/practice.js';
import { skillCard } from './spellbook.js';
import { basics, powers } from './combatHelp.js';
// What the farrier asks for a mount, for those he sells.
const stablePrice = (id) => {
  const ware = VENDORS.stable.wares.find((w) => w.art === id);
  return ware ? ` · ${goldPrice(ware.cost)} gold` : '';
};
// A homeland: its region of the Southern Reaches, and the camp where its people live.
const homeName = (id) => `${regions.find((r) => r.id === id)?.name || id} · ${districtName(id)}`;

// Where a person stands, in words: their city, Hearthmere, their district or region.
const placeOf = (p) =>
  p.side
    ? p.side === 'sun'
      ? 'Highcrown'
      : 'Lumenfall'
    : inCity(p.x, p.y)
      ? 'Hearthmere'
      : districtAt(p.x, p.y)?.name || regionAt(p.x, p.y).name;
const sellers = (v) =>
  people
    .filter((p) => p.vendor === v && !p.secret)
    .map((p) => `${p.name}, ${placeOf(p)}`)
    .join(' · ') || 'someone hidden';
const article = (title, text, extra = '') => `<article><div><b>${title}</b><p>${text}</p></div>${extra}</article>`;
// A returning hero may still be on a Southern Reaches route. Use that camp's quest and their actual bindings.
function firstSteps() {
  const home = campaignHome();
  const quest = BOOK.find((q) => q.prologue && (q.homeland || 'ember') === home);
  const giver = personById(quest.giver).name;
  const id = player.classId || 'warrior';
  const job = CLASS_DEFS[id];
  const touch = touchControls();
  const walk = touch ? 'Use the arrows' : 'Use ' + keys(['w', 'a', 's', 'd']);
  const interact = touch ? 'E' : key('e');
  const attack = touch
    ? 'Hold a target to aim. Hold ATTACK to strike in the direction you walk.'
    : `Hold ${key('mouse0') === 'LMB' ? 'the left mouse button' : key('mouse0')} or ${key('j')} to keep attacking. Move the pointer to aim.`;
  const dodge = touch ? 'Dash' : key('shift');
  const second = skillCard(job, 1).name;
  const objective = ready(quest)
    ? `Return to ${giver} and press ${interact} to claim your reward.`
    : isActive(quest)
      ? `${stepOf(quest).text}. Open Quests to track your progress.`
      : `Press ${interact} beside ${giver} at the fire and accept the quest. Each friend accepts separately.`;
  const beyond = story().done[quest.id] || progress().firstFlight?.left;
  const practice =
    home === 'ember' && !progress().firstFlight?.left && practiceKnight()
      ? ' Practise on the straw knight’s red shield by the fire. It won’t hit back or count as a kill.'
      : '';
  const jobStep = story().on.ember2?.step;
  const wood =
    jobStep === 0
      ? `Open Build (${touch ? 'Build' : key('7')}) and choose Gather. Hold on a tree trunk until it falls. Each friend must fell a tree. The timber goes into shared stores. Keep the dry kindling for the patrol cart.`
      : jobStep === 1
        ? `Leave Build. Look for a red feather on a broken cart east of the fire. Press ${interact} beside it to repair the signal fire.`
        : 'The north wall answered. Return to Warden Hale to claim your trinket.';
  return (
    (jobStep !== undefined ? article('Dry Wood · ' + ['Cut kindling', 'Repair the cart', 'Tell Hale'][jobStep], wood) : '') +
    (beyond
      ? article(
          'Track a quest',
          `Select a task in Quests (${key('q')}) and track it. Open the atlas (${key('m')}) to see the route.`,
        )
      : article('Your first quest · ' + quest.title, `${walk} to move. ${objective}`)) +
    article('Free attack · ' + job.names[0], `${attack} ${basics[id]}${practice}`) +
    article(
      'Ember · ' + second,
      (learned(1) ? '' : requirement(1) + ' to learn ' + second + '. ') +
        `${touch ? 'Tap ' + second : 'Press ' + key('2')} when ready. ${powers[id]} Abilities spend Ember from the blue bar. It refills on its own. Wait for the countdown on the icon before using it again.`,
    ) +
    article(
      'Dodge and recover',
      `Move out of warning circles or press ${dodge} while moving to dash. Return to the fire to heal between fights.`,
    )
  );
}
const PAGES = {
  basics: [
    'Basics',
    () =>
      firstSteps() +
      article(
        'First Flight',
        `Follow Lark’s sparks or leave through the winged Dawn Gate whenever you like. Skip a step, mute her or skip the guide entirely. Resume inside the walls. Light three lanterns with ${key('e')} for a necklace, then use the last lantern again to face Corven. Crossing the gate ends the trials for this hero and opens the road to Hearthmere.`,
      ) +
      article(
        'Gather and build',
        `Press ${key('7')} to show your tools. Hold ${key('mouse0')} on trees, crates or rocks with Gather. Mine also digs into the earth. Hover over ground to see buried ore. At six harvests you gain extra materials. Apprentice miners see ore deposits nearby. Drag across adjacent squares to lay floors and walls. Use Salvage for a full material refund. ${key('mouse2')} or ${key('7')} returns to combat. Everyone in the world draws from the same stores. The host saves your changes.`,
      ) +
      article(
        'Light a Hearth',
        'After Dry Wood, open Build in Emberwatch. Choose Terrain → Mine. Hold on the gold mark to dig one layer at a time. Stone starts on the second layer. Iron and crystal train Mining. Level fills the pit with Earth, one layer at a time. Ore stays mined. Choose Shelter → Hearth and spend 4 timber and 3 stone. Anyone nearby can heal between fights.',
      ) +
      article(
        'Build a home',
        `Lay planks across a river or chasm from the bank. Stairs climb steep banks. Use ${key('e')} at a door, rest at a hearth, and place a banner to mark your home on the map. Build a workbench and choose Tools nearby to upgrade everyone's kit. A forge lets you work on gear with ${key('f')} when safe.`,
      ) +
      article(
        'Set a home camp',
        `On the surface, place a Banner and build a Hearth and Workbench within three squares of it. Use ${key('e')} by the banner when safe. Each hero chooses their own home, even in a shared camp. Open the atlas with ${key('m')} to return. On the surface, your camp also counts as a nearby checkpoint. Dismantling any of the three pieces suspends it until repaired.`,
      ) +
      article(
        'Grow a town',
        `Choose Town under ${key('7')}. Build a cottage or stone lodge on a clear four-by-four plot, or enclose 4–64 floored squares with walls and a door. Roof the interior and add one bed and a lantern or hearth. Click a trade to invite that specialist, or leave it on Auto. Press ${key('e')} by their bed or on the doorstep to trade.`,
      ) +
      article(
        'Town bells and shared chests',
        `Place a bell within 18 squares of the beds. Residents deliver supplies every 90 seconds. Two homes unlock a forge near the bell, three open travel to other towns, and four distinct trades double deliveries and halve local prices. Use ${key('e')} by a chest to share gear and supplies. Shift-click to move one from a stack. Only empty chests can be salvaged.`,
      ) +
      article(
        'Dig a mine',
        `Dig the same square four times. Place a shaft with 6 Timber and 2 Iron, then use ${key('e')} to descend or return outside combat. Carve sideways through the dark rock of the Underroads. Try a lantern and bring some planks for pits. Backfill with Raise or restore the old height with Level. Mined seams stay depleted.`,
      ) +
      article(
        'Find a destination',
        'Open the atlas with ' +
          key('m') +
          '. Click the minimap to scout, press ' +
          key(' ') +
          ' to return or ' +
          key('reveal') +
          ' to temporarily see the land. Use Find a landmark to pin a route. Shift + left click on either map is a debug teleport.',
      ) +
      article(
        'Hunt together',
        'Stay close to share experience. Hit or slow a foe, draw its attack, or shield or heal a friend in the fight. Each hero accepts their own quests. The finishing blow still earns the kill for Ember Rush.',
      ) +
      article(
        'Ember Rush',
        'Defeat three enemies with less than six seconds between kills. Golden sparks track the chain. When the wings ignite, cast a secondary ability within six seconds. It costs no Ember and recovers in half the usual time.',
      ) +
      article(
        'The western road',
        `Follow the trail to Hearthmere and meet Sorrel to unlock travel to both capitals. Nels Reed has work on the coast and in Briarfall, including the Lantern Warren and Cinderclock Works. Press ${key('q')} to track a quest, then ${key('m')} to see its targets.`,
      ) +
      article(
        'Talents · ' + key('t'),
        'You start with one point and earn one per level. Your class has three trees, one for each spec. A tree opens a new row for every 5 points you put in it, and its last talent needs 30. Talents improve your abilities, give each ability one of two final branches, or make you tougher, faster and deadlier. The tree with the most points determines your specialisation ability. Ties favour the leftmost tree. Outside combat, right-click a talent to refund one rank or reset all three trees for free. Keep enough points in earlier rows to unlock your remaining talents.',
      ) +
      article(
        'Spellbook · ' + key('p'),
        'See each spell, its cost and recovery time. Use ' +
          key('y') +
          ' to toggle party damage. For gear, green numbers show gains and red numbers show losses after talents and set bonuses. Critical chance and haste cap at 65%.',
      ) +
      article(
        'Swing speed and effects',
        'Your primary attack gets 1% faster per level after the first, up to level 60. Haste and talents stack with this. Check your character sheet for the actual time per attack. Hover over the effects beneath your portrait to read their strength and duration.',
      ) +
      article(
        'Class gear',
        'Warriors favour strength. Agility suits rangers and shadowstalkers. Mages and necromancers use intellect. Hemomancers favour spirit. Each point of the primary stat adds 1% damage. Spirit adds 2% healing. Haste and crit cap at 65%, lifesteal at 25% and equipment reduction at 75%.',
      ) +
      article(
        'Weapon hands',
        'Select a hand on your character sheet to see what fits. Shift-click in the bag for the alternate hand. Right-click the off hand to stow its item. Two-handed weapons return that item to your bag and occupy both hands.',
      ) +
      article(
        'Fighting styles',
        'Warriors can pair swords and axes, carry a shield or use a heavy weapon for 20% stronger Cleave finishers. Shadowstalkers can mix swords and daggers in either hand, or wield a two-handed set sword. Rangers carry ranged weapons and quivers. Mages, Necromancers and Hemomancers can pair a rod, skull or chalice respectively with a focus, or wield a two-handed staff.',
      ) +
      article(
        'Two-handed set weapons',
        'Collect both hand pieces of a set, then open Weapons at the forge. For 100 gold you can make its two-handed variant and keep the originals. It counts as two pieces toward every bonus, including the full 13-piece effect.',
      ) +
      article(
        'Heroes and equipment',
        `Warriors can press ${key('5')} to rush the nearest reachable enemy. Open ${key('c')} and select Turn to inspect your cloak. Right-click the slot to take it off. Right-click a talent in ${key('t')} to refund one rank outside combat.`,
      ) +
      article(
        'Cloaks · ' + key('c'),
        'Select Turn to inspect the back of your hero. Select any slot to see matching gear in your bag. Right-click a cloak, ring or trinket to take it off. Smiths sell a blue Stormwatch Cloak.',
      ) +
      article(
        'Legendary arts · ' + key('x'),
        'Only a Legendary main hand unlocks an extra attack for 14 Ember. The Belfry keeper has a 3% chance to drop the Bell of the Drowned. Your twentieth victory guarantees it.',
      ) +
      article(
        'Jumping and flight',
        `Tap ${key(' ')} to jump. Rangers and Shadowstalkers can flip forward on a running jump. Tap twice to dash, or press ${key('shift')} while moving. With wings, hold ${key(' ')} to stay aloft. You can aim at the ground and cast in flight. Enemies can return fire for five seconds after a cast, even at cruising height. If you let go above a pit, make for the nearest bank before you drop.`,
      ) +
      article(
        'In the greenwood',
        'Step out of the orange arc before the edges meet. Wolves circle in packs and take turns rushing you. Watch for eyes in the brush near a bandit crew. A wounded bandit can sound a horn and bring others into the fight.',
      ) +
      article(
        'Red Sash Hold',
        'Look for the gold crown on the map, usually east-northeast of Emberwatch. Climb the south stairs to face Sami the Filthy Throat. Ragebait forces you to run at him for three seconds and calls nearby bandits. His green cloud deals damage every second. Clear his guards first and run out as soon as the taunt ends.',
      ) +
      article(
        'Fighting on slopes',
        'Hover over an enemy to see the distance, the difference in height and whether terrain cuts off your shot. Move onto the shoulder of a ridge to fire over it. The minimap shows ground height unless you have a pin. Steep shots use more range. To fight in melee across a drop, get within 3.2 metres of the other fighter’s height. Keep healers on your side of the crest.',
      ) +
      article(
        'Felling trees and breaking supplies',
        `Target a trunk, crate, cask or urn and hold your primary attack. Axes cut deeper. Press ${key('i')} near wood to set it alight, or use a Meteor. Clay must be smashed. The path opens when a tree falls. Stumps regrow in three and a half minutes if the ground is clear.`,
      ) +
      article(
        'After sunset',
        'Read the time on the minimap. From 19:30 until 06:00, some prowlers and stalkers sleep until you approach or hurt them. Look for Bram’s night market, the lantern thieves at the alarm bell and Nightglass on a moonlit hunt. The host sets the length of a day in Options. A day normally lasts one hour.',
      ),
  ],
  shattering: [
    'Shattering',
    () =>
      article(
        'Follow a world event',
        'A signal appears under your campaign objective on the main continent. Click it to track the event. The opening countdown gives you 18 seconds to get moving. You can join until the event ends. Stay near the fighting to earn gold and experience. Pick up first-victory gear from the ground.',
      ) +
      article(
        'The Broken Seal',
        'The seal breaks at most once every 45 minutes. Intercept the spirits streaming from the tear. Each one that reaches a seal takes a quarter of its strength. Keep one of the three seals alive through four waves to earn the Last Keeper’s Signet.',
      ) +
      article(
        'Cinderwake',
        'Stand inside a vent for 2.4 seconds to cool it. You can step out to dodge a blast and come back. Ashbound spirits undo some of your progress if they reach the vent. Cool all three to earn the Cinderwake Bell.',
      ) +
      article(
        'Orun, the Stormbreaker',
        'Bait lightning onto his stone shell. Dodge at the last moment, then hit the glowing core for 70% extra damage. Jump the shockwave and sidestep the lances. Orun keeps roaming for five minutes and stays longer while fighting. Look for his ring after your first kill.',
      ) +
      article(
        'Combine your spells',
        'Rime lasts four seconds. Shatter it with an impact skill for 35% extra damage. Fire and frost in either order deal the same bonus and drench nearby foes in steam. Lightning hits wet enemies 15% harder and arcs to two more wet enemies. Try it in storm rain or at a riverbank. Check the Spellbook for your class’s combinations.',
      ) +
      article(
        'Break a formation',
        'Hit the green mender before the cast finishes. A guard can protect an ally from frontal strikes. Flank, stun or break the shield. Step aside when an archer locks the amber line. Use trees and crates for cover until arrows splinter them.',
      ) +
      article(
        'Powder stores',
        'Ignite a red barrel to stagger nearby troops and set off a chain reaction. Frost and water can put out a burning fuse. Move clear of the blast and watch for fire spreading to the trees.',
      ),
  ],
  emberfall: [
    'Emberfall',
    () =>
      article(
        'The three brands of Blackwake',
        'Ride the Rootwell lift to the Copper Steps and head south. The three shrines outside Blackwake Hold are guarded. Claim each brand and bring them back to the gate for your own Blackwake Shroud.',
      ) +
      article(
        'Two bells before the fire',
        'Look for blue gates on the atlas near the Drowned Hollow and Pale Exile waystones. The bells of Gloamglass Hollow and Mirrorfrost Vault teach you how to survive the dragon’s attacks. You can enter the Kiln without them.',
      ) +
      article(
        'Vaelrath, the Last Furnace',
        'Travel to the Crimson-Frost Abyss waystone and look northeast for the Kiln of Kings. Watch the floor as well as the dragon. Jump his ash tides or slip through their mint gaps. When he drops from the sky, clear the crater and jump the ring that rolls out of it. Your first victory earns the Wyrmheart Mantle. The platform then breaks. Below it, strike Vorrakai’s heart, dodge the lunges and find a safe lane through the cross. Dashed rings are delayed eruptions. The solid hollow ring has a safe centre. Finish before the lake erupts at 112 seconds. Until your first clear you can retry directly on the lower island.',
      ) +
      article(
        'Crossing the sea',
        `Open the atlas with ${key('m')} to see both shores, then board the Sunfin at Saltwind or Bellhaven. Use ${key(' ')} to follow the buoys or steer manually. Use ${key('e')} to land at an open bank, then return to the same spot to sail again. Press ${key('3')} to change colours or upgrade your hull, cannons and sails.`,
      ) +
      article(
        'Taking a pirate ship',
        `Sail west of Saltwind to find the Black Pennant. Hold ${key('j')} to fire and steer out of red circles. Close on a smoking wreck and press ${key('e')} to board. On deck you fight with your own weapons, abilities and talents. Defeat the crew and their captain, collect what they drop and open the chest at the bow with ${key('e')}. The plank at the stern leads back to your ship.`,
      ),
  ],
  places: [
    'Places & dungeons',
    () =>
      article(
        'Crossing the fractures',
        'Dark cuts in the atlas mark the abyss. On foot, follow a rim to the end or cross the timber span. Watch for sentries on the far bank. Your foothold matters, even when charging.',
      ) +
      article(
        'Finding high ground',
        'The smaller shelves and gravel banks are walkable. Follow their gentle side to reach a summit or descend into a hollow. The triangle on the minimap gives your height. Point at it to check the name of the ground beneath you.',
      ) +
      article(
        'The way out',
        `Walk back into the entrance to leave a palace, dungeon or raid. With enemies upon you it takes ${key('e')}, so a step back in a fight never throws you out. The way back behind a fallen boss always takes ${key('e')}.`,
      ) +
      article(
        'The old mine lifts',
        `Choose a lift in Find a landmark on the atlas. Approach the lantern at the rim, press ${key('e')} to ride down and climb back by the same light. The Rootwell leads to the Copper Steps, the Rime Cage to the Ember Loom and the Glowspindle to the Choir of Crystals.`,
      ) +
      article(
        'A passage west',
        'Press E at a bank to swim or on Saltwind’s pier to take the helm. Sail anywhere with WASD. Use 3 to customise, Shift for speed and Space for the pilot. E docks or anchors. Hold X to dive or Z to rise. Release to hold depth. Space dives to the bottom or returns to the surface. Hold J to fire and press 1 to pulse. At the surface, 2 calls your ship. Swim to a bank and press E to climb out, or return to the ship and press E to board.',
      ) +
      article(
        'Bellhaven and the western isles',
        'Find Yara Penn in Bellhaven Fortress to help the pilots restore five cable stations. At each pennant camp, clear the guards and claim the flag. The skiff south of the square leads to the Stranded Mercy.',
      ) +
      article(
        'The Black Death',
        'Enter the ring and survive four waves. Sir Veyr duels you every fifth wave. Step across the gaps in his riders and keep moving when his blood oath flares. Leaving the ring with nobody inside ends the run.',
      ) +
      article(
        'Reading a pass',
        'Look for paired cairns and a line of worn stone. Walk between them to climb. Run straight over the edge to descend. Shots and uphill dashes still hit the rock. Look for the same opening between two dark lines on your map.',
      ) +
      article(
        'Skybreak Isle',
        'Cross the causeway east of Foxholt or find Skybreak Isle in the atlas. Walk east up the turquoise ramp, across the bridge and down the south stairs. Follow the green track north under the arch. The red scree is too steep. The gentler western hill is a second way up.',
      ) +
      article(
        'The Rift',
        'Choose Prologue on the title screen to replay the 52-second invasion. Space pauses, the arrow keys change chapters, C toggles sound captions, N toggles sound and Escape skips. Find Sorrel in Hearthmere to hear the case for each banner.',
      ) +
      article(
        'Descending into the Underroads',
        `Press ${key('e')} at a glowing sinkhole to jump in. Steer with ${key('a')} or ${key('d')} to land on a gold-edged ledge. Fall down the middle or hold ${key('s')} to drop through. At a ravine, tap ${key(' ')} on the turquoise seal to grab the rope or once per stone to cross. Choose a direction with ${key('w')} or ${key('s')}. Ordinary ravines and pits inside caves are still dangerous.`,
      ) +
      article(
        'Climbing back to daylight',
        `Follow an up arrow on the underground atlas (${key('m')}). Press ${key('e')} at the arch, rope or lift, then hold ${key('w')} to climb. Tap ${key(' ')} on a ledge to jump up just one level. Look for gold arrows above campfires. Those climbs lead to miners’ caches. Hold ${key('s')} to drop back to camp.`,
      ) +
      article(
        'Vesperra and the Underroads',
        'Meet Mira in Hearthmere. Board the Sunfin at Saltwind City and light three beacons. Ask Oren about the new Lower Road to Salt Cathedral through Hollowroot Descent.',
      ) +
      article(
        'Shadow Wastes · Level 60 and above',
        'Meet Tavi at Moonglass. Take Rookfall Pass from the west or Lumenfall Cut from the east. Both roads lead into the Twilight Marches. Head south to the inner gate. Kill the five watchers to open the Nightgate. Look for three stones and a buried throne. In the Sunken Crown, clear each guard line to summon the captain. Stay after the floor shatters.',
      ) +
      article(
        'The Stranded Mercy',
        'Meet Trell in Bellhaven Fortress. The skiff south of town sails to the wreck. Take it back when you finish. Recover the drowned letters and listen for the bells.',
      ) +
      article(
        'Bells and wind',
        'Below the Bone Market, seek the Bellfoundry. Wake the three bells and play their melody in the Sunken Choir. Above the clouds, land on the east terrace of the Sanctum to fly the eight gates. Collect a star lily from each of three different meadows.',
      ) +
      article(
        'Blackwake Hold · The Blood Court',
        `Seize the three brands and return to the gate. Take the Shroud and press ${key('e')} again to enter. Clear three floors to reach the throne. Each victory restores some health and Ember. Climb the north stair and press ${key('e')} to move your party up together. Cleared floors stay unlocked. Drink from the chalice to summon Blood King Hemon. Resist the pull, jump the blast and leave the red seal before returning to its mint centre. Kill the Marshal and Abbess to break the pact. Watch the rim. On exposed boss platforms, falling is fatal.`,
      ) +
      article(
        'A throne of your own',
        `After the coronation press ${key('home')} on safe ground to return. Use ${key('e')} at the throne to choose where you wake after dying on the surface. Veyra restores health and ember. Corvin renews abilities. Sable sends you to Emberwatch. For a rematch, use the echo below the throne. Return to the outer gate to replay all three floors. The crown and its rewards can only be claimed once.`,
      ) +
      article(
        'The Hollow Archive · Mythic',
        'Descend through Widow’s Well. In Salt Cathedral, pass beneath the arch with an hourglass. Read both books in the side galleries and gather at the lectern. Jump amber rings, step clear of crimson and stand in the mint shadow behind a pillar before the eye opens. During Redaction, stay in the narrow corridor between the mint lines as it turns. Jump the toll, avoid lit marble and circle outside the clock’s centre. Enter each numbered ward in order. All three chapters share 210 seconds.',
      ) +
      article(
        'Gullwatch Lantern and Dewthorn Grotto',
        'Visit the lighthouse east of Saltwind Quay. Turn both lenses to call Captain Nerez. North of Thorn Circle, take the moonseed from the eastern gallery and seek the spring in the west before challenging the Hart of Thorns.',
      ) +
      article(
        'The Sunken Crown',
        'Varric puts down gold rings. Hold them together until they light up. The Sister numbers her bells in order. Touch each one. For the Regent, leave the centre and spread out. Breaking a seal exposes the boss for 4.5 seconds. If time runs out, move away from the pools.',
      ) +
      article(
        'The twelve tidegates',
        'The Crown seals its stairs during boss fights. Jump the Sister’s red circles, but land on stone. A missed landing means a fatal plunge. Watch for two pink gates on opposite sides of the hall. Each releases a Drowned Herald. Dodge its hooked blade and ring the bells to pause the summons.',
      ) +
      article(
        'Moonglass Reach · Levels 9–13',
        'Travel east from Briarfall, below the Violet Seal. Meet Tavi Reed at the west end of the lantern road. Complete her three contracts to earn a Glasswing. Mirrorbacks and Lantern Moths carry moonwright gear. The central waypoint unlocks fast travel. Finishing the chain unlocks your class’s Legendary weapon patterns at the forge. Bring gold to the forge.',
      ) +
      article(
        'Hearthmere expeditions',
        'Find Oren and Mira on the west side of the square, Bram and Elira on the east. They offer work through level 42. Speak to your faction commander for repeatable war orders between chapters. On death you return to the nearest attuned stone or your capital.',
      ) +
      article(
        'Cinderclock Works',
        'Take the brass lift in north Briarfall. Sidestep Flint’s shears, then pull both levers. Cross the bridge and dodge Orla’s clock hands. When the floor burns, stand inside the blue circle.',
      ) +
      article(
        'The Kestrel Bell',
        'Help Dunstan at the Hearthmere stables or go straight to Threshers’ Reach northeast of town. At the broken winch choose the long bridge, the cave rope or seven Planks. Bring another 3 timber, 4 stone and 1 iron for repairs. Lure the echo into the brass bird. Spend a resonator on a shared lift or a personal weapon at the forge below. Ring again to earn both.',
      ) +
      article(
        'The Drowned Belfry',
        `Enter the brass arch on Saltwind Strand with ${key('e')}. Walk east to wake each room. When Orren rings twice, leave the inner circle, then run back in. Each clear has a 3% chance to drop the Bell of the Drowned. The hammer is guaranteed by clear 20.`,
      ) +
      article(
        'Armored Matriarch',
        'While both cubs live, their gifts grow stronger. Frost protects her and Fury echoes attacks behind her. Keep a fighter close or she will slumber and heal. Losing a cub increases her damage taken to 120%, then 135%, before surviving armour.',
      ) +
      article(
        'The Ancient One',
        'Keep out of melee range. Alternate directions through numbered gaps and run away from a chain to break it. Stand in a patch of light before Frozen Time lands.',
      ),
  ],

  currencies: [
    'Gold',
    () =>
      article(
        'Your purse',
        lootState.coins +
          ' gold. Gold is the only currency for shops, upgrades and the forge. Older materials and war marks convert on load.',
      ),
  ],
  factions: [
    'States & standing',
    () => {
      const w = serviceOf(progress()),
        s = story();
      return (
        `<div id="dispatchBoard">${dispatchBoard(w.side)}</div>
        <p>Help capture the Storm Bell or the Regulator to send supplies home for <b>12 minutes</b>. Already yours? With two minutes or less in stock, press <b>${key('e')}</b> at the standard and keep a guard on foot there for 10 seconds.</p>
        <p>Deliveries survive a lost battle. Win a siege near the enemy stronghold to renew active supplies. Both deliveries together give <b>15% off</b> at capital merchants and a hot meal at village inns for 60 seconds of faster Ember recovery. Gaming stakes stay the same.</p>` +
        ['sun', 'moon']
          .map((side) => {
            const f = FACTIONS[side],
              book = BOOK.filter((q) => q.side === side && q.chapter),
              done = book.filter((q) => s.done[q.id]).length;
            return article(
              `<span style="color:${f.color}">${f.sign} ${f.name}${w.side === side ? ' · YOURS' : ''}</span>`,
              `${side === 'sun' ? 'They carry the Ember and mean to burn the Rift shut. City: Highcrown, south of the Hollow.' : 'Their dead answer them from the far side of the Rift, and they will not let it be closed. City: Lumenfall, where the Wastes turn white.'}<br>Story: ${done} of ${book.length} chapters.${w.side === side ? ` Rank: ${rankOf(w.renown).name}, ${w.renown} renown.` : ''}`,
            );
          })
          .join('') +
        '<h3>Standing with the peoples of the world</h3><p>Seven factions remember what you do for them, including the Emberwatch Wardens, the camps of the Southern Reaches and Hearthmere. Their tasks raise your standing (kills in a homeland do too, a little, up to Honored), and each has a quartermaster whose better wares open at Friendly, Honored, Revered and Exalted.</p>' +
        `<table class="guideTable"><tr><th>People</th><th>Home</th><th>Standing</th><th>Quartermaster</th></tr>${Object.entries(
          STANDING,
        )
          .map(([id, f]) => {
            const r = standing(id),
              home = id === 'hearth' ? 'Hearthmere' : id === 'wardens' ? 'Emberwatch' : homeName(f.home);
            return `<tr><td><b style="color:${f.color}">${f.name}</b><br><small>${f.desc}</small></td><td>${home}</td><td><b>${r.name}</b><br><small>${r.value}${r.next ? ` / ${r.next.at} for ${r.next.name}` : ''}</small></td><td><small>${sellers(id)}</small></td></tr>`;
          })
          .join('')}</table>` +
        `<h3>The two courts</h3><p>North of the main square, enter Stagheart Palace in Highcrown or the Palace of Tides in Lumenfall. Follow the central aisle to the throne. Ask the ruler what they fight for, then swear fealty. The whole party then serves the same side, and the other side’s soldiers and elite guards attack you on sight. The guards are far above ordinary soldiers: learn their marked attacks, and do not come alone below level 25. Leaving: Envoy Sorrel in Hearthmere, for half of your renown.</p><p><b>What to do:</b> follow the chapters of the story (the gold signs), take orders, stand at banners until they are yours. When all five are yours, the enemy’s city is under siege.</p><h3>The disputed territories</h3><p>Visit the barracks for Bellwake Isle. Command your battery and hold the Storm Bell. Jump onto either ruined south tower with ${key(' ')}, then jump again to leave from the other side. At the armoury join the expedition to the Glass Weir, where sluices flood the side bridges. Escort seals on the dry crossing summon a flanking column. Either landing returns you to your departure city. You can scout both fronts before pledging.</p><h3>On the road</h3><p>Innkeepers and temples restore health. Royal Post riders carry travellers to the capital. Royal Posts, watch houses and archives carry dispatches about both fronts and shipments. Frontier sentries engage raiders at the gates.</p><h3>Raiding settlements</h3><p>After pledging, enter a rival village, outpost or town. Defeat its defenders, then hold the circle at the standard for three seconds. Follow the red dots on the map to find the remaining watch. Civilians do not count towards victory.</p><p>Surviving party members in the settlement earn 48 gold in a village, 72 at an outpost or 95 in a town. Your first win at each settlement drops a rare signet. Press ${key('e')} beside the ring to take it. The watch returns after five minutes.</p>`
      );
    },
  ],
  faith: [
    'Gods',
    () => {
      const f = faithOf(),
        mine = f.god && FAITHS[f.god],
        r = mine && faithRank(f),
        next = mine && FAITH_RANKS[r],
        grace = mine && graceReadyIn(f),
        stat = (o) =>
          Object.entries(o)
            .map(([k, v]) =>
              `+${v}${k === 'regen' ? ' health/s' : k === 'ride' || k === 'attack' ? '%' : ''} ${{ regen: '', ride: 'mount speed', attack: 'damage' }[k] ?? k}`.trim(),
            )
            .join(', ');
      const where = (id) =>
        people
          .filter((p) => (p.faith === id || (p.faith === 'any' && !FAITHS[id].home && !FAITHS[id].hidden)) && !p.secret)
          .map((p) => `${p.name}, ${placeOf(p)}`)
          .join(' · ');
      return (
        `<h3>How faith works</h3><ol class="guideSteps">
<li><b>Follow a god.</b> Talk to a priest with ${key('e')} and choose “Tell me about the gods”. You follow one god at a time; changing costs all your devotion.</li>
<li><b>Earn devotion.</b> Each god is pleased by its own deeds (below), by prayer (+6) and by an offering of gold (+15). The table below says how much each asks for.</li>
<li><b>Rise in rank.</b> ${FAITH_RANKS.map(([n, at]) => `${n} ${at}`).join(' · ')}. Every rank adds the god's gift again.</li>
<li><b>Pray</b> at any of its priests every four minutes: full health for you and everyone near you, and a blessing for ten minutes.</li>
<li><b>Grace.</b> From Devoted on, once every ten minutes your god catches a blow that would bring you down: you stand again with a third of your health.</li>
<li><b>Chosen</b> hear the god's secret.</li></ol>` +
        (mine
          ? `<p style="color:${mine.color}"><b>${mine.sign} You follow ${mine.name}</b> · ${FAITH_RANKS[r - 1][0]} · ${Math.floor(f.devotion)} devotion${next ? ` (${next[0]} at ${next[1]})` : ''} · ${f.ends > state.time ? `blessed for ${Math.ceil((f.ends - state.time) / 60)} more minutes` : 'not blessed now'} · grace ${grace === null ? 'at Devoted' : grace ? `in ${Math.ceil(grace / 60)} min` : 'ready'}</p>`
          : '<p>You follow no god yet.</p>') +
        `<table class="guideTable"><tr><th>God</th><th>Each rank</th><th>Prayer (10 min)</th><th>Pleased by</th><th>Offering</th><th>Priests</th></tr>${Object.entries(
          FAITHS,
        )
          .filter(([id, g]) => !g.hidden || f.god === id)
          .map(
            ([id, g]) =>
              `<tr><td><b style="color:${g.color}">${g.sign} ${g.name}</b><br><small>“${g.creed}”${g.home ? ` A god of ${g.home}.` : ''}</small></td><td>${stat(g.gives)}</td><td>${stat(g.prayer)}</td><td><small>${likesText(g)}</small></td><td>${goldPrice({ [g.loves]: 5 })} gold</td><td><small>${where(id) || '?'}</small></td></tr>`,
          )
          .join(
            '',
          )}</table><p>There is also one hidden god. It has never asked anyone to follow it, and it sounds a lot like the animals in the fields.</p>`
      );
    },
  ],
  helix: [
    'Helix Engine',
    () =>
      article(
        'Break the shield',
        `Fly east and slightly south from Skyreach Sanctum to the citadel. Destroy all three shield pylons, then press ${key('e')} at the centre to board the Helix Engine.`,
      ) +
      article(
        'Climb seven decks',
        `Each deck has two trials and a guardian. Follow the gold signal. Complete the room’s objective to cut power to its guards. When a hostile count remains, clear that squad too. Split bridges rejoin before the guardian. Press ${key('e')} at the lift to ascend or at the west evacuation beacon to leave.`,
      ) +
      article(
        'Beyond the guardian',
        `On decks two, four and six, take the east bridge into the district. Press ${key('e')} at both relays to power the lift. Check the side roads for sealed caches before your party ascends.`,
      ) +
      article(
        'Cantor and ORISON',
        `When Cantor or ORISON starts Deck Purge, hold ${key(' ')} to spread your wings and stay clear of the floor.`,
      ) +
      article(
        'Eclipse Strider',
        'Defeat ORISON for the legendary mechanical mount, weapon and trinket. Select the Strider in Mounts. It can take flight once you have unlocked your wings.',
        '<button data-tab="mounts">Mounts</button>',
      ),
  ],
  mounts: [
    'Mounts',
    () => {
      const s = stable();
      return (
        `<p><b>${key('z')}</b> to get on, <b>${key('z')}</b> to get off. Mount up on open ground outside combat. You can shoot and use abilities in the saddle. You stay mounted when hit. Dashing dismounts you.</p><button data-tab="mounts">Browse mounts</button>` +
        Object.entries(MOUNTS)
          .map(([id, m]) => {
            const have = s.have.includes(id);
            return article(
              `<span style="color:${have ? '#ffe08a' : '#8798a8'}">${m.name} · +${m.speed}% speed</span>`,
              have ? (s.use === id ? 'Selected for summoning.' : 'In your stable.') : `From ${m.from}${stablePrice(id)}.`,
              `<button data-mount="${id}" ${have && s.use !== id ? '' : 'disabled'}>${have ? (s.use === id ? 'SELECTED' : 'SELECT') : 'NOT YET'}</button>`,
            );
          })
          .join('') +
        `<p>New horseshoes (stables${stablePrice('horseshoes')}) make all of them 4% faster, up to five times. You have ${s.shoes || 0}.</p>`
      );
    },
  ],
  shops: [
    'Shops',
    () => {
      const where = (v) => {
        const at = people
          .filter((p) => p.vendor === v && !p.secret)
          .map((p) => `${p.name}${p.side ? ` (${p.side === 'sun' ? 'Highcrown' : 'Lumenfall'})` : ''}`);
        return at.length ? at.join(', ') : '???';
      };
      return (
        Object.entries(VENDORS)
          .filter(([v]) => v !== 'cow')
          .map(([v, d]) => article(`◈ ${d.title}`, `${d.line}<br><small>${where(v)}</small>`))
          .join('') + '<p>Vesper and Marlo sell old relics. The other side’s shops are closed to you once you have sworn.</p>'
      );
    },
  ],
  rares: [
    'Rare beasts',
    () => {
      const seen = progress().rares || {};
      return (
        '<p>They wander, they are much stronger than their neighbours, and they drop gold and a Rare, with a 6% chance of an Epic instead. A horn sounds when one appears near you. Tavern keepers know where one is, for three gold.</p>' +
        rareTypes
          .map((t) => {
            const r = ROSTER[t],
              k = seen[t];
            return article(
              `<span style="color:${k ? '#ffb45c' : '#8798a8'}">${k ? r.name : '???'} · level ${r.level}</span>`,
              `${k ? `Slain ${k} time${k > 1 ? 's' : ''}.` : 'Not met yet.'} ${roams(t) ? 'Somewhere out there, now.' : 'Not in the world right now.'}`,
            );
          })
          .join('')
      );
    },
  ],
  field: [
    'Enemy attacks',
    () =>
      '<p>A bright edge travels across each warning. It reaches the rim as the strike lands. A stun interrupts the windup. Archers strafe and alternate single shots with fans of arrows.</p>' +
      Array.from(fieldTactics, ([name, tip]) => article(name, tip)).join(''),
  ],
  attacks: [
    'Boss attacks',
    () =>
      '<p>Some wounded bosses add a signature attack. Others alternate between a few patterns. Watch for a faster rhythm at 65% and 30% health.</p>' +
      Array.from(bossTactics, ([name, tip]) => article(name, tip)).join(''),
  ],
  raid: [
    'The raid',
    () =>
      `<p style="color:#fff0b0">THE CLEANSING MAW · open at any level · story chapter 8 at level 45</p><p>Far in the north of the Shattered Meridian stands a door that breathes. Behind it is Seraphel. Its strength follows the level of the party, up to level 75.</p>` +
      article(
        'Two choirmasters',
        'They must fall within a few seconds of each other, or the one who is left sings the other back.',
      ) +
      article('I · The Welcome', 'Every attack is drawn on the floor before it lands. Learn the shapes.') +
      article(
        'II · The Kept Ones',
        'When it draws breath, stand behind a pillar that is still whole. Whoever is chosen carries the mark away from the others.',
      ) +
      article('III · The Mouth Opens', 'The safe part of the floor gets smaller and smaller.') +
      article('IV · The Sentence', 'It speaks one sentence, word by word. Kill it before it gets to the end.') +
      `<p>Reward: Gold for the Vestments of the Unburnt. Wear distinct pieces for +14 armour at 2, +15% haste and +8% critical chance at 4, +15% damage at 6, +5% lifesteal at 9 and +6% damage reduction at 13. Victories: ${progress().mawWins || 0}.</p>`,
  ],
  trial: [
    'Arena',
    () =>
      article(
        'The Black Death',
        `Cross the Shadow Wastes to the arena altar. Press ${key('e')} to start. Choose a boon after each wave. Dodge the jackals sideways, leave the Widow’s mark and step through the Gaoler’s gaps. Every fifth wave brings Sir Veyr, a Death Knight. Evade his rush and backswing, then move inside his frost ring. Leave the arena to retreat.`,
      ) +
      article(
        'Choose a boon',
        'Each living hero in the ring receives three choices after a wave. Pick one before the next wave ends. Bonuses stack for this run only. No vote or pause is needed.',
      ) +
      Object.values(blessings)
        .map((b) => article(b.name, b.text + (b.limit ? ' · ' + b.limit + ' ranks' : '')))
        .join(''),
  ],
  crimson: [
    'Hemomancer',
    () =>
      article(
        'Rook and Linnet',
        'Rook closes in with his blade. Linnet fires from behind you. Aim Sanguine Orb at an enemy to direct their attacks. Fallen companions return in 11 seconds. Use your basic attack or the Ruby Vesper’s three bolts to finish a target.',
      ) +
      article(
        'Targeting · ' + key('tab'),
        'Click a party row to keep healing that ally. Smart heals whoever you aim at, then the lowest percentage of health. Cycle back to Smart to clear your lock.',
      ) +
      article(
        key('1') + ' Sanguine Orb · ' + key('2') + ' Crimson Stream',
        'The orb restores health when it lands, then strikes a nearby foe. The stream follows one ally for three seconds. Keep that ally close.',
      ) +
      article(
        key('3') + ' Crimson Shell · ' + key('4') + ' Hemorrhagic Bond',
        'Shield an ally for six seconds. Bond links your target to the most wounded other ally for 14 seconds and copies 40% of effective healing in either direction.',
      ) +
      article(
        key('5') + ' Blood Reservoir',
        'Place an orb near the party. Overhealing fills it. Cast again to release the stored healing around the orb, or let it burst after 20 seconds.',
      ) +
      article(
        key('u') + ' Blood Eclipse · 60s base cooldown',
        'Crimson Rain heals the group for nine seconds. Blood Blessing reduces damage by 30%. Vital Surge improves incoming healing by 45%. The Final Pulse heals the party when the eclipse ends.',
      ) +
      article(
        'Crimson Overflow · Blood Affinity',
        'Overhealing grants a temporary shield. Restoring a companion’s missing health fills Blood Energy. A floating heart means full power. Your next Orb, Stream or Reservoir spends that energy for stronger healing.',
      ) +
      article(
        'Circulation · Blood Memory',
        'Allies you heal move faster for 2.4 seconds and regenerate health for four seconds.',
      ) +
      article(
        'Vitality · Sanguine Mastery',
        'Group up for 8% extra healing per nearby ally. After four casts, the next spell in your five-slot kit costs half as much Ember, gains 35% power and shields everyone.',
      ),
  ],
  ultimates: [
    'Ultimates',
    () =>
      article(
        'Ultimate · ' + key('u'),
        (learned(5) ? 'Learned. ' : requirement(5) + ' to learn your ultimate. ') +
          'The base recovery time is ' +
          ULTIMATE_CD +
          ' seconds. Haste reduces it. Your separate specialisation power on ' +
          key('v') +
          ' comes from your leading talent tree.',
      ) +
      Object.entries(ultimates)
        .map(([id, { name, text }]) => article(CLASS_DEFS[id].name + ' · ' + name, text))
        .join(''),
  ],
  keys: [
    'Keys',
    () =>
      `<table class="guideTable">${[
        [keys(['mouse2', 'w', 'a', 's', 'd']), 'Walk'],
        [keys(['mouse0', 'j']), 'Basic attack'],
        [keys(['1', '2', '3', '4', '5']), 'Abilities · select tools while building'],
        [key('7'), 'Build · return to combat'],
        [keys(['v', 'u', 'tab']), 'Specialisation · Ultimate · Cycle healing target'],
        [key('x'), 'Use a Legendary weapon attack'],
        [
          key(' '),
          'Jump or return the scouting camera. Double-tap to dash. With wings, hold to fly or catch a fall at a ledge. Land on solid ground. Letting go above a chasm can be fatal.',
        ],
        [key('shift'), 'Dash in your movement direction. Rangers and Shadowstalkers can turn an early jump into a frontflip.'],
        [key('6'), 'Hold to climb through the cloud deck into Skyreach. Keep flying or release above an island to land.'],
        [key('e'), 'Talk, take, open, enter'],
        [key('z'), 'Mount'],
        [key('r'), 'Use a healing potion. Restores up to 30 vitality.'],
        [keys(['=', '-']) + ' or mouse wheel', 'Zoom the world. The wheel over a map zooms that map instead.'],
        ['Campaign', 'Click a destination to mark it. Follow the arrow and click × to clear it.'],
        [keys(['b', 'c', 't']), 'Bag · character · talents'],
        [keys(['m', 'q', 'f', 'h', 'o']), 'Map · journal · forge · this guide · settings'],
        [
          'Small map',
          'Left click scouts. ' +
            key(' ') +
            ' returns. ' +
            key('reveal') +
            ' reveals the chart. Right click walks there, the wheel zooms, its upper left corner changes its size',
        ],
        [key('n'), 'Sound on / off'],
      ]
        .map(([k, v]) => `<tr><td><kbd>${k}</kbd></td><td>${v}</td></tr>`)
        .join('')}</table>`,
  ],
  secrets: [
    'Secrets',
    () => {
      const said = progress().said || {},
        found = secrets.filter((s) => said[s.id]);
      return (
        `<p>${found.length} of ${secrets.length} hidden people found.</p>` +
        secrets
          .map((s) =>
            said[s.id]
              ? article(`<span style="color:#ffe08a">${s.name}</span>`, s.title || '')
              : article('<span style="color:#8798a8">???</span>', '…'),
          )
          .join('') +
        (progress().titles?.length ? `<h3>Your titles</h3><p>${progress().titles.join(' · ')}</p>` : '') +
        `<p>Try ${key('e')} at fountains, graves, statues and even ducks.</p>`
      );
    },
  ],
};
let page = 'basics';
export const setGuidePage = (p) => PAGES[p] && (page = p);
export function guideHtml() {
  const chapters = Object.entries(PAGES)
    .map(([id, [title]]) => `<button data-guide="${id}" class="${id === page ? 'on' : ''}">${title}</button>`)
    .join('');
  const nav = `<nav class="guideTabs" aria-label="Chapters">${chapters}</nav>`;
  // Keep the first instruction above the fold when the chapter list alone would fill the screen.
  const menu = matchMedia('(max-width:700px), (max-height:540px)').matches
    ? `<details class="guideChapters"><summary>Chapters · ${PAGES[page][0]}</summary>${nav}</details>`
    : nav;
  return `<input id="guideSearch" type="search" placeholder="Search every guide chapter…" aria-label="Search every guide chapter">
    <div id="foundPages" hidden></div>${menu}<div class="guidePage">${PAGES[page][1]()}</div>`;
}
// Search only content the character can already see. Keep actions on their own page.
const indexes = new WeakMap();
const guideRows = 'article, tr, li, p';
function guideLine(el) {
  if (el.matches('article')) return Array.from(el.querySelectorAll('b,p'), (n) => n.textContent.trim()).join(' · ');
  if (el.matches('tr')) return Array.from(el.cells, (n) => n.textContent.trim()).join(' · ');
  return el.textContent.trim();
}
export function searchGuide(input) {
  const term = input.value.trim().toLowerCase(),
    results = document.getElementById('foundPages');
  results.hidden = !term;
  results.replaceChildren();
  if (!term) return;
  if (!indexes.has(input)) {
    const index = [];
    const template = document.createElement('template');
    for (const [id, [title, render]] of Object.entries(PAGES)) {
      template.innerHTML = render();
      const entries = Array.from(template.content.querySelectorAll(guideRows), guideLine);
      index.push({ id, title, entries });
    }
    indexes.set(input, index);
  }
  for (const { id, title, entries } of indexes.get(input)) {
    const line = entries.find((t) => t.toLowerCase().includes(term));
    if (!line && !title.toLowerCase().includes(term)) continue;
    const button = document.createElement('button');
    button.dataset.guide = id;
    const head = document.createElement('b');
    head.textContent = title;
    button.append(head);
    if (line) {
      button.dataset.match = entries.indexOf(line);
      const offset = Math.max(0, line.toLowerCase().indexOf(term) - 35);
      button.append((offset ? '…' : '') + line.slice(offset, offset + 108) + (line.length > offset + 108 ? '…' : ''));
    }
    results.append(button);
  }
  if (!results.childElementCount) results.textContent = 'No matching chapters.';
}

export function showGuideMatch(index) {
  if (index == null) return;
  const row = document.querySelector('.guidePage')?.querySelectorAll(guideRows)[Number(index)];
  if (!row) return;
  row.classList.add('guideMatch');
  row.scrollIntoView({ block: 'center' });
}

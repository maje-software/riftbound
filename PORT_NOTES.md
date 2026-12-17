# Shattered Frontiers multiplayer port

This project is the continuing multiplayer source tree. `src/game.js` is authoritative; `legacy/` is only historical reference. Build fresh rather than using the previous distribution.

## Included
- Expanded deterministic 14,800 x 6,800 world, eight regions, Luminous Mycelium, Shattered Meridian and Cinder Sea; larger shadow and pale regions, regional art and music, new enemies/chests.
- Shared regional expeditions and timed Starfall event, ten progression quests and nine attunable waypoints. Host validates world interactions and rewards; inventories, quest state, and waypoint unlocks belong to each player.
- Stacking, wallet, filtering, equipment comparisons, potions, crafting, enchanting and salvage; randomized stats, named boss relics, Abyss set bonuses, defense, haste, crit and legendary regeneration.
- Atlas (G), journal (Q), forge (F near attuned waypoint), settings (O), remappable movement/spell keys, volume, graphics, shake, FPS display.
- Host/solo local campaign save, 15-second autosave, explicit reload and JSON export/import. In-progress encounters restart; guest progression is retained during a connected session only. Guest reconnect and shared server-side persistent character accounts are not implemented.
- Retains existing room transport, host-owned combat, co-op revives and deterministic seed protocol. Online menus stop local controls, not the rest of the party. The original relay is unchanged.

## Run / deploy
Use Node 22+; `npm ci`, then `npm run dev`. Start `npm run relay` in another terminal for local rooms. Open two browsers and host/join using the original lobby. Follow DEPLOY.md for deployment. Run `npm run build` to generate a new dist. Do not mix older and newer clients in a room.

## Validation and outstanding checks
- `node --check src/game.js` passed.
- Chromium in-memory browser startup, manual simulation and atlas opening passed.
- Two isolated Chromium clients loaded the same seeded world; world hashes matched. Actual host snapshot encoder/guest decoder transferred the guest's private 25-coin stack, chest state and exploration/waypoint progress without changing the host's wallet. A guest fast-travel command was processed by the host and the resulting teleport applied on the guest. No page errors during these checks. This exercised the snapshot code, not an actual WebSocket connection.
- The environment lacked cached npm dependencies for `npm ci`; live relay/browser navigation, standard Vite build, original test suite, end-to-end persistent storage, and full multiplayer fight/balance/FPS testing remain outstanding.
- Existing golden replays deliberately remain unchanged. The expansion changes world generation and combat, so review intended replay changes and regenerate only after successful local replay goals (`npm run test:replay -- --record` and `npm run test:coop -- --record`). Then run `npm test` before deployment. Existing CI gates have not been disabled.
- Enemy navigation is local obstacle steering, not a global pathfinding solution. Some older systems retain their existing host/guest trust model; this is not a hardened public server.

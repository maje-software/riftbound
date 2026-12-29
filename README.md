# Riftbound

Browser action RPG for solo play or **2–4 players** in co-op. The host browser runs the world. A WebSocket relay forwards messages and holds rooms in memory.

## Run locally

Use Node.js **22.12+** and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open the URL Vite prints (normally http://localhost:5173/). Vite assembles the prologue from the checked-in film parts.

For co-op, run `npm run relay` in a second terminal. Choose **Host game** and share the five-letter code. Friends open the same build and enter it under **Join**. Keep the host tab open. For a trusted LAN, use `npm run dev:lan` and share the LAN address.

The client defaults to the page hostname on port 8787, using secure WebSockets over HTTPS. Set `VITE_RELAY_URL` before starting Vite or building to change it. A `?relay=` URL override takes precedence. If you change the relay’s `PORT`, update the client address too.

## Play and save

Use WASD to move, left click or J to attack, 1–5 for abilities, Space to jump, Shift to dash and E to interact. H opens the guide, M the atlas and O the options and key bindings.

- Press **7** or click **Build** to [gather, dig and build](docs/world.md#building-gathering-and-mining). Hold left click to work and right click to return to combat. Terrain, structures, materials and tool upgrades belong to the host's world. Everyone in the party can spend supplies and salvage pieces.
- Open **7 → Town** to [settle a town](docs/world.md#towns-and-shared-chests). Build a furnished house or finish a custom room with a bed and light. Place a bell within 18 squares. Press **E** by a resident, bell or shared chest. Guest deposits stay in the host’s world.
- For a [home camp](docs/world.md#building-gathering-and-mining), use the project card to build a banner, hearth and workbench. Press **E** by the banner. Use **M** or **Q** to return when safe. Each hero chooses a home independently.
- **Q** puts active quests, your next campaign chapter and nearby leads first. Expand **Wider world** to see the rest.
- Under **Saved heroes**, select **Continue** to play immediately, **Restyle** to edit appearance or **Host saved hero** for co-op. **Create new hero** starts a separate campaign. In solo play, press Escape and use **Save & Switch Character** to return to the picker.
- When joining with a new hero, choose **Host’s camp** to start together or **My homeland** for your own route. Both keep your ancestry and native waystone. Help fight, protect or heal nearby teammates to share ordinary kill XP. Each player accepts their own quests.
- Solo and host campaigns autosave in this browser about every 15 seconds. Importing from the title adds a character. Importing in Options replaces the current campaign after confirmation. **Recover** on the title restores the selected character’s previous save.
- The host browser saves guest heroes separately. Return using the same host, site and browser profiles. A seat identifies a reconnecting player within a room.
- Export before changing sites, browsers or builds. Use **Export Save** or **Export Solo Copy** in Options, then **Import save** on the title screen.

## Develop

Start at [src/main.js](src/main.js) for setup and [src/core/loop.js](src/core/loop.js) for the 60 Hz simulation. See [AGENTS.md](AGENTS.md) for ownership and compatibility rules.

| Command | Purpose |
| --- | --- |
| `npm run test:structure -- --list` | Generate a module index and check dependencies. |
| `npm test -- smoke` | Launch a browser against a temporary server. |
| `npm test -- "host + guest via relay"` | Verify real co-op through a local relay. |
| `npm test` | Run the full suite. |

Browser tests need Chrome, Chromium or Edge. Set `CHROME_PATH` if discovery fails. See [TESTING.md](TESTING.md) for focused checks.

## Build and deploy

| Command | Output |
| --- | --- |
| `npm run build` | Static client in `dist/` with relative asset paths. |
| `npm run preview` | Serve the built client. Start a separate relay for co-op. |
| `npm start` | Serve an existing `dist/` on `GAME_PORT` (default 5173) and start the LAN relay. |
| `npm run release` | Rebuild `dist/`, bundle `play.cjs` and produce `Riftbound-Living-World-Solo.html`. |
| `npm run release:lab` | Terrain lab in `dist-lab/` and `Riftbound-Living-World-Lab.html`, with separate storage. |

For portable LAN play, run `node play.cjs` from the folder containing it and `dist/`. The Solo HTML opens directly in a browser.

GitHub Pages builds the client on pushes to `main` or manual dispatch. It requires the repository variable `RELAY_URL`. The relay deploys separately. See [DEPLOY.md](DEPLOY.md).

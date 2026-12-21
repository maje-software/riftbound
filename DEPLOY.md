# Putting RIFTBOUND online

Two pieces go online:

| Piece | Where | Cost |
|---|---|---|
| **The game** (static files from `npm run build`) | GitHub Pages: `https://YOUR-NAME.github.io/REPO-NAME/` | Free for **public** repositories |
| **The relay** (`server/relay.js`, connects players) | Fly.io, Frankfurt: `https://APP-NAME.fly.dev` | Fly.io needs a payment card. One small machine that sleeps when nobody plays costs cents per month |

Do part A first (you need the relay address for part B).

---

## A. Relay on Fly.io

1. **Install the Fly CLI** (PowerShell):
   ```powershell
   iwr https://fly.io/install.ps1 -useb | iex
   ```
   Close and reopen the terminal afterwards so `fly` is found.

2. **Sign up / log in** (opens the browser):
   ```
   fly auth signup        # or: fly auth login
   ```
   **Add a payment card** (Billing, in the Fly.io dashboard) before anybody plays. Without one Fly.io stops every
   machine after five minutes of running, also a busy one: everybody loses the connection every five minutes.

3. **Create the app.** In `C:\dev\BrowserGame`:
   ```
   fly apps create riftbound-relay
   ```
   If the name is taken, pick another (e.g. `riftbound-relay-casper`) and change `app = "..."` in `fly.toml` to match.

4. **Allow only your game to connect** (replace `YOUR-NAME` with your GitHub user name; keep localhost so you can still test locally):
   ```
   fly secrets set ALLOWED_ORIGINS="https://YOUR-NAME.github.io,http://localhost:5173"
   ```

5. **Deploy with exactly one machine** (rooms live in memory; two machines would split players apart):
   ```
   fly deploy --ha=false
   fly scale count 1
   ```

6. **Check it:** open `https://APP-NAME.fly.dev` in a browser. It should say `riftbound relay ok · 0 rooms · 0 connections · up 3 s`
   (how long the relay has run since it was started).
   Your relay address for the game is `wss://APP-NAME.fly.dev`.

Updating the relay later: run `fly deploy --ha=false` again after changing `server/relay.js`.

---

## B. Game on GitHub Pages

1. **Create a repository** on github.com (New repository). Name it e.g. `riftbound`.
   It must be **public** for free GitHub Pages. Don't add a README/licence there (this project already has files).

2. **Push this project** (in `C:\dev\BrowserGame`, replace `YOUR-NAME` and the repo name):
   ```
   git remote add origin https://github.com/YOUR-NAME/riftbound.git
   git push -u origin main
   ```

3. **Tell the build where the relay is:** on GitHub, open the repository, then
   **Settings → Secrets and variables → Actions → Variables tab → New repository variable**:
   - Name: `RELAY_URL`
   - Value: `wss://APP-NAME.fly.dev`

4. **Turn on Pages:** **Settings → Pages → Build and deployment → Source: GitHub Actions**.

5. **Deploy:** **Actions** tab → "Deploy game to GitHub Pages" → **Run workflow** (later, every push to `main` builds and deploys automatically). Tests run separately on pull requests or under **Actions → Tests → Run workflow**.
   After a minute the game is at `https://YOUR-NAME.github.io/riftbound/`.

---

## C. Play with friends

1. You open the game link, type your name, **Host a game**, then **Copy invite link**.
2. Send the link to your friends. They open it (or type the 5-letter code under **Join**).
3. The first connection after a quiet period can take a few seconds while the relay machine wakes up.

**Troubleshooting**
- "The multiplayer server could not be reached": check `https://APP-NAME.fly.dev` loads; check `ALLOWED_ORIGINS` contains exactly `https://YOUR-NAME.github.io` (no path, no trailing slash); check the `RELAY_URL` variable starts with `wss://`.
- Room not found: the host reloaded or left (a new room code is created each time someone hosts).
- **Everybody loses the connection at the same moment and is back a few seconds later, every five minutes:** the Fly.io
  account has no payment card. `fly logs` then shows `Trial machine stopping. To run for longer than 5m0s, add a credit card`,
  and `fly machine status MACHINE-ID` a stop exactly 300 s after each start. Add a card under Billing in the Fly.io
  dashboard; nothing in the game or the relay can prevent it.
- Everybody loses the connection at the same moment for another reason: the relay was stopped (the rooms live in its
  memory). Its log says by whom: `stopping on SIGINT` is Fly.io or a deploy, a JavaScript error is a crash.
- One player loses the connection: the relay's log says why it ended (`cut after … s: no answer to two pings`, `flood`,
  `it does not keep up`, or `left … (close code …)` when the player's side closed it).
- In the browser: type `debug.packets` in the DevTools console (F12). It tells with the time (UTC) why the connection was
  lost, what the relay answered, how long coming back took, and whether the relay had been started anew meanwhile.
- See relay logs: `fly logs`.

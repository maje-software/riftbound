# Publishing Riftbound

The static client and WebSocket relay deploy separately. A relay restart disconnects players and clears in-memory rooms.

## Relay

[fly.toml](fly.toml) builds [server/Dockerfile](server/Dockerfile) and listens internally on port 8080. Keep one relay process per endpoint because replicas do not share rooms.

1. Check the target app in `fly.toml`. For a new installation, use `fly apps create <name>` and match the configuration.
2. Set `ALLOWED_ORIGINS` to comma-separated client origins without paths. For this Pages site use `fly secrets set ALLOWED_ORIGINS=https://maje-software.github.io`. An empty setting allows all origins.
3. Run `fly deploy --ha=false` from the root and check `fly status` for one machine. Update the server lockfile with its package manifest.
4. Optional: `MAX_PER_ADDRESS` limits connections from one address (default 40, since several households can share one). One address can also open 40 new rooms within ten minutes. After 200 wrong codes it gets into no room for up to ten minutes. The simulated delay of the tests works only on a relay started with `--lag`, as `npm run relay` does. Never deploy it that way.
5. Verify the HTTPS root responds with `riftbound relay ok`. Use the corresponding `wss://` address for the client.

## GitHub Pages

Set Pages to **GitHub Actions**. Set the repository Actions variable `RELAY_URL` to the secure relay address. The [Pages workflow](.github/workflows/deploy-pages.yml) builds on pushes to `main` or manual dispatch. It supplies `VITE_RELAY_URL` at build time and publishes `dist/`. Rebuild after changing the variable.

During rapid development, pushes build and deploy without automatic tests. For a checked deployment, open **Actions → Deploy game to GitHub Pages → Run workflow**, select `main` and enable **Run release checks before deploying**. Structure, delta, replay and relay checks must then pass before the build.

To run the full suite without deploying, open **Actions → [Tests](.github/workflows/tests.yml) → Run workflow** and select the branch. Pull requests do not start it automatically.

When investigating multiplayer issues, host and join from different browsers on the same revision. Check the relay health response and origin settings for connection failures. For simultaneous disconnects check `fly logs` and machine status.

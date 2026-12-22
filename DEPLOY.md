# Publishing Riftbound

The static client and WebSocket relay deploy separately. A relay restart disconnects players and clears in-memory rooms.

## Relay

[fly.toml](fly.toml) builds [server/Dockerfile](server/Dockerfile) and listens internally on port 8080. Keep one relay process per endpoint because replicas do not share rooms.

1. Check the target app in `fly.toml`. For a new installation, use `fly apps create <name>` and match the configuration.
2. Set `ALLOWED_ORIGINS` to comma-separated client origins without paths. For this Pages site use `fly secrets set ALLOWED_ORIGINS=https://maje-software.github.io`. An empty setting allows all origins.
3. Run `fly deploy --ha=false` from the root and check `fly status` for one machine. Update the server lockfile with its package manifest.
4. Verify the HTTPS root responds with `riftbound relay ok`. Use the corresponding `wss://` address for the client.

## GitHub Pages

Set Pages to **GitHub Actions**. Set the repository Actions variable `RELAY_URL` to the secure relay address. The [Pages workflow](.github/workflows/deploy-pages.yml) builds on pushes to `main` or manual dispatch. It supplies `VITE_RELAY_URL` at build time and publishes `dist/`. Rebuild after changing the variable.

The [Tests workflow](.github/workflows/tests.yml) runs the full suite for pull requests and manual dispatch. Verify the published game by hosting and joining from different browsers on the same revision. Check the relay health response and origin settings for connection failures. For simultaneous disconnects check `fly logs` and machine status.

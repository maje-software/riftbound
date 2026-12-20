// Vite config. The game is served from a sub-path on GitHub Pages (https://NAME.github.io/REPO/),
// so asset paths are relative. VITE_RELAY_URL (wss://...) is baked in at build time; see DEPLOY.md.
import { prepareFilm } from './scripts/rift-film/media.mjs';
prepareFilm();

export default {
  base: './',
  build: { target: 'es2022' }, // joining a room uses top-level await (src/main.js)
};

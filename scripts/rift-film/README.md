# The Rift

The finished movie is stored in numbered files under `media/`. Starting Vite for development, tests or a build reassembles and verifies `public/assets/video/rift.webm` automatically. Rebuilding the movie is optional. The 1,248 frames are rendered offline in Chromium at 1280×720, 24 fps. The two painted environments were generated for this film. Canvas code draws and animates the water, bridge destruction, perspective debris, creatures, citadel, fire, knight, magic and title. The sound effects are synthesised locally at 48 kHz. There is no narration or music.

## Render

Install the game dependencies in the repository root. Rendering also uses Python 3 with NumPy and SciPy, an FFmpeg build with libvpx, Opus, libx264 and ffprobe, and a Chromium browser. Set CHROME_PATH if browser discovery fails. Install Cormorant Garamond Bold for the original title: `capture.mjs` stops at the title without it. Use a Bash shell from this folder.

```sh
node capture.mjs 5.2 18.5 22.9 30.4 37.6
node capture.mjs --film
python3 foley.py
bash preview.sh
bash encode.sh
```

The first command renders sample JPEGs. To redraw a section, pass its start and end in seconds after the film flag. The end is exclusive. The preview command writes an MP4. The last command updates the numbered parts, SHA-256 manifest and local WebM together. Commit the media folder when changing the movie. Rebuild the game in the repository root with `npm run release`.

## Edit

- `rift.js` sets the timeline and stages the lake, freefall, portal, flight paths, tower collapse, counterattack and title.
- `demon.js`, `wyrm.js` and `drake.js` draw the void horde, ethereal dragons and fire drakes. Their positions and attack cues come from the main timeline.
- `kit.js` holds the drawing tools of `bridge.js`, `defy.js` and `demon.js`.
- `bridge.js` breaks the span. `defy.js` draws the defender in both shots.
- `foley.py` places the effects and renders the stereo track.
- Keep the chapters and sound captions in `src/ui/riftFilm.js` aligned with the final cut. The web player and the offline build share these cues, and `encode.sh` sets its key frames from the chapters.

The finished film dates from 20 December. Since then the sources have changed without a new render: the houses right of the breach are lit from the left, six rings travel along the dragon's breath, every section of the sound has its own random numbers, and `encode.sh` runs two passes with a ceiling of 8 Mbit/s. Look at these after the next render.

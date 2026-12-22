// Switches that leave out one part of each frame, to find by elimination what makes frames slow: debug.noweather,
// debug.nohud, debug.noworld (with debug.fps on, see which one brings 60 fps back). Off again: the same name, or debug.off().
// The parts that are left out read debugOn.<name> (render/scene.js, core/loop.js); nohud hides the page's HTML itself.
import { channel } from './console.js';
import { forceSnowstorm } from '../world/snowstorm.js';

let hudStyle = null;

// Runs once at startup, called by main.js.
export function setupExperiments() {
  channel('noweather', 'EXPERIMENT: do not draw weather, lightning and the cloud veil (rain, fog, sunlight, snow)', {
    temporary: true,
  });
  channel('gldrape', 'EXPERIMENT: bend the ground over the hills as one WebGL mesh instead of hundreds of image copies', {
    temporary: true,
  });
  channel(
    'glsprites',
    'EXPERIMENT: draw trees, wild decor and mountain faces as batched WebGL quads instead of one image copy each',
    {
      temporary: true,
    },
  );
  channel('noworld', 'EXPERIMENT: do not draw the world at all (the picture freezes; the game and the HUD go on)', {
    temporary: true,
  });
  // Not something left out but something brought on: the Pale Exile's storm comes once in a quarter to half an hour.
  channel(
    'snowstorm',
    'A snowstorm in the Pale Exile at once, until switched off (host or solo; a guest sees its host’s weather)',
    {
      temporary: true,
      on: () => forceSnowstorm(true),
      off: () => forceSnowstorm(false),
    },
  );
  channel('nohud', 'EXPERIMENT: hide the HTML interface over the game (bars, buttons, minimap, panels)', {
    temporary: true,
    on() {
      hudStyle ??= Object.assign(document.createElement('style'), {
        textContent: 'body > *:not(#game):not(script):not(style){visibility:hidden!important}',
      });
      document.head.appendChild(hudStyle);
    },
    off() {
      hudStyle?.remove();
    },
  });
}

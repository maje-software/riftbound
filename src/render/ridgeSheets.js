// Which part of which painted sheet (public/assets/ridge-*.webp) holds each mountain face: [face, x, y, width, height], or the
// whole sheet. Read by ridgeArt.js and by scripts/ridge-profiles.mjs, which finds out where the rock in each picture stands:
// run that after changing anything here. Keep transparent gutters between adjacent faces.
export const sheets = {
  alpine: [['alpine']],
  basalt: [['basalt']],
  glacier: [['ice'], ['rime']],
  meadow: [
    ['fen', 0, 18, 1254, 482],
    ['tor', 0, 520, 620, 710],
    ['needle', 620, 724, 634, 511],
    ['pine', 0, 18, 1254, 482],
    ['bluff', 0, 520, 620, 710],
    ['karst', 620, 724, 634, 511],
  ],
  foothills: [['fire', 0, 717, 1254, 471]],
  wilds: [
    ['moss', 0, 84, 1254, 473],
    ['mesa', 0, 705, 1254, 437],
  ],
  highland: [
    ['horn', 0, 0, 887, 840],
    ['frost', 0, 0, 887, 840],
    ['slate', 887, 5, 887, 850],
  ],
  summits: [
    ['spire', 629, 17, 625, 590],
    ['cone', 629, 650, 625, 604],
  ],
  spurs: [
    ['notch', 0, 0, 512, 512],
    ['columns', 1024, 0, 512, 512],
    ['butte', 512, 512, 512, 512],
    ['cirque', 1024, 512, 512, 512],
    ['tarn', 1024, 512, 512, 512],
  ],
};

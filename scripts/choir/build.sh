#!/bin/bash
set -eu
cd "$(dirname "$0")"
blender -t 3 -b -P choir.py -- 880 20 nave
blender -t 3 -b -P choir.py -- 514 18 meteor shelter pipes fragments standard reliquary
for n in nave meteor shelter pipes fragments standard reliquary; do
 convert "$n.png" -strip -quality 92 "../../public/assets/choir-$n.webp"
done
node --input-type=module <<'JS'
import fs from 'node:fs';
const models={};
for(const name of 'nave meteor shelter pipes fragments standard reliquary'.split(' ')){
 const {x,y,w,h}=JSON.parse(fs.readFileSync(name+'.json'));models[name]=[x,y,w,h];
}
fs.writeFileSync('../../src/render/choirData.js','// Sanctuary anchors baked by scripts/choir/build.sh.\nexport const choirData='+JSON.stringify(models,null,2)+';\n');
JS
node agate.mjs

import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const images=JSON.parse(readFileSync('scripts/eastWood/roots.json','utf8'));
for(const k of ['gate','king','arcade','tower','lamp','graves']) {
 if(existsSync('scripts/eastKit/'+k+'.json'))images[k]=JSON.parse(readFileSync('scripts/eastKit/'+k+'.json','utf8'));
}
mkdirSync('public/assets',{recursive:true});
for(const k in images){
 const src=(existsSync('scripts/eastWood/'+k+'.png')?'scripts/eastWood/':'scripts/eastKit/')+k+'.png';
 execFileSync('convert',[src,'-strip','-quality','94','-define','webp:method=5','public/assets/east-'+k+'.webp']);
}
writeFileSync('src/render/eastAssets.js','// Projected world origins in the transparent source renders.\nexport const anchors='+JSON.stringify(images,null,2)+';\n');
console.log(Object.keys(images))

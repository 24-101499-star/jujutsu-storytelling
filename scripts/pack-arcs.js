const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
global.window = {};
require('../js/art-manifest.js');
require('../js/data.js');

const src = {};
for (const {poster} of window.YAC.ARCS) {
  const {src:base,ext} = window.YAC_ART.scenes[poster];
  const image = base + (ext ? '.'+ext : '-sm.webp');
  src[poster] = 'data:image/' + (ext==='jpg'?'jpeg':'webp') + ';base64,' + fs.readFileSync(path.join(root,image)).toString('base64');
}
fs.writeFileSync(path.join(root,'js/arc-images.js'),'window.YAC_ARC_IMAGES = '+JSON.stringify(src,null,2)+';\n');


const portraits = {};
for(const {id} of window.YAC.CHARACTERS) {
  const image=window.YAC_ART.characters[id].src+'.webp';
  portraits[id]='data:image/webp;base64,'+fs.readFileSync(path.join(root,image)).toString('base64');
}
fs.writeFileSync(path.join(root,'js/portrait-images.js'),'window.YAC_PORTRAITS = '+JSON.stringify(portraits,null,2)+';\n');

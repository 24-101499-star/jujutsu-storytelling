// After `npm install`, rebuild js/vendor from node_modules: `npm run vendor`
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const nm = path.resolve(__dirname, '..', 'node_modules'), out = path.resolve(__dirname, '..', 'js', 'vendor');
const copy = (from, to) => fs.copyFileSync(path.join(nm, from), path.join(out, to));
copy('gsap/dist/gsap.min.js', 'gsap.min.js');
copy('gsap/dist/ScrollTrigger.min.js', 'ScrollTrigger.min.js');
copy('lenis/dist/lenis.min.js', 'lenis.min.js');
copy('howler/dist/howler.core.min.js', 'howler.core.min.js');
copy('split-type/umd/index.min.js', 'split-type.min.js');
fs.copyFileSync(path.join(nm, 'lenis/dist/lenis.css'), path.resolve(__dirname, '..', 'css', 'lenis.css'));
execSync(`npx esbuild "${path.join(__dirname, 'three-entry.js')}" --bundle --minify --format=iife --global-name=THREE --outfile="${path.join(out, 'three.min.js')}"`, { stdio: 'inherit' });
console.log('vendor files updated');

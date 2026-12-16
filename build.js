// Builds the game into dist/: index.html (three.js from a CDN) and Tidefall.html (everything inlined, for passing around).
const fs = require('fs'),
  path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';
const view = src('view.js').replace('/*KIT*/', () => src('kit.js'));
const html = src('page.html')
  .replace('/*SIM*/', () => src('sim.js'))
  .replace('/*GROUND*/', () => src('ground.js'))
  .replace('/*VIEW*/', () => view);
if (!html.includes(CDN)) throw new Error('three.js script tag not found in page.html');
const dist = path.join(__dirname, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), html);
const three = fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8');
fs.writeFileSync(
  path.join(dist, 'Tidefall.html'),
  html.replace(CDN, () => '<script>' + three + '</script>'),
);
console.log(`built dist/index.html (${html.length} bytes) and dist/Tidefall.html`);

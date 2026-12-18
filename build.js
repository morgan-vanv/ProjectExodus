// Builds the game into dist/: index.html (three.js from a CDN) and Tidefall.html (everything inlined, for passing around).
const fs = require('fs'),
  path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
// Which build this is, so a player's report and a saved run can say. Read from git; a copy without git says "local".
const git = a => {
  try {
    return require('child_process')
      .execSync('git ' + a, { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch (e) {
    return '';
  }
};
const BUILD = {
  sha: git('rev-parse --short HEAD') || 'local',
  branch: process.env.TIDEFALL_BRANCH || git('rev-parse --abbrev-ref HEAD').replace(/^HEAD$/, ''),
  date: git('log -1 --format=%cs') || new Date().toISOString().slice(0, 10),
};
const CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';
const view = src('view.js')
  .replace('/*JOURNAL*/', () => src('journal.js'))
  .replace('/*COAST*/', () => src('coast.js'))
  .replace('/*KIT*/', () => src('kit.js'))
  .replace('/*HABITATS*/', () => src('habitats.js'))
  .replace('/*HARBOR*/', () => src('harbor.js'))
  .replace('/*SITE_EVENTS*/', () => src('site-events.js'))
  .replace('/*ARRIVALS*/', () => src('arrivals.js'))
  .replace('/*WORKS*/', () => src('works.js'));
const page = src('page.html')
  .replace('/*BUILD*/', () => `window.BUILD = ${JSON.stringify(BUILD)};`)
  .replace('/*SIM*/', () => src('sim.js'))
  .replace('/*TAPE*/', () => src('tape.js'))
  .replace('/*GROUND*/', () => src('ground.js'));
const html = page
  .replace('/*AUDIO*/', () => src('audio.js'))
  .replace('/*VIEW*/', () => view.replace('  /*STUDIO*/\n', ''));
if (!html.includes('window.BUILD = ')) throw new Error('the /*BUILD*/ mark is missing from page.html');
if (!html.includes(CDN)) throw new Error('three.js script tag not found in page.html');
const dist = path.join(__dirname, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), html);
const three = fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8');
fs.writeFileSync(
  path.join(dist, 'Tidefall.html'),
  html.replace(CDN, () => '<script>' + three + '</script>'),
);
console.log(`built dist/index.html (${html.length} bytes) and dist/Tidefall.html, build ${BUILD.sha} ${BUILD.branch} ${BUILD.date}`);
// Only the development entry point contains fixtures. The studio uses lexical
// storage isolation and exits before game boot, save listeners and the main loop.
if (process.argv.includes('--gallery')) {
  const stage = fs.readFileSync(path.join(__dirname, 'tools/gallery.js'), 'utf8');
  if (!view.includes('/*STUDIO*/')) throw new Error('Missing gallery insertion point');
  const code = view.replace('/*STUDIO*/', () => 'return (' + stage + ')();');
  const studio = page
    // The studio returns before the game installs its boot marker.
    .replace('if (!window.__tidefall) {', 'if (!window.studio) {')
    // Give the sound mixer its own global object without player storage or audio devices.
    .replace('/*AUDIO*/', () => '{ const globalThis = {};\n' + src('audio.js') + '\nwindow.Sound = globalThis.Sound; }')
    .replace('/*VIEW*/', () => '{ const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };\n' + code + '\n}')
    .replace(CDN, () => '<script>' + three + '</script>');
  fs.writeFileSync(path.join(dist, 'gallery.html'), studio);
  console.log('built dist/gallery.html');
}

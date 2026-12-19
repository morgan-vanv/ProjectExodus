// npm run gallery && CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-landsites.mjs
// OUT saves contact sheets locally. Each repair reuses the actual damaged model.
// Storm and flood are synthetic gallery poses, independent of placement rules.
// Disable MSAA only on this test page for repeatable native ANGLE readback.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { launch } from './shot.mjs';
import '../src/sim.js';

const { OUT, TIER = 'balanced' } = process.env;
const html = readFileSync('dist/gallery.html', 'utf8')
  .replace('window.studio = {', 'window.studio = { model: () => views.get(1),')
  .replace('antialias: true, alpha: true', 'antialias: false, alpha: true');
if (OUT) mkdirSync(OUT, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 228, height: 210 } });
  const issues = [],
    reports = [];
  page.on('pageerror', e => issues.push(e.message));
  await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
  await page.goto('https://fixture.invalid/gallery.html?still&clean&zoom=4.6&yaw=42&pitch=38');
  for (const [type, def] of Object.entries(Sim.DEFS)) {
    if (def.on.includes('water') || type === 'dock') continue;
    const { rows, shot, errors } = await page.evaluate(audit, { type, levels: def.top || Sim.MAXLVL, tier: TIER, save: !!OUT });
    issues.push(...errors);
    reports.push(...rows);
    if (OUT) writeFileSync(OUT + '/' + type + '.webp', Buffer.from(shot.split(',')[1], 'base64'));
    console.log(type, rows.map(r => [r.triangles, r.reach, r.wreck].join('/')).join(' '));
  }
  if (OUT) writeFileSync(OUT + '/audit.json', JSON.stringify(reports, null, 2));
  console.log(TIER, reports.length, 'levels', reports.length * 6, 'poses');
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}

function audit({ type, levels, tier, save }) {
  const s = window.studio,
    canvas = document.getElementById('view');
  const sheet = document.createElement('canvas');
  sheet.width = 6 * canvas.width;
  sheet.height = levels * canvas.height;
  const ctx = sheet.getContext('2d');
  const rows = [],
    errors = [];
  const p = new THREE.Vector3();
  function count(v) {
    let triangles = 0,
      reach = 0,
      draws = 0;
    v.g.traverseVisible(m => {
      if (!m.isMesh) return;
      const attr = m.geometry.attributes.position;
      triangles += Math.min(m.geometry.drawRange.count, m.geometry.index?.count ?? attr.count) / 3;
      draws++;
      for (let i = 0; i < attr.count; i++) {
        p.fromBufferAttribute(attr, i).applyMatrix4(m.matrixWorld);
        const x = Math.abs(p.x - v.b.tile.x),
          z = Math.abs(p.z - v.b.tile.z);
        reach = Math.max(reach, x, (x + Math.sqrt(3) * z) / 2);
      }
    });
    return { triangles, reach: +reach.toFixed(4), draws };
  }
  for (let level = 1; level <= levels; level++) {
    const key = type + ' ' + level;
    function sample(label, col) {
      const v = s.model(),
        lost = label === 'flood' || label === 'meltdown';
      const n = v ? count(v) : { triangles: 0 };
      if (lost ? !!v : !(v?.level === level && n.triangles > 0 && Number.isFinite(n.reach)))
        errors.push(key + ' ' + label + ' invalid geometry');
      if (save) {
        const x = canvas.width * col,
          y = canvas.height * (level - 1);
        ctx.drawImage(canvas, x, y);
        ctx.fillStyle = '#14232b';
        ctx.fillRect(x, y, canvas.width, 17);
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px sans-serif';
        ctx.fillText(key + ' ' + label, x + 3, y + 13);
      }
      return n;
    }
    s.show(type, level, 'working', tier);
    const main = sample('working', 0);
    if (main.reach > Math.sqrt(3) / 2 + 0.00005) errors.push(key + ' exceeds hex ' + main.reach);
    s.show(type, level, 'idle', tier);
    const idle = sample('idle', 1);
    let wreck;
    if (type === 'reactor') {
      s.show(type, level, 'meltdown', tier);
      wreck = sample('meltdown', 2);
      s.show(type, level, 'working', tier);
      sample('intact reference', 3);
    } else {
      const v = s.model(),
        b = v.b;
      b.wreck = true;
      b.status = 'wreck';
      for (let i = 0; i < 3; i++) s.draw(0.1);
      wreck = sample('damaged', 2);
      if (!v.rubble?.visible || v.g.children.some(c => c !== v.rubble && c.visible)) errors.push(key + ' debris visibility');
      Object.assign(b, { wreck: false, status: 'ok', out: 1, res: 4, lit: true });
      for (let i = 0; i < 4; i++) s.draw(0.1);
      const repaired = sample('repaired', 3);
      if (v.rubble.visible || repaired.triangles !== main.triangles)
        errors.push(key + ' repair ' + repaired.triangles + ' vs ' + main.triangles);
    }
    s.show(type, level, 'storm', tier);
    sample('storm', 4);
    s.show(type, level, 'flood', tier);
    sample('flood', 5);
    rows.push({ type, level, ...main, idle: idle.triangles, wreck: wreck.triangles });
  }
  return { rows, errors, shot: save ? sheet.toDataURL('image/webp', 0.93) : null };
}

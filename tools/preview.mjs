// Build one portable file for the branch preview. Isolate saves from other builds.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
execFileSync(process.execPath, ['build.js'], { stdio: 'inherit' });
const html = readFileSync('dist/Tidefall.html', 'utf8');
writeFileSync('preview.html', html.replaceAll("'tidefall-", "'tidefall-slop-").replace('<title>', '<title>[Morgan preview] '));

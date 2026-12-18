// Build one portable file for the branch preview. Isolate saves from other builds.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
execFileSync(process.execPath, ['build.js'], { stdio: 'inherit' });
// The checked-in file cannot contain the SHA of its own commit. Identify it by
// content instead. Pages and both dist games keep the actual git build stamp.
const html = readFileSync('dist/Tidefall.html', 'utf8')
  .replace(/^window\.BUILD = .*;$/m, '/*BUILD*/')
  .replaceAll("'tidefall-", "'tidefall-slop-")
  .replace('<title>', '<title>[Morgan preview] ');
if (!html.includes('/*BUILD*/')) throw new Error('Missing portable build stamp');
const sha = 'preview-' + createHash('sha256').update(html).digest('hex').slice(0, 12);
const build = { sha, branch: 'morgan-cooking-slop', date: '' };
writeFileSync('preview.html', html.replace('/*BUILD*/', () => `window.BUILD = ${JSON.stringify(build)};`));

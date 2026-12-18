// The team's #github-feed on Discord, posted by .github/workflows/feed.yml (it replaces the repo webhook, which sent everything).
// Two kinds of post:
//   right away, only what needs one of us: a pull request into main opened, reviewed, merged or closed; an issue labelled
//   needs-attention; a failed deploy of main.
//   a digest at 5 AM and 5 PM New York time: main in detail, each other branch in a line or two, issues opened and closed.
// Issue comments, labels, assignments and claude/* branches never post: they were most of the noise.
//
//   node tools/feed.mjs                       what the workflow runs: reads the event GitHub hands it
//   node tools/feed.mjs digest --hours 12     a digest of the last 12 hours, printed and not posted (needs gh)
//
// The webhook is the secret DISCORD_GITHUB_FEED_WEBHOOK; without it, the posts are printed and nothing is sent.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const REPO = process.env.GITHUB_REPOSITORY || 'morgan-vanv/ProjectExodus';
const WEBHOOK = process.env.DISCORD_WEBHOOK || '';
const ZONE = 'America/New_York';
const DIGEST_HOURS = [5, 17]; // local time in ZONE
const NAMES = { 'morgan-vanv': 'Morgan', CharlesDeda: 'Charles' };
const OWNERS = { 'morgan-cooking': 'Morgan', 'charles-cooking': 'Charles', 'morgan-cooking-slop': 'rendering, Codex' };

const who = login => NAMES[login] || login;
const link = (text, url) => `[${text}](<${url}>)`; // <> keeps Discord from unfurling every link
const firstLine = s => (s || '').split('\n')[0].trim();
const isMerge = c => c.parents.length > 1 || /^Merge (branch|pull request|remote-tracking)/.test(c.commit.message);

// gh is on every GitHub runner and reads GH_TOKEN; locally it uses the signed-in account.
function api(path) {
  const out = execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github+json', path], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return JSON.parse(out);
}

// pages until a page comes back short, or `enough` says the rest is too old
function apiAll(path, enough = () => false) {
  const all = [];
  for (let page = 1; page <= 10; page++) {
    const got = api(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    all.push(...got);
    if (got.length < 100 || enough(got)) break;
  }
  return all;
}

const hourIn = (date, zone) => Number(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', hourCycle: 'h23' }).format(date));
const stamp = date =>
  new Intl.DateTimeFormat('en-US', { timeZone: ZONE, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric' }).format(date);

// ---------- right away ----------

function instant(name, ev) {
  if (name === 'pull_request_target' || name === 'pull_request') {
    const pr = ev.pull_request;
    if (pr.base.ref !== 'main') return [];
    const title = link(`#${pr.number} ${pr.title}`, pr.html_url);
    const by = who(ev.sender.login);
    if ((ev.action === 'opened' && !pr.draft) || ev.action === 'ready_for_review' || ev.action === 'reopened')
      return [`🔀 **${by}** opened a pull request into main, \`${pr.head.ref}\` → \`main\`: ${title}. It needs a review.`];
    if (ev.action === 'closed')
      return [pr.merged ? `✅ **${by}** merged into main: ${title}` : `🚫 **${by}** closed without merging: ${title}`];
    return [];
  }
  if (name === 'pull_request_review') {
    const pr = ev.pull_request;
    const r = ev.review;
    if (pr.base.ref !== 'main' || ev.action !== 'submitted' || r.user.type === 'Bot') return [];
    const verb = { approved: 'approved', changes_requested: 'asked for changes on' }[r.state];
    if (!verb) return []; // a review that only comments is part of the conversation on GitHub, not news
    return [`📝 **${who(r.user.login)}** ${verb} ${link(`#${pr.number} ${pr.title}`, r.html_url)}`];
  }
  if (name === 'issues') {
    if (ev.action !== 'labeled' || ev.label.name !== 'needs-attention') return [];
    return [`⚠️ Needs attention: ${link(`#${ev.issue.number} ${ev.issue.title}`, ev.issue.html_url)} (flagged by ${who(ev.sender.login)})`];
  }
  if (name === 'workflow_run') {
    const run = ev.workflow_run;
    if (run.conclusion !== 'failure' || run.head_branch !== 'main') return [];
    return [`❌ **${run.name}** failed on main at \`${run.head_sha.slice(0, 7)}\`: ${link('the run', run.html_url)}`];
  }
  return [];
}

// ---------- the digest ----------

// A scheduled run names its cron. There is one cron for each UTC hour that is 5 AM or 5 PM in New York in winter or summer,
// and only the one that matches today's offset posts. The window ends at the slot, not when the runner got to it,
// so a late start neither leaves a gap nor posts the same thing twice.
function slotFor(cron, now) {
  const hour = Number(cron.split(' ')[1]);
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour));
  if (end > now) end.setUTCDate(end.getUTCDate() - 1);
  return DIGEST_HOURS.includes(hourIn(end, ZONE)) ? end : null;
}

// The branches' own history, from git: following first parents, so a branch's line lists what landed on it in the window
// (its pull requests, its merges and its own commits), not everything that came along inside a merge of another branch.
// The workflow fetches every branch; run locally, `git fetch origin` first.
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const SEP = '\u001f';
function landed(branch, since, until) {
  const out = git(
    'log',
    `origin/${branch}`,
    '--first-parent',
    `--since=${since.toISOString()}`,
    `--until=${until.toISOString()}`,
    `--format=%H${SEP}%P${SEP}%an${SEP}%ae${SEP}%s`,
  );
  return out
    ? out.split('\n').map(l => {
        const [sha, parents, name, email, subject] = l.split(SEP);
        return { sha, parents: parents.split(' '), person: person(name, email), subject };
      })
    : [];
}
function person(name, email) {
  if (/morgan-vanv|^Morgan/i.test(email + ' ' + name) && /morgan/i.test(name + email)) return 'Morgan';
  if (/dedaplays|charles/i.test(name + email)) return 'Charles';
  if (/anthropic\.com$/.test(email) || /^claude$/i.test(name)) return 'Claude';
  return name;
}
const prOf = subject => Number((subject.match(/^Merge pull request #(\d+)/) || [])[1]) || 0;
const titles = {};
const prTitle = n => (titles[n] ??= api(`repos/${REPO}/pulls/${n}`).title);

function digest(since, until) {
  // a shallow clone has no history to read: better no post than an empty one
  if (git('rev-parse', '--is-shallow-repository') === 'true') throw new Error('the digest needs every branch fetched in full');
  const inWindow = t => t && new Date(t) >= since && new Date(t) < until;
  const iso = d => d.toISOString();
  const lines = [`**Digest, ${stamp(since)} to ${stamp(until)}**`];

  // main, in detail: each pull request or merge with the commits it brought, and anything pushed straight to it
  const main = [];
  for (const c of landed('main', since, until).reverse()) {
    if (c.parents.length > 1) {
      const n = prOf(c.subject);
      const head = n ? link(`#${n} ${prTitle(n)}`, `https://github.com/${REPO}/pull/${n}`) : c.subject;
      main.push(`✅ ${head}, merged by ${c.person}`);
      const brought = git('log', '--no-merges', '--format=%s', `${c.parents[0]}..${c.parents[1]}`).split('\n').filter(Boolean).reverse();
      for (const s of brought.slice(-10)) main.push(`  • ${s}`);
      if (brought.length > 10) main.push(`  • and ${brought.length - 10} earlier commits`);
    } else main.push(`⬆️ ${c.person} pushed straight to main: ${c.subject}`);
  }
  for (const pr of api(`repos/${REPO}/pulls?state=open&base=main&per_page=100`)) {
    const asked = pr.requested_reviewers.map(r => who(r.login)).join(', ');
    main.push(
      `👀 waiting: ${link(`#${pr.number} ${pr.title}`, pr.html_url)}${asked ? `, review asked of ${asked}` : ''}${pr.draft ? ' (draft)' : ''}`,
    );
  }
  lines.push('', '__**main**__', ...(main.length ? main : ['Nothing new.']));

  // every other branch, a line or two each: enough to see what the other is on and how far apart the branches are, not every step
  const branches = git('for-each-ref', '--format=%(refname:strip=3)', 'refs/remotes/origin/')
    .split('\n')
    .filter(n => n && n !== 'HEAD' && n !== 'main' && !n.startsWith('claude/'));
  const other = [];
  for (const branch of branches) {
    const got = landed(branch, since, until);
    if (!got.length) continue;
    const people = [...new Set(got.map(c => c.person))].join(', ');
    const prs = got.filter(c => prOf(c.subject));
    const own = got.filter(c => c.parents.length === 1);
    const count = [];
    if (prs.length) count.push(`${prs.length} pull request${prs.length === 1 ? '' : 's'} merged`);
    if (own.length) count.push(`${own.length} commit${own.length === 1 ? '' : 's'}`);
    const [ahead, behind] = git('rev-list', '--left-right', '--count', `origin/${branch}...origin/main`).split(/\s+/).map(Number);
    other.push(
      `**${branch}**${OWNERS[branch] ? ` (${OWNERS[branch]})` : ''}: ${count.join(', ') || 'merges only'}, by ${people}. ${ahead} ahead of main, ${behind} behind.`,
    );
    // a pull request's title says what it was for; merges of other branches say what came in; commits speak for themselves
    const heads = got.reverse().map(c => (prOf(c.subject) ? `#${prOf(c.subject)} ${prTitle(prOf(c.subject))}` : c.subject));
    for (const h of heads.slice(-5)) other.push(`  • ${h}`);
    if (heads.length > 5) other.push(`  • and ${heads.length - 5} earlier`);
  }
  lines.push('', '__**Other branches**__', ...(other.length ? other : ['Quiet.']));

  // issues: what was opened and closed, never the comments on them
  const issues = apiAll(`repos/${REPO}/issues?state=all&since=${iso(since)}&sort=updated&direction=desc`).filter(i => !i.pull_request);
  const opened = issues.filter(i => inWindow(i.created_at));
  const closed = issues.filter(i => inWindow(i.closed_at));
  const list = (mark, items) => [
    ...items.slice(0, 10).map(i => `${mark} ${link(`#${i.number} ${i.title}`, i.html_url)}`),
    ...(items.length > 10 ? [`  • and ${items.length - 10} more`] : []),
  ];
  if (opened.length || closed.length) lines.push('', '__**Issues**__', ...list('🆕', opened), ...list('☑️', closed));

  const quiet = !main.length && !other.length && !opened.length && !closed.length;
  return quiet ? [] : [lines.join('\n')];
}

// ---------- posting ----------

// Discord takes 2,000 characters a message: split on lines, never mid-line
function chunks(text) {
  const out = [];
  let cur = '';
  for (const line of text.split('\n')) {
    const l = line.length > 1900 ? line.slice(0, 1897) + '...' : line;
    if (cur && cur.length + l.length + 1 > 1900) (out.push(cur), (cur = ''));
    cur += (cur ? '\n' : '') + l;
  }
  if (cur) out.push(cur);
  return out;
}

async function post(messages) {
  for (const msg of messages)
    for (const content of chunks(msg)) {
      console.log(content + '\n');
      if (!WEBHOOK) continue;
      // no @-mentions, whatever a title says
      const body = JSON.stringify({ username: 'GitHub', content, allowed_mentions: { parse: [] } });
      const res = await fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      if (!res.ok) throw new Error(`Discord said ${res.status}: ${await res.text()}`);
    }
  if (!WEBHOOK) console.log('(no DISCORD_GITHUB_FEED_WEBHOOK secret: printed, not posted)');
}

const args = process.argv.slice(2);
const now = new Date();
if (args[0] === 'digest') {
  const hours = Number(args[args.indexOf('--hours') + 1]) || 12;
  await post(digest(new Date(now - hours * 3600e3), now));
} else {
  const name = process.env.GITHUB_EVENT_NAME;
  const ev = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  if (name === 'schedule') {
    const end = slotFor(ev.schedule, now);
    if (!end) console.log(`${ev.schedule} is not 5 AM or 5 PM in New York today: nothing to do.`);
    else await post(digest(new Date(end - 12 * 3600e3), end));
  } else if (name === 'workflow_dispatch') {
    await post(digest(new Date(now - 12 * 3600e3), now));
  } else {
    const out = instant(name, ev);
    if (!out.length) console.log(`${name} ${ev.action || ''}: not one for the feed.`);
    await post(out);
  }
}

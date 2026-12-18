// Compare the text handoff with Morgan's actual event registry.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
require('../src/sim.js');

const plan = fs.readFileSync(path.join(__dirname, '../docs/rendering/events.md'), 'utf8');
const rows = [...plan.matchAll(/^\| (\w+) \| (decision|weather|strike) \| (\d+|-) \| (.+) \|$/gm)];
const events = Object.entries(Sim.EVENTS);
assert.deepEqual(rows.map(row => row[1]).sort(), events.map(([id]) => id).sort(), 'Review missing, duplicate or retired island events');
for (const [id, event] of events) {
  const [, , kind, choices] = rows.find(row => row[1] === id);
  assert.equal(kind, event.decision ? 'decision' : event.strike ? 'strike' : 'weather', id);
  assert.equal(choices, event.decision ? String(event.options.length) : '-', id);
}
console.log(events.length + ' event definitions match the plan. Visual verification is separate.');

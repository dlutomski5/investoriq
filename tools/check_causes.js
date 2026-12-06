// Lists any drop in the "Three biggest drops" panel that has no cause note.
// Runs the page's own drops calculation (src/app.js) on data/growth_*.json.  Usage: node tools/check_causes.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
const calcs = {};
global.window = { addEventListener() {} };
global.document = { querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, getElementById() { return null; } };
global.location = { hash: '' };
global.d3 = {};
global.dash = { calc: (id, o) => { calcs[id] = o; }, draw() {}, data() { return {}; }, colors: [], setLink() {} };
try { eval(src); } catch (e) { /* only the calculations are needed */ }
let missing = 0;
for (const p of ['30y', '20y', '10y', '5y', '2023', '2y', '1y']) {
  const file = path.join(root, 'data', 'growth_' + p + '.json');
  if (!fs.existsSync(file) || !calcs['drops_' + p]) continue;
  const rows = calcs['drops_' + p].fn(JSON.parse(fs.readFileSync(file, 'utf8')).rows);
  rows.filter((r) => !r.cause).forEach((r) => {
    missing++;
    console.log(`NO CAUSE NOTE: ${p} ${r.series} ${r.drop_pct}% (${r.peak_month} high, ${r.trough_month} low)`);
  });
}
console.log(missing ? `${missing} drop(s) without a cause note` : 'ALL DROPS HAVE CAUSE NOTES');

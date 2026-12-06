"""Build public/index.html: the InvestorIQ dashboard as one self-contained page.

Inputs: src/ (page markup, styles, scripts), vendor/d3.min.js, data/growth_*.json.
Run: python3 build.py   (prints BUILD OK <data month> <bytes> on success)
"""
import calendar, json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parent
SITE = 'https://investoriq.win/'
PERIODS = ('30y', '20y', '10y', '5y', '2023', '2y', '1y')
SERIES = ('sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst', 'cpi')

page = (R / 'src/index.html').read_text(encoding='utf-8')
css = (R / 'src/style.css').read_text(encoding='utf-8')
site_css = (R / 'src/site.css').read_text(encoding='utf-8')
logo = json.loads((R / 'tools/logo_parts.json').read_text())
app = (R / 'src/app.js').read_text(encoding='utf-8')
d3js = (R / 'vendor/d3.min.js').read_text(encoding='utf-8')

body = re.sub(r'<meta name="dash-[^>]*>\n?', '', page)
body = body.replace('<link rel="stylesheet" href="style.css">\n', '').replace('<script src="app.js"></script>\n', '')
if 'style.css' in body or 'app.js' in body:
    sys.exit('BUILD FAILED: src/index.html still links style.css or app.js')

# ---- data, with sanity checks ----
data, last = {}, set()
for p in PERIODS:
    rows = json.loads((R / f'data/growth_{p}.json').read_text())['rows']
    months = [r['month'] for r in rows]
    if months != sorted(months) or len(set(months)) != len(months):
        sys.exit(f'BUILD FAILED: months out of order in growth_{p}')
    first = rows[0]
    for k in SERIES:
        if first.get(k) != 100000:
            sys.exit(f'BUILD FAILED: growth_{p} {k} does not start at 100000')
    for r in rows:
        for k in SERIES[:-1]:
            if not isinstance(r.get(k), (int, float)) or r[k] <= 0:
                sys.exit(f'BUILD FAILED: growth_{p} {r["month"]} {k} = {r.get(k)}')
    last.add(months[-1])
    data['growth_' + p] = rows
if len(last) != 1:
    sys.exit(f'BUILD FAILED: periods end in different months {sorted(last)}')
end = last.pop()
cpi_end = max(r['month'] for r in data['growth_20y'] if r.get('cpi') is not None)
data_js = 'window.__GA_DATA = ' + json.dumps(data, separators=(',', ':')) + ';'

def month_end(m):
    y, mo = map(int, m.split('-'))
    return f'{calendar.month_abbr[mo]} {calendar.monthrange(y, mo)[1]}, {y}'
def month_name(m):
    y, mo = map(int, m.split('-'))
    return f'{calendar.month_abbr[mo]} {y}'

tokens = """
:root {
  --font-anthropic-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-anthropic-serif: Georgia, "Times New Roman", serif;
  --cds-font-size-caption: 12.5px; --cds-font-size-body: 15px; --cds-font-size-heading: 18px; --cds-font-size-title: 28px;
  --cds-font-weight-medium: 600;
  --cds-gap-xs: 4px; --cds-gap-sm: 8px; --cds-gap-md: 12px; --cds-gap-lg: 20px; --cds-gap-xl: 32px;
  --cds-pad-xs: 4px; --cds-pad-sm: 8px; --cds-pad-md: 12px; --cds-pad-lg: 16px; --cds-pad-xl: 24px;
  --cds-radius: 10px;
  --color-fg: #1f1e1c; --color-fg-muted: #6b6862; --color-bg: #f7f6f3; --color-panel: #ffffff;
  --color-border-line: #e4e1da; --color-ok: #127a12; --color-bad: #b42828;
  --cds-chart-grid: #ecebe7; --cds-chart-axis: #c9c6bf; --cds-chart-reference: #8d8a83;
  --cds-text-secondary: #6b6862; --cds-surface-popover: #ffffff; --cds-border: #dcd9d2;
  --cds-shadow-popover: 0 4px 16px rgba(0,0,0,.12);
  --ga-c0: #2f6db5; --ga-c1: #e07b28; --ga-c2: #2a9187; --ga-c3: #8a55b5; --ga-c4: #d1495b; --ga-c5: #4c9a3f; --ga-c6: #8a6243; --ga-c7: #b8901c;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --color-fg: #f0efec; --color-fg-muted: #a3a09a; --color-bg: #161513; --color-panel: #201f1c;
    --color-border-line: #33312d; --color-ok: #3fbf3f; --color-bad: #f07a7a;
    --cds-chart-grid: #2b2a27; --cds-chart-axis: #4a4843; --cds-chart-reference: #8f8c86;
    --cds-text-secondary: #a3a09a; --cds-surface-popover: #2a2926; --cds-border: #3d3b37;
    --cds-shadow-popover: 0 4px 16px rgba(0,0,0,.5);
    --ga-c0: #6fa3e6; --ga-c1: #f2a05b; --ga-c2: #4fc2b6; --ga-c3: #b58ae0; --ga-c4: #f07a8a; --ga-c5: #7cc46c; --ga-c6: #d9c4a3; --ga-c7: #e3c04f;
  }
}
html, body { margin: 0; background: var(--color-bg); color: var(--color-fg); font-family: var(--font-anthropic-sans); font-size: var(--cds-font-size-body); line-height: 1.4; }
#dash-root { max-width: 1200px; margin: 0 auto; padding: 24px 16px 48px; }
.dash-skeleton { }
.ga-foot { font-size: var(--cds-font-size-caption); color: var(--color-fg-muted); margin-top: var(--cds-gap-lg); }
.dash-select { font: inherit; font-size: 13px; padding: 5px 10px; border-radius: 8px; border: 1px solid var(--color-border-line); background-color: var(--color-panel); color: var(--color-fg); }
@media print { html, body { background: #fff; } .ga-period[hidden] { display: none; } }
"""

shim = r"""
window.dash = (function () {
  const DATA = window.__GA_DATA;
  const calcs = {}, draws = {}, cache = {};
  function data(id) {
    if (DATA[id]) return { status: 'ok', data: DATA[id], columns: Object.keys(DATA[id][0] || {}) };
    const c = calcs[id];
    if (c) {
      if (!(id in cache)) cache[id] = c.fn.apply(null, c.inputs.map((i) => data(i).data));
      return { status: 'ok', data: cache[id] };
    }
    return { status: 'missing', data: [] };
  }
  const visible = (el) => !el.closest('[hidden]');
  function run(name) {
    const fn = draws[name];
    if (!fn) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => {
      if (!visible(el)) return;
      try { fn(el); } catch (e) { console.error(name, e); }
    });
  }
  let queued = false;
  function runAll() { queued = false; Object.keys(draws).forEach(run); }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(runAll); } }
  return {
    colors: ['var(--ga-c0)', 'var(--ga-c1)', 'var(--ga-c2)', 'var(--ga-c3)', 'var(--ga-c4)', 'var(--ga-c5)', 'var(--ga-c6)', 'var(--ga-c7)'],
    calc: (id, o) => { calcs[id] = o; },
    data: data,
    draw: (name, fn) => { if (fn) draws[name] = fn; else run(name); },
    onData: () => {}, params: () => ({}), setParams: () => {}, resetParams: () => {}, refresh: () => {},
    setLink: (id) => { try { history.replaceState(null, '', '#' + id); } catch (e) {} },
    _runAll: runAll, _schedule: schedule,
  };
})();
"""

start = r"""
(function () {
  dash._runAll();
  // Redraw when a period tab or table panel is shown, and when the window is resized.
  new MutationObserver((muts) => {
    if (muts.some((m) => m.target.matches && m.target.matches('.ga-view, .ga-period, [data-unit-panel]'))) dash._schedule();
  }).observe(document.getElementById('dash-root'), { attributes: true, attributeFilter: ['hidden'], subtree: true });
  let w = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - w) > 4) { w = window.innerWidth; dash._schedule(); } });
})();
"""

def lockup_svg():
    """The InvestorIQ lockup, inline so it follows the page's light/dark colours."""
    return (f'<svg viewBox="{logo["viewBox"]}" width="{logo["width"]}" height="{logo["height"]}" aria-hidden="true">'
            f'<path d="{logo["ring"]}" fill="none" stroke="currentColor" stroke-width="{logo["stroke"]}"/>'
            f'<path d="{logo["tail"]}" fill="none" stroke="currentColor" stroke-width="{logo["stroke"]}" stroke-linecap="round"/>'
            f'<g style="fill:var(--iq-accent)">{logo["bars"]}</g>'
            f'<path transform="{logo["investor_transform"]}" d="{logo["investor"]}" fill="currentColor"/>'
            f'<path transform="{logo["iq_transform"]}" d="{logo["iq"]}" fill="currentColor"/></svg>')

def mark_svg():
    return (f'<svg viewBox="0 0 44 48" aria-hidden="true">'
            f'<path d="{logo["ring"]}" fill="none" stroke="currentColor" stroke-width="{logo["stroke"]}"/>'
            f'<path d="{logo["tail"]}" fill="none" stroke="currentColor" stroke-width="{logo["stroke"]}" stroke-linecap="round"/>'
            f'<g style="fill:var(--iq-accent)">{logo["bars"]}</g></svg>')

mast = (f'<header class="iq-mast"><a class="iq-brand" href="/" aria-label="InvestorIQ home">{lockup_svg()}</a>'
        f'<p class="iq-updated">Updated monthly. Latest data: {month_end(end)}</p></header>\n')
foot = (f'\n<footer class="iq-foot"><span class="iq-foot-brand">{mark_svg()}InvestorIQ</span>'
        f'<p>Data through {month_end(end)} (CPI through {month_name(cpi_end)}). Updated monthly.</p>'
        f'<p>© {end[:4]} InvestorIQ</p></footer>\n')

desc = ('How $100,000 grew over 1 to 20 years in the S&amp;P 500, Nasdaq-100, world stocks, 60/40 and 35/65 portfolios, '
        'bonds, cash and CDs, and a checking account: before and after inflation and taxes, with the worst drops along the way. Updated monthly.')
title = 'InvestorIQ | Growth of $100,000: stocks, bonds, cash and inflation'

html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{SITE}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/source-serif-4-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/ibm-plex-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<meta name="theme-color" content="#F3F5F8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0C1524" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="InvestorIQ">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{SITE}">
<meta property="og:image" content="{SITE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<style>{tokens}
{css}
{site_css}</style>
</head>
<body>
<div id="dash-root">
{mast}{body}{foot}</div>
<script>{d3js}</script>
<script>{data_js}</script>
<script>{shim}</script>
<script>{app}</script>
<script>{start}</script>
</body>
</html>
"""
out = R / 'public/index.html'
out.write_text(html, encoding='utf-8')
print('BUILD OK', end, len(html.encode('utf-8')))

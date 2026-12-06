# InvestorIQ — investoriq.win

How $100,000 grew over 20 years, 10 years, 5 years, since 2023, 2 years and 1 year in the S&P 500, Nasdaq-100, MSCI ACWI,
60/40 and 35/65 portfolios, cash equivalents (money market), a 0.02% checking account, the Bloomberg U.S. Agg and short-term corporate bonds, next to CPI inflation,
plus a Risk & drawdowns view. One self-contained page: no server code, no outside requests.

## How it's served
- `public/` is the whole site. `public/index.html` is built by `build.py` and committed.
- `wrangler.jsonc` makes it a static-assets Cloudflare Worker named `investoriq`. Cloudflare (Workers Builds) deploys
  every push to `main`; the custom domain investoriq.win is attached to that Worker in the Cloudflare dashboard.

## Layout
| Path | What |
|---|---|
| `src/index.html`, `src/app.js`, `src/style.css` | The dashboard (same files as the Claude dashboard artifact) |
| `src/site.css` | Website-only look: InvestorIQ colours, type (Source Serif 4, IBM Plex Sans), masthead and footer |
| `public/fonts/` | Self-hosted fonts (SIL Open Font License) |
| `public/logo*.svg`, `public/favicon.svg`, `public/brand/` | Logo files; `tools/make_logo.py` redraws them |
| `data/growth_*.json` | Month-end values of $100,000 for each period, made by the monthly refresh pipeline |
| `vendor/d3.min.js` | d3 v7.9.2 (ISC license, see `vendor/d3-LICENSE`) |
| `build.py` | Bundles src + data + d3 into `public/index.html`, with sanity checks. Prints `BUILD OK <month> <bytes>` |
| `tools/gen_index.py` | Generates `src/index.html` (edit this rather than the HTML by hand) |
| `tools/make_logo.py` | Draws the logo as SVG outlines and writes `tools/logo_parts.json`, which `build.py` inlines in the header |
| `tools/og.py` | Re-makes `public/og.png`, the link-preview picture (needs Playwright) |

## Monthly update
A Claude scheduled task (around the 16th, after CPI comes out) refreshes the data, updates the Claude dashboard,
copies the new `growth_*.json` into `data/`, runs `build.py` (and `tools/og.py` when it can), commits and pushes.
The push redeploys the site.

## Changing the page
Edit `tools/gen_index.py` / `src/app.js` / `src/style.css`, run `python3 tools/gen_index.py && python3 build.py`, commit, push.
Make the same change in the Claude dashboard artifact so the two stay identical.

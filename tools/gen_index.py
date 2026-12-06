"""Regenerates src/index.html (the dashboard markup). Edit this, run it, then run build.py."""
SERIES = [
  ('sp500', 'S&amp;P 500', 'S&amp;P 500', 'Large-cap U.S. stocks', False),
  ('nasdaq', 'Nasdaq-100', 'Nasdaq-100', '100 largest non-financial Nasdaq stocks, tech-heavy', False),
  ('acwi', 'MSCI ACWI', 'MSCI ACWI', 'Global stocks, U.S. and international', False),
  ('balanced', '60/40 portfolio', '60/40 portfolio', '60% S&amp;P 500 / 40% Agg, rebalanced monthly', False),
  ('conservative', '35/65 portfolio', '35/65 portfolio', '35% S&amp;P 500 / 65% Agg, rebalanced monthly', False),
  ('cash', 'Cash Equivalents/<wbr>Money Market/<wbr>CDs', 'Cash Equivalents/<wbr>Money Market/<wbr>CDs', 'Government money market fund yields. Featured short-term bank CDs have typically paid similar rates.', False),
  ('checking', 'Checking account', 'Checking (0.02% APY)', 'Earning 0.02% APY, compounded monthly', False),
  ('agg', 'Bonds (Bloomberg U.S. Agg)', 'Bonds (Bloomberg U.S. Agg)', 'Investment-grade U.S. bonds', False),
  ('jpst', 'Short-term corporate bonds', 'Short-term corporate bonds', 'Investment-grade U.S. corporate bonds maturing in 1 to 5 years', False),
  ('cpi', 'Inflation (CPI)', 'Inflation (CPI)', None, True),
]
PERIODS = [
  ('30y', 'Last 30 years', 'Nov 30, 1996 to Nov 30, 2026', 'from November 1996 to November 2026', 'Nov 1996'),
  ('20y', 'Last 20 years', 'Nov 30, 2006 to Nov 30, 2026', 'from November 2006 to November 2026', 'Nov 2006'),
  # id, title, sub range, aria label, base month
  ('10y', 'Last 10 years', 'Nov 30, 2016 to Nov 30, 2026', 'from November 2016 to November 2026', 'Nov 2016'),
  ('5y', 'Last 5 years', 'Nov 30, 2021 to Nov 30, 2026', 'from November 2021 to November 2026', 'Nov 2021'),
  ('2023', 'Since 2023', 'Dec 31, 2022 to Nov 30, 2026', 'from December 2022 to November 2026', 'Dec 2022'),
  ('2y', 'Last 2 years', 'Nov 30, 2024 to Nov 30, 2026', 'from November 2024 to November 2026', 'Nov 2024'),
  ('1y', 'Last 12 months', 'Nov 30, 2025 to Nov 30, 2026', 'from November 2025 to November 2026', 'Nov 2025'),
]
DEFAULT = '5y'
TH = {'sp500': 'S&amp;P 500', 'nasdaq': 'Nasdaq-100', 'acwi': 'MSCI ACWI', 'balanced': '60/40', 'conservative': '35/65', 'cash': 'Cash Eq./Money Market/CDs', 'checking': 'Checking', 'agg': 'Bonds', 'jpst': 'Short-term corp.', 'cpi': 'CPI'}

def mark(p, draw, k, field, tag='span', cls='dash-skeleton'):
    return f'<{tag} class="{cls}" data-draw="{draw}" data-series="{k}" data-source="summary_{p}" data-field="{field}" data-where="series={k}">—</{tag}>'

def tiles(p, base):
    out = []
    for k, label, _, note, dashed in SERIES:
        sw = f'<span class="ga-sw{" ga-dashed" if dashed else ""}" data-series="{k}"></span>'
        t = [f'      <div class="ga-card ga-tile" id="tile-{k}-{p}">',
             f'        <div class="ga-tile-label">{sw}{label}</div>',
             f'        {mark(p, "endval", k, "end_value", "div", "ga-tile-val dash-skeleton")}',
             f'        <div class="ga-tile-chg">{mark(p, "cumpct", k, "cum_pct", "b")} total · {mark(p, "cagr", k, "cagr_pct")} a year</div>']
        if k != 'cpi':
            t.append(f'        <div class="ga-tile-real">After inflation {mark(p, "realpct", k, "real_cum_pct", "b")}</div>')
            t.append(f'        <div class="ga-tile-dd">Worst drop <span class="dash-skeleton" data-draw="tiledd" data-series="{k}">—</span></div>')
            n = note
            if k == 'acwi' and p == '20y': n = note + '; a blend of iShares U.S., developed and emerging-market funds before its Mar 2008 launch'
            if p == '30y' and k in EST30: n = note + '; ' + EST30[k]
            t.append(f'        <div class="ga-tile-note">{n}</div>')
        else:
            t.append(f'        <div class="ga-tile-note">What <span class="dash-skeleton" data-draw="pbase" data-source="growth_{p}" data-field="month" data-row="0">—</span>’s $100K of goods cost by <span class="dash-skeleton" data-draw="cpimonth" data-source="summary_{p}" data-field="end_month" data-where="series=cpi">—</span></div>')
        t.append('      </div>')
        out += t
    return '\n'.join(out)

EST30 = {   # 30-year view: what stands in before each fund's first full month
  'sp500': 'S&amp;P index data before its fund launched in May 2000',
  'nasdaq': 'price index (dividends left out) before Mar 1999',
  'acwi': 'estimated from global index data before its fund launched in Mar 2008',
  'balanced': 'index stand-ins before 2003',
  'conservative': 'index stand-ins before 2003',
  'agg': 'estimated from Treasury yields and the index’s yearly returns before Oct 2003',
  'jpst': 'estimated from Treasury yields and a short-term bond fund’s yearly returns before Feb 2007',
}

DEFAULT_ON = {'sp500', 'cash', 'checking', 'cpi'}   # lines shown before the reader adds others

def legend(p, chart):
    out = []
    for k, _, name, _, dashed in SERIES:
        if chart != 'nominal' and k == 'cpi':
            continue
        out.append(f'      <button type="button" class="ga-leg" data-chart="{chart}" data-series="{k}" aria-pressed="{"true" if k in DEFAULT_ON else "false"}"><span class="ga-sw{" ga-dashed" if dashed else ""}" data-series="{k}"></span><span class="ga-leg-name">{name}</span></button>')
    if chart != 'nominal':
        out.append('      <span class="ga-leg-static"><span class="ga-sw ga-ref"></span>Break-even with inflation</span>')
    return '\n'.join(out)

def thead(keys):
    return '<thead><tr><th data-field="month">Month-end</th>' + ''.join(f'<th data-field="{k}">{TH[k]}</th>' for k in keys) + '</tr></thead>'

ALL = [s[0] for s in SERIES]
sections = []
for p, title, rng, aria, base in PERIODS:
    hidden = '' if p == DEFAULT else ' hidden'
    sections.append(f'''  <section class="ga-period" id="p{p}" data-period="{p}" aria-label="{title}"{hidden}>
    <header id="head-{p}">
      <h2 class="ga-ptitle">{title}</h2>
      <p class="ga-sub">Month-end values from <span class="dash-skeleton" data-draw="pstart" data-source="growth_{p}" data-field="month" data-row="0">—</span> to <span class="dash-skeleton" data-draw="pend" data-source="growth_{p}" data-field="month">—</span> · total returns with income reinvested, before taxes</p>
      <p class="ga-take dash-skeleton" id="takeaway-{p}" data-draw="takeaway">—</p>
    </header>

    <div class="ga-tiles-wrap" id="tiles-{p}">
      <p class="ga-tiles-cap">Value at <span class="dash-skeleton" data-draw="pend" data-source="growth_{p}" data-field="month">—</span>. “After inflation” runs through <span class="dash-skeleton" data-draw="cpimonth" data-source="summary_{p}" data-field="end_month" data-where="series=cpi">—</span>, the latest CPI month. “Worst drop” is the biggest fall from a high between month-ends; the dollar figure is that fall on $100,000 at the high.</p>
      <div class="ga-tiles">
{tiles(p, base)}
      </div>
    </div>

    <div class="ga-card" id="growth-chart-card-{p}">
      <h3 class="ga-h2">Value of $100,000, month by month</h3>
      <p class="ga-note">Showing the S&amp;P 500, cash, checking and inflation. Tap any other name to add its line, and tap again to remove it. Hover or tap the chart for any month.</p>
      <div class="ga-legend" id="legend-nominal-{p}" role="group" aria-label="Show or hide lines">
{legend(p, 'nominal')}
      </div>
      <div class="ga-axcap"><span>Value (USD)</span><span>Cumulative gain / loss</span></div>
      <div class="ga-chart dash-skeleton" id="growth-chart-{p}" data-draw="chart" data-source="growth_{p}"></div>
    </div>

    <div class="ga-card" id="real-chart-card-{p}">
      <h3 class="ga-h2">Buying power of $100,000, adjusted for inflation</h3>
      <p class="ga-sectake dash-skeleton" id="real-takeaway-{p}" data-draw="realtake">—</p>
      <p class="ga-note">Each value is divided by the rise in CPI since <span class="dash-skeleton" data-draw="pbase" data-source="growth_{p}" data-field="month" data-row="0">—</span>, so it reads in <span class="dash-skeleton" data-draw="pbase" data-source="growth_{p}" data-field="month" data-row="0">—</span> dollars. Above the dashed $100K line, an investment grew faster than prices; below it, it lost buying power.</p>
      <div class="ga-legend" id="legend-real-{p}" role="group" aria-label="Show or hide lines">
{legend(p, 'real')}
      </div>
      <div class="ga-axcap"><span>USD buying power (<span class="dash-skeleton" data-draw="pbase" data-source="growth_{p}" data-field="month" data-row="0">—</span> dollars)</span><span>Real gain / loss</span></div>
      <div class="ga-chart dash-skeleton" id="real-chart-{p}" data-draw="realchart" data-source="real_{p}"></div>
    </div>

    <div class="ga-card" id="tax-chart-card-{p}">
      <h3 class="ga-h2">After taxes and inflation</h3>
      <p class="ga-sectake dash-skeleton" id="tax-takeaway-{p}" data-draw="taxtake">—</p>
      <p class="ga-note">What $100,000 would be worth if sold at each month-end, after paying a 20% effective tax rate on any gain (losses aren’t taxed), in <span class="dash-skeleton" data-draw="pbase" data-source="growth_{p}" data-field="month" data-row="0">—</span> dollars. Above the dashed $100K line, an investment beat both taxes and inflation.</p>
      <div class="ga-legend" id="legend-aftertax-{p}" role="group" aria-label="Show or hide lines">
{legend(p, 'aftertax')}
      </div>
      <div class="ga-axcap"><span>After-tax buying power (<span class="dash-skeleton" data-draw="pbase" data-source="growth_{p}" data-field="month" data-row="0">—</span> dollars)</span><span>After-tax real gain / loss</span></div>
      <div class="ga-chart dash-skeleton" id="tax-chart-{p}" data-draw="taxchart" data-source="aftertax_{p}"></div>
    </div>

    <details class="ga-card ga-details" id="monthly-values-{p}">
      <summary>Monthly values for every month-end</summary>
      <div class="ga-seg" role="group" aria-label="Table units">
        <button type="button" class="ga-segbtn" data-unit="usd" aria-pressed="true">Dollar value</button>
        <button type="button" class="ga-segbtn" data-unit="pct" aria-pressed="false">Cumulative %</button>
        <button type="button" class="ga-segbtn" data-unit="real" aria-pressed="false">Buying power</button>
      </div>
      <div class="ga-tablewrap" data-unit-panel="usd">
        <table class="ga-table" id="table-usd-{p}" data-source="growth_{p}" data-row-key="month">
          {thead(ALL)}
          <tbody data-draw="rowsusd"></tbody>
        </table>
      </div>
      <div class="ga-tablewrap" data-unit-panel="pct" hidden>
        <table class="ga-table" id="table-pct-{p}" data-source="cumulative_{p}" data-row-key="month">
          {thead(ALL)}
          <tbody data-draw="rowspct"></tbody>
        </table>
      </div>
      <div class="ga-tablewrap" data-unit-panel="real" hidden>
        <p class="ga-tablecap">In <span class="dash-skeleton" data-draw="pbase" data-source="growth_{p}" data-field="month" data-row="0">—</span> dollars. Ends at the latest CPI month.</p>
        <table class="ga-table" id="table-real-{p}" data-source="real_{p}" data-row-key="month">
          {thead(ALL[:-1])}
          <tbody data-draw="rowsreal"></tbody>
        </table>
      </div>
    </details>
  </section>''')

tabs = '\n'.join(f'      <button type="button" class="ga-tab" data-target="p{p}" aria-pressed="{"true" if p == DEFAULT else "false"}">{ {"30y": "30 years", "20y": "20 years", "10y": "10 years", "5y": "5 years", "2023": "Since 2023", "2y": "2 years", "1y": "1 year"}[p] }</button>' for p, *_ in PERIODS)

NAMES = 'sp500:S&amp;P 500|nasdaq:Nasdaq-100|acwi:MSCI ACWI|balanced:60/40 portfolio|conservative:35/65 portfolio|cash:Cash Equivalents/Money Market/CDs|checking:Checking (0.02%)|agg:Bonds (Agg)|jpst:Short-term corp. bonds'
OPTS = '\n'.join(f'          <option value="{k}"{" selected" if k == "sp500" else ""}>{n}</option>' for k, n in [x.split(':', 1) for x in NAMES.split('|')])
rsections = []
for p, title, rng, aria, base in PERIODS:
    hidden = '' if p == DEFAULT else ' hidden'
    rsections.append(f'''  <section class="ga-period ga-rperiod" id="r{p}" data-period="{p}" data-names="{NAMES}" aria-label="Risk, {title}"{hidden}>
    <header id="rhead-{p}">
      <h2 class="ga-ptitle">{title}: risk and drawdowns</h2>
      <p class="ga-sub">Month-end values from <span class="dash-skeleton" data-draw="pstart" data-source="growth_{p}" data-field="month" data-row="0">—</span> to <span class="dash-skeleton" data-draw="pend" data-source="growth_{p}" data-field="month">—</span> · total returns with income reinvested</p>
    </header>

    <div class="ga-card gr-card" id="risk-reward-card-{p}">
      <h3 class="ga-h2">Worst drop vs. return per year</h3>
      <p class="ga-sectake dash-skeleton" id="risk-takeaway-{p}" data-draw="risktake">—</p>
      <p class="ga-note">Left: the biggest fall from a previous high at any point in the period, with when it happened and when it got back. Right: the average return per year over the whole period. The dashed line is inflation. Dollar figures show what each drop means for a $100,000 portfolio at its high.</p>
      <div class="gr-grid gr-headrow" aria-hidden="true"><span></span><span class="gr-hl">Worst drop</span><span class="gr-hr">Return per year</span></div>
      <div class="gr-chart dash-skeleton" id="risk-chart-{p}" data-draw="riskchart" data-source="risk_{p}"></div>
    </div>

    <div class="ga-card" id="year-card-{p}">
      <h3 class="ga-h2">Each year: return vs. biggest drop within the year</h3>
      <div class="gr-controls"><label class="gr-sel-label" for="yearsel-{p}">Investment</label>
        <select class="dash-select ga-yearsel" id="yearsel-{p}">
{OPTS}
        </select>
      </div>
      <p class="ga-sectake dash-skeleton" id="year-takeaway-{p}" data-draw="yeartake">—</p>
      <div class="ga-legend gr-legend"><span class="ga-leg-static gr-key"><span class="gr-key-bar"></span>Calendar-year return</span><span class="ga-leg-static gr-key"><span class="gr-key-dot"></span>Biggest drop within the year</span></div>
      <div class="ga-chart dash-skeleton" id="year-chart-{p}" data-draw="yearchart" data-source="years_{p}"></div>
      <p class="ga-note" data-draw="ytdnote" data-source="years_{p}" data-field="end_month"></p>
    </div>

    <div class="ga-card" id="drops-card-{p}">
      <h3 class="ga-h2">Three biggest drops and what caused them</h3>
      <div class="gr-controls"><label class="gr-sel-label" for="ddsel-{p}">Investment</label>
        <select class="dash-select ga-ddsel" id="ddsel-{p}">
{OPTS}
        </select>
      </div>
      <p class="ga-note">Each drop runs from a high to its lowest month-end before the investment got back above that high. Dollar figures apply the drop to $100,000 at the high.</p>
      <div class="dd-list dash-skeleton" id="drops-{p}" data-draw="ddlist" data-source="drops_{p}"></div>
    </div>

    <p class="ga-note gr-method">Drops are measured between month-end values, so falls that reversed within a month look smaller here. For example, the S&amp;P 500 fell 34% from its February 2020 high to its March 23 low, but 20% at the March month-end; in 2007–09 it fell 55% at the daily low and 51% at month-ends.</p>
  </section>''')
rtabs = '\n'.join(f'      <button type="button" class="ga-tab" data-target="r{p}" aria-pressed="{"true" if p == DEFAULT else "false"}">{ {"30y": "30 years", "20y": "20 years", "10y": "10 years", "5y": "5 years", "2023": "Since 2023", "2y": "2 years", "1y": "1 year"}[p] }</button>' for p, *_ in PERIODS)

html = f'''<meta name="dash-one-writer">
<meta name="dash-form" content="dashboard">
<link rel="stylesheet" href="style.css">

<div class="ga">
  <header class="ga-top" id="header">
    <h1 class="ga-title">Growth of $100,000: stocks, bonds, cash and inflation</h1>
    <p class="ga-sub">Each view starts with $100,000 and reinvests all dividends and interest.</p>
    <div class="ga-tabs ga-viewtabs" id="view-tabs" role="group" aria-label="View">
      <button type="button" class="ga-tab ga-vtab" data-view="returns" aria-pressed="true">Returns</button>
      <button type="button" class="ga-tab ga-vtab" data-view="risk" aria-pressed="false">Risk &amp; drawdowns</button>
    </div>
  </header>

  <div class="ga-view" id="view-returns" data-view="returns">
    <div class="ga-tabs" id="period-tabs" role="group" aria-label="Time period">
{tabs}
    </div>

{chr(10).join(sections)}
  </div>

  <div class="ga-view" id="view-risk" data-view="risk" hidden>
    <p class="ga-sub">How far each investment fell from a previous high along the way, next to what it earned. Pick a period.</p>
    <div class="ga-tabs" id="risk-period-tabs" role="group" aria-label="Time period">
{rtabs}
    </div>

{chr(10).join(rsections)}
  </div>

  <details class="ga-card ga-details ga-about" id="about-data">
    <summary>How these numbers were built</summary>
    <ul>
      <li><b>S&amp;P 500:</b> iShares Core S&amp;P 500 ETF (IVV) total return at NAV, dividends reinvested. Tracks the index within its 0.03% fee. Before the fund launched in May 2000 (30-year view only), month-end S&amp;P 500 index changes plus dividends stand in, with dividends set so each calendar year matches S&amp;P’s published total return (1997: 33.36%, 1998: 28.58%, 1999: 21.04%).</li>
      <li><b>Nasdaq-100:</b> Nasdaq-100 Total Return Index (XNDX), dividends reinvested, month-end values from FRED (series NASDAQXNDX). This is the index itself with no fund fee, so a fund such as QQQ would trail it slightly. The total-return index starts in March 1999, so the 30-year view uses the Nasdaq-100 price index (FRED series NASDAQ100) before then, leaving out dividends that were well under 1% a year.</li>
      <li><b>MSCI ACWI:</b> iShares MSCI ACWI ETF (ACWI) total return at NAV, dividends reinvested, net of fund fees. The MSCI All Country World Index covers large- and mid-cap stocks in developed and emerging markets, nearly two-thirds of it U.S. (63.6% in MSCI’s August 2026 factsheet). Before the fund launched in March 2008 (20-year view only), a monthly-rebalanced blend of iShares S&amp;P 500, MSCI EAFE and MSCI Emerging Markets funds (44% / 47% / 9%) stands in, adjusted so 2007 matches MSCI’s published ACWI return of 11.66%. That blend tracked the ACWI fund within about 0.3% a month in 2008–2013. For December 1996 to November 2006 (30-year view only), monthly returns come from Fama/French developed- and emerging-market stock returns (Kenneth French Data Library), weighted 94% / 6%, adjusted so each year matches MSCI World’s published return for 1997–2000 and MSCI ACWI’s for 2001–2006. Checked against 2001–2005, the method landed within 0.5 percentage points of ACWI’s published yearly returns.</li>
      <li><b>Checking account:</b> $100,000 left in checking earning 0.02% APY, compounded monthly, with no fees or withdrawals.</li>
      <li><b>Bonds:</b> iShares Core U.S. Aggregate Bond ETF (AGG) total return at NAV with every interest payment reinvested, which tracks the Bloomberg U.S. Aggregate Bond Index within its 0.03% fee. Before the fund’s first full month (October 2003; 30-year view only), monthly returns are estimated from month-end 5-year Treasury yields (FRED series DGS5), adjusted so each quarter matches a large total bond market index fund’s published quarterly return and each calendar year matches the index’s published return (1997: 9.65%, 1998: 8.69%, 1999: −0.82%, 2000: 11.63%, 2001: 8.44%, 2002: 10.26%, 2003: 4.10%). The month-to-month path of those years is an estimate.</li>
      <li><b>Short-term corporate bonds:</b> the iShares Short-Term Corporate Bond ETF (IGSB) total return at NAV, monthly income reinvested, net of its 0.04% fee. Since 2018 it has tracked the ICE BofA 1–5 Year US Corporate Index: investment-grade U.S. corporate bonds maturing in 1 to 5 years. Before that, as the iShares 1-3 Year Credit Bond ETF, it held investment-grade bonds maturing in 1 to 3 years, mostly corporate. The fund began in January 2007. Before its first full month (February 2007), monthly returns are estimated from month-end 3-year Treasury yields (FRED series DGS3), adjusted so each quarter and calendar year matches a large short-term investment-grade bond fund’s published returns (for example 1998: 6.63%, 2002: 5.12%, 2006: 5.02%).</li>
      <li><b>60/40 and 35/65 portfolios:</b> 60% or 35% in the S&amp;P 500 line with the rest in the bond (Agg) line, rebalanced back to target at every month-end. No trading costs or taxes.</li>
      <li><b>Cash Equivalents/Money Market/CDs:</b> a large U.S. government money market fund, income reinvested. Actual monthly income per $1 share from Jan 2025 on (except Feb 2025). Other months are estimated from the federal funds rate less the fund’s 0.11% expense ratio, scaled so each calendar year matches the fund’s published return (2009: 0.40%, 2010: 0.02%, 2011: 0.01%, 2012: 0.01%, 2013: 0.02%, 2014: 0.01%, 2015: 0.04%, 2016: 0.30%, 2017: 0.81%, 2018: 1.78%, 2019: 2.14%, 2020: 0.45%, 2021: 0.01%, 2022: 1.55%, 2023: 5.09%, 2024: 5.23%, 2025: 4.22%). Dec 2006 – 2008 are estimated the same way and calibrated to the fund’s published 5-year returns to Dec 2009 (3.14% a year) and to June 2012 (1.08% a year). For the 30-year view, Dec 1996 – Nov 2006 are estimated from the federal funds rate less the fund’s 0.29% expense ratio at the time, scaled to its published calendar-year returns (1996: 5.24%, 1997: 5.38%, 1998: 5.31%, 1999: 4.94%, 2000: 6.19%, 2001: 4.22%, 2002: 1.64%, 2003: 0.89%, 2004: 1.08%, 2005: 2.96%; 2006’s 4.84% is worked out from its published 5- and 10-year averages). If the newest month’s income isn’t posted yet, the prior month’s rate stands in until it is.</li>
      <li><b>CDs:</b> banks’ featured short-term CDs (often 4 to 9 months) have typically paid close to money market yields. There’s no public month-by-month history of those offers, but 6-month Treasury bills, whose yields featured CD rates have tended to follow, grew $100,000 to $139,044 over the 20 years, against $138,884 for the money market fund (FRED series TB6MS, held as a ladder of six bills). The average bank CD has paid far less: the FDIC national average for a 12-month CD was 1.81% in November 2026 (FRED NDR12MCD), so the CD rate you get depends on shopping for a featured or online rate.</li>
      <li><b>Inflation:</b> CPI-U, all items, U.S. city average, not seasonally adjusted (BLS series CUUR0000SA0, the index behind the BLS CPI Inflation Calculator; values checked against the BLS data API). October 2025 CPI was never published because of the federal shutdown, so that month is interpolated. Each month’s CPI comes out in the middle of the next month, so the CPI line and inflation-adjusted figures can end a month before the market values.</li>
      <li><b>Buying power:</b> month-end value × CPI(start month) ÷ CPI(that month).</li>
      <li><b>After taxes and inflation:</b> the month-end value less 20% of any gain over the starting $100,000, as if sold that month (no tax on losses, and no credit for them), then adjusted for inflation like the buying-power chart. A simplification: interest from cash, CDs and bonds is usually taxed every year as ordinary income, often above 20%, and stock dividends are taxed yearly too, so real-world results for those can be somewhat lower; retirement accounts are taxed differently.</li>
      <li><b>Risk &amp; drawdowns:</b> a drop is the fall from the highest earlier month-end value. “Worst drop” covers the whole period; “biggest drop within the year” runs from the prior December’s value through that year. “Three biggest drops” splits the period into separate episodes, each lasting until the value got back above its earlier high, and lists the three deepest of at least 1%; the notes on causes summarize news coverage from the time. Dollar drops apply the percentage to $100,000 at the high. Return per year is the compound annual growth rate. All from month-end values, so drops that reversed within a month look smaller than they were.</li>
      <li><b>Updates:</b> refreshed automatically around the 16th of each month, after the prior month’s CPI is released.</li>
      <li>Past performance does not predict future returns.</li>
    </ul>
  </details>

  <p class="ga-disclaimer">For educational purposes only; not investment advice or an offer to buy or sell any security. Past performance does not guarantee future results. Returns are hypothetical: they assume all income is reinvested, include fund expenses where a fund stands in for an index, and leave out advisory or trading costs; only the after-tax chart includes taxes, at an assumed 20% rate. You can’t invest directly in an index.</p>
</div>

<script src="app.js"></script>
'''
import pathlib
open(pathlib.Path(__file__).resolve().parent.parent / 'src' / 'index.html', 'w', encoding='utf-8').write(html)
print(len(html.encode()))

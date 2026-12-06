(function () {
  const KEYS = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst', 'cpi'];
  window.gaKeys = KEYS;
  window.gaHidden = window.gaHidden || {};
  window.gaHiddenSet = (p, chart) => {
    const id = p + ':' + chart;
    if (!window.gaHidden[id]) {
      window.gaHidden[id] = new Set(Array.from(document.querySelectorAll('[data-period="' + p + '"] .ga-leg[data-chart="' + chart + '"][aria-pressed="false"]'))
        .map((b) => b.getAttribute('data-series')));
    }
    return window.gaHidden[id];
  };
  window.gaSection = (el) => el.closest('[data-period]');
  window.gaPeriod = (el) => { const s = window.gaSection(el); return s ? s.getAttribute('data-period') : '5y'; };
  window.gaBase = (el) => { const d = dash.data('growth_' + window.gaPeriod(el)); return d.status === 'ok' && d.data.length ? window.gaFmtMonth(d.data[0].month) : ''; };
  const PAL = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'agg', 'jpst'];
  window.gaColor = (k) => (k === 'cpi' ? 'var(--color-fg)' : k === 'checking' ? 'var(--color-fg-muted)' : dash.colors[PAL.indexOf(k) % dash.colors.length]);
  // Close button for chart pop-ups (shown on touch screens); a tap outside the chart or Esc also closes them.
  window.gaTipClose = (tip, hide) => {
    tip._hide = hide;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ga-tip-x';
    b.setAttribute('aria-label', 'Close');
    b.textContent = '×';
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); hide(); });
    return b;
  };
  const closeTips = (except) => document.querySelectorAll('.ga-tip').forEach((t) => {
    if (!t.hidden && t._hide && !(except && t.parentNode && t.parentNode.contains(except))) t._hide();
  });
  document.addEventListener('pointerdown', (e) => closeTips(e.target));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTips(null); });
  window.gaName = (k) => {
    const el = document.querySelector('.ga-leg[data-series="' + k + '"] .ga-leg-name');
    return el ? el.textContent : k;
  };
  window.gaFmtUsd = (v) => (v == null ? '—' : '$' + d3.format(',.0f')(v));
  window.gaFmtPct = (v) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + d3.format(Math.abs(v) < 0.095 && v !== 0 ? '.2f' : ',.1f')(Math.abs(v)) + '%');
  window.gaFmtMonth = (m) => d3.utcFormat('%b %Y')(d3.utcParse('%Y-%m')(m));
  window.gaNum = (v) => (v == null || v === '' ? null : +v);

  document.querySelectorAll('.ga-sw[data-series]').forEach((sw) => { sw.style.color = window.gaColor(sw.getAttribute('data-series')); });

  document.querySelectorAll('.ga-leg[data-series]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-series');
      const chart = btn.getAttribute('data-chart') || 'nominal';
      const set = window.gaHiddenSet(window.gaPeriod(btn), chart);
      const on = btn.getAttribute('aria-pressed') === 'true';
      btn.setAttribute('aria-pressed', on ? 'false' : 'true');
      if (on) set.add(k); else set.delete(k);
      dash.draw({ real: 'realchart', aftertax: 'taxchart' }[chart] || 'chart');
    });
  });

  document.querySelectorAll('.ga-segbtn[data-unit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const scope = window.gaSection(btn) || document;
      const unit = btn.getAttribute('data-unit');
      scope.querySelectorAll('.ga-segbtn[data-unit]').forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      scope.querySelectorAll('[data-unit-panel]').forEach((p) => { p.hidden = p.getAttribute('data-unit-panel') !== unit; });
    });
  });

  function openView(view) {
    document.querySelectorAll('.ga-view').forEach((v) => { v.hidden = v.getAttribute('data-view') !== view; });
    document.querySelectorAll('.ga-vtab[data-view]').forEach((t) => t.setAttribute('aria-pressed', t.getAttribute('data-view') === view ? 'true' : 'false'));
  }
  function openPeriod(id, link) {
    const target = document.getElementById(id);
    if (!target || !target.classList.contains('ga-period')) return;
    const view = target.closest('.ga-view');
    if (view) openView(view.getAttribute('data-view'));
    const scope = view || document;
    scope.querySelectorAll('.ga-period').forEach((s) => { s.hidden = s.id !== id; });
    scope.querySelectorAll('.ga-tab[data-target]').forEach((t) => t.setAttribute('aria-pressed', t.getAttribute('data-target') === id ? 'true' : 'false'));
    if (link) dash.setLink(id);
  }
  document.querySelectorAll('.ga-tab[data-target]').forEach((t) => {
    t.addEventListener('click', () => openPeriod(t.getAttribute('data-target'), true));
  });
  document.querySelectorAll('.ga-vtab[data-view]').forEach((t) => {
    t.addEventListener('click', () => {
      const view = t.getAttribute('data-view');
      openView(view);
      const box = document.querySelector('.ga-view[data-view="' + view + '"]');
      const open = box ? Array.from(box.querySelectorAll('.ga-period')).find((s) => !s.hidden) : null;
      if (open) dash.setLink(open.id);
    });
  });
  document.querySelectorAll('.ga-yearsel').forEach((sel) => {
    sel.addEventListener('change', () => { dash.draw('yearchart'); dash.draw('yeartake'); });
  });
  document.querySelectorAll('.ga-ddsel').forEach((sel) => {
    sel.addEventListener('change', () => dash.draw('ddlist'));
  });
  const hash = (location.hash || '').replace('#', '');
  if (hash) openPeriod(hash, false);

  let saved = null;
  window.addEventListener('beforeprint', () => {
    if (saved) return;
    saved = {
      periods: Array.from(document.querySelectorAll('.ga-period')).map((s) => s.hidden),
      views: Array.from(document.querySelectorAll('.ga-view')).map((v) => v.hidden),
      details: Array.from(document.querySelectorAll('.ga-details')).map((d) => d.open),
    };
    document.querySelectorAll('.ga-period').forEach((s) => { s.hidden = false; });
    document.querySelectorAll('.ga-view').forEach((v) => { v.hidden = false; });
    document.querySelectorAll('.ga-details').forEach((d) => { d.open = true; });
  });
  window.addEventListener('afterprint', () => {
    if (!saved) return;
    document.querySelectorAll('.ga-period').forEach((s, i) => { s.hidden = saved.periods[i]; });
    document.querySelectorAll('.ga-view').forEach((v, i) => { v.hidden = saved.views[i]; });
    document.querySelectorAll('.ga-details').forEach((d, i) => { d.open = saved.details[i]; });
    saved = null;
  });
})();

['30y', '20y', '10y', '5y', '2023', '2y', '1y'].forEach((p) => {
  const label = { '30y': 'last 30 years', '20y': 'last 20 years', '10y': 'last 10 years', '5y': 'last 5 years', '2023': 'since 2023', '2y': 'last 2 years', '1y': 'last 12 months' }[p];
  dash.calc('summary_' + p, {
    inputs: ['growth_' + p],
    title: 'Result by asset class, ' + label,
    description: 'Last month-end value of the $100K, total and annualized % change, and buying power and real % change at the latest CPI month.',
    fn: (growth) => {
      const num = (v) => (v == null || v === '' ? null : +v);
      const keys = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst', 'cpi'];
      const start = growth[0];
      let cpiEnd = null;
      growth.forEach((r) => { if (num(r.cpi) != null) cpiEnd = r; });
      return keys.map((k) => {
        let last = null;
        growth.forEach((r) => { if (num(r[k]) != null) last = r; });
        const [y0, m0] = start.month.split('-').map(Number);
        const [y1, m1] = last.month.split('-').map(Number);
        const years = ((y1 - y0) * 12 + (m1 - m0)) / 12;
        const ratio = num(last[k]) / num(start[k]);
        const realValue = cpiEnd ? num(cpiEnd[k]) * num(start.cpi) / num(cpiEnd.cpi) : null;
        return {
          series: k,
          end_month: last.month,
          end_value: Math.round(num(last[k])),
          cum_pct: Math.round((ratio - 1) * 10000) / 100,
          cagr_pct: Math.round((Math.pow(ratio, 1 / years) - 1) * 10000) / 100,
          cpi_month: cpiEnd ? cpiEnd.month : null,
          pct_through_cpi_month: cpiEnd ? Math.round((num(cpiEnd[k]) / num(start[k]) - 1) * 1000) / 10 : null,
          real_end_value: realValue == null ? null : Math.round(realValue),
          real_cum_pct: realValue == null ? null : Math.round((realValue / num(start[k]) - 1) * 1000) / 10,
        };
      });
    },
  });
  dash.calc('cumulative_' + p, {
    inputs: ['growth_' + p],
    title: 'Cumulative % change by month, ' + label,
    description: 'Each month-end value as a % gain or loss on the starting $100K.',
    fn: (growth) => {
      const num = (v) => (v == null || v === '' ? null : +v);
      const keys = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst', 'cpi'];
      const start = growth[0];
      return growth.map((r) => {
        const o = { month: r.month };
        keys.forEach((k) => { o[k] = num(r[k]) == null ? null : Math.round((num(r[k]) / num(start[k]) - 1) * 1000) / 10; });
        return o;
      });
    },
  });
  dash.calc('real_' + p, {
    inputs: ['growth_' + p],
    title: 'Buying power of $100K by month, ' + label,
    description: 'Each month-end value times CPI at the start divided by CPI that month, in start-month dollars. Ends at the latest CPI month.',
    fn: (growth) => {
      const num = (v) => (v == null || v === '' ? null : +v);
      const keys = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst'];
      const cpi0 = num(growth[0].cpi);
      return growth.filter((r) => num(r.cpi) != null).map((r) => {
        const o = { month: r.month };
        keys.forEach((k) => { o[k] = num(r[k]) == null ? null : Math.round(num(r[k]) * cpi0 / num(r.cpi)); });
        return o;
      });
    },
  });
  dash.calc('aftertax_' + p, {
    inputs: ['growth_' + p],
    title: 'After a 20% tax on gains and inflation, by month, ' + label,
    description: 'What $100K would be worth if sold at each month-end: the value less a 20% effective tax on any gain over the start (no tax on losses), then times CPI at the start divided by CPI that month, in start-month dollars. Ends at the latest CPI month.',
    fn: (growth) => {
      const num = (v) => (v == null || v === '' ? null : +v);
      const keys = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst'];
      const tax = 0.2;
      const cpi0 = num(growth[0].cpi);
      return growth.filter((r) => num(r.cpi) != null).map((r) => {
        const o = { month: r.month };
        keys.forEach((k) => {
          const v = num(r[k]), b = num(growth[0][k]);
          o[k] = v == null ? null : Math.round((v - tax * Math.max(0, v - b)) * cpi0 / num(r.cpi));
        });
        return o;
      });
    },
  });
});

(function () {
  function settle(el, d) {
    if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    else el.classList.add('dash-skeleton');
  }
  function summary(el) { return dash.data('summary_' + window.gaPeriod(el)); }
  function row(d, k) { return d.status === 'ok' && Array.isArray(d.data) ? d.data.find((r) => r.series === k) : null; }
  function marker(parts, p) {
    return (series, field, text) => {
      const n = document.createElement('b');
      n.setAttribute('data-source', 'summary_' + p);
      n.setAttribute('data-field', field);
      n.setAttribute('data-where', 'series=' + series);
      n.textContent = text;
      parts.push(n);
    };
  }

  dash.draw('endval', (el) => {
    const d = summary(el); settle(el, d);
    const r = row(d, el.getAttribute('data-series'));
    el.textContent = r ? window.gaFmtUsd(r.end_value) : (d.status === 'error' ? 'Couldn’t load' : '—');
  });
  dash.draw('cumpct', (el) => {
    const d = summary(el); settle(el, d);
    const k = el.getAttribute('data-series');
    const r = row(d, k);
    el.textContent = r ? window.gaFmtPct(r.cum_pct) : '—';
    el.classList.remove('ga-good', 'ga-bad');
    if (r && k !== 'cpi') el.classList.add(r.cum_pct >= 0 ? 'ga-good' : 'ga-bad');
  });
  dash.draw('realpct', (el) => {
    const d = summary(el); settle(el, d);
    const r = row(d, el.getAttribute('data-series'));
    el.textContent = r && r.real_cum_pct != null ? window.gaFmtPct(r.real_cum_pct) : '—';
    el.classList.remove('ga-good', 'ga-bad');
    if (r && r.real_cum_pct != null) el.classList.add(r.real_cum_pct >= 0 ? 'ga-good' : 'ga-bad');
  });
  dash.draw('cagr', (el) => {
    const d = summary(el); settle(el, d);
    const r = row(d, el.getAttribute('data-series'));
    el.textContent = r ? window.gaFmtPct(r.cagr_pct) : '—';
  });
  dash.draw('tiledd', (el) => {
    const p = window.gaPeriod(el);
    const d = dash.data('risk_' + p); settle(el, d);
    const k = el.getAttribute('data-series');
    const r = row(d, k);
    if (!r) { el.textContent = d.status === 'error' ? 'Couldn’t load' : '—'; return; }
    const mk = (field, text) => {
      const n = document.createElement('b');
      n.setAttribute('data-source', 'risk_' + p);
      n.setAttribute('data-field', field);
      n.setAttribute('data-where', 'series=' + k);
      n.textContent = text;
      return n;
    };
    const pct = mk('worst_drop_pct', window.gaFmtPct(r.worst_drop_pct));
    if (r.worst_drop_pct < 0) pct.className = 'ga-bad';
    const usd = mk('worst_drop_usd', (r.worst_drop_usd < 0 ? '−' : '') + window.gaFmtUsd(Math.abs(r.worst_drop_usd)));
    const wrap = document.createElement('span');
    wrap.className = 'ga-dd-usd';
    wrap.append('(', usd, ')');
    el.replaceChildren(pct, document.createTextNode(' '), wrap);
  });
  dash.draw('cpimonth', (el) => {
    const d = summary(el); settle(el, d);
    const r = row(d, 'cpi');
    el.textContent = r ? window.gaFmtMonth(r.end_month) : '—';
  });

  function periodData(el) { return dash.data('growth_' + window.gaPeriod(el)); }
  const monthEnd = (m) => d3.utcFormat('%b %-d, %Y')(d3.utcDay.offset(d3.utcMonth.offset(d3.utcParse('%Y-%m')(m), 1), -1));
  dash.draw('pstart', (el) => {
    const d = periodData(el); settle(el, d);
    el.textContent = d.status === 'ok' && d.data.length ? monthEnd(d.data[0].month) : '—';
  });
  dash.draw('pend', (el) => {
    const d = periodData(el); settle(el, d);
    el.textContent = d.status === 'ok' && d.data.length ? monthEnd(d.data[d.data.length - 1].month) : '—';
  });
  dash.draw('pbase', (el) => {
    const d = periodData(el); settle(el, d);
    el.textContent = d.status === 'ok' && d.data.length ? window.gaFmtMonth(d.data[0].month) : '—';
  });

  dash.draw('takeaway', (el) => {
    const p = window.gaPeriod(el);
    const d = summary(el); settle(el, d);
    if (d.status !== 'ok' || !Array.isArray(d.data)) {
      el.textContent = d.status === 'error' ? 'The data couldn’t be loaded.' : '—';
      return;
    }
    const rows = d.data;
    const inv = rows.filter((r) => r.series !== 'cpi').slice().sort((a, b) => b.end_value - a.end_value);
    const best = inv[0], worst = inv[inv.length - 1];
    const cash = rows.find((r) => r.series === 'cash');
    const cpi = rows.find((r) => r.series === 'cpi');
    const parts = [];
    const t = (s) => parts.push(document.createTextNode(s));
    const b = marker(parts, p);
    t(window.gaName(best.series) + ' did best, turning $100,000 into ');
    b(best.series, 'end_value', window.gaFmtUsd(best.end_value));
    t(' (');
    b(best.series, 'cum_pct', window.gaFmtPct(best.cum_pct));
    t('). ' + window.gaName(worst.series) + ' did worst, ending at ');
    b(worst.series, 'end_value', window.gaFmtUsd(worst.end_value));
    t(' (');
    b(worst.series, 'cum_pct', window.gaFmtPct(worst.cum_pct));
    t('). Through ' + window.gaFmtMonth(cpi.end_month) + ', the latest CPI month, prices rose ');
    b('cpi', 'cum_pct', d3.format('.1f')(cpi.cum_pct) + '%');
    t(' while ' + window.gaName('cash') + ' earned ');
    b('cash', 'pct_through_cpi_month', d3.format('.1f')(cash.pct_through_cpi_month) + '%');
    const diff = cash.pct_through_cpi_month - cpi.cum_pct;
    t(Math.abs(diff) < 0.5 ? ', roughly keeping pace with inflation.' : diff > 0 ? ', staying ahead of inflation.' : diff > -5 ? ', slightly behind inflation.' : ', well behind inflation.');
    el.replaceChildren(...parts);
  });

  dash.draw('realtake', (el) => {
    const p = window.gaPeriod(el);
    const base = window.gaBase(el);
    const d = summary(el); settle(el, d);
    if (d.status !== 'ok' || !Array.isArray(d.data)) {
      el.textContent = d.status === 'error' ? 'The data couldn’t be loaded.' : '—';
      return;
    }
    const inv = d.data.filter((r) => r.series !== 'cpi' && r.real_end_value != null).slice().sort((a, b) => b.real_end_value - a.real_end_value);
    if (!inv.length) { el.textContent = '—'; return; }
    const best = inv[0];
    const losers = inv.filter((r) => r.real_cum_pct < 0);
    const parts = [];
    const t = (s) => parts.push(document.createTextNode(s));
    const b = marker(parts, p);
    t(window.gaName(best.series) + ' led: by ' + window.gaFmtMonth(best.cpi_month) + ' its $100,000 had the buying power of ');
    b(best.series, 'real_end_value', window.gaFmtUsd(best.real_end_value));
    t(' in ' + base + ' dollars (');
    b(best.series, 'real_cum_pct', window.gaFmtPct(best.real_cum_pct));
    t(' after inflation).');
    if (losers.length) {
      losers.forEach((r, i) => {
        t(i === 0 ? ' ' : i === losers.length - 1 ? (losers.length > 2 ? ', and ' : ' and ') : ', ');
        t(window.gaName(r.series) + ' fell to ');
        b(r.series, 'real_end_value', window.gaFmtUsd(r.real_end_value));
        t(' (');
        b(r.series, 'real_cum_pct', window.gaFmtPct(r.real_cum_pct));
        t(')');
      });
      t(losers.length === 1 ? ', losing buying power.' : losers.length === 2 ? ', both losing buying power.' : ', each losing buying power.');
    } else {
      t(' Every option kept ahead of inflation.');
    }
    el.replaceChildren(...parts);
  });

  function tableDraw(kind, keys, fmt) {
    return (tb) => {
      const d = dash.data(kind + '_' + window.gaPeriod(tb));
      if (d.status !== 'ok' || !Array.isArray(d.data)) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = keys.length + 1;
        td.textContent = d.status === 'error' ? 'The data couldn’t be loaded.' : 'Loading…';
        tr.appendChild(td);
        tb.replaceChildren(tr);
        return;
      }
      const rows = d.data.slice().reverse();
      tb.replaceChildren(...rows.map((r) => {
        const tr = document.createElement('tr');
        tr.setAttribute('data-key', encodeURIComponent(r.month));
        const c0 = document.createElement('td');
        c0.textContent = window.gaFmtMonth(r.month);
        tr.appendChild(c0);
        keys.forEach((k) => {
          const td = document.createElement('td');
          td.textContent = fmt(window.gaNum(r[k]));
          tr.appendChild(td);
        });
        return tr;
      }));
    };
  }
  const ALL = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst', 'cpi'];
  dash.draw('rowsusd', tableDraw('growth', ALL, (v) => window.gaFmtUsd(v)));
  dash.draw('rowspct', tableDraw('cumulative', ALL, (v) => window.gaFmtPct(v)));
  dash.draw('rowsreal', tableDraw('real', ALL.slice(0, 9), (v) => window.gaFmtUsd(v)));
})();

window.gaChart = function (el, cfg) {
  const p = window.gaPeriod(el);
  const d = dash.data(cfg.kind + '_' + p);
  if (d.status !== 'loading') el.classList.remove('dash-skeleton');
  if (d.status !== 'ok' || !Array.isArray(d.data) || !d.data.length) {
    if (d.status === 'loading') { el.replaceChildren(); return; }
    const m = document.createElement('div');
    m.className = 'ga-msg';
    m.textContent = d.status === 'error' ? 'This chart couldn’t load its data.' : '—';
    el.replaceChildren(m);
    return;
  }
  const sec = window.gaSection(el);
  const fmtLong = (m) => d3.utcFormat('%B %Y')(d3.utcParse('%Y-%m')(m));
  const periodLabel = sec ? 'from ' + fmtLong(d.data[0].month) + ' to ' + fmtLong(d.data[d.data.length - 1].month) : '';
  const baseLabel = window.gaBase(el);
  const parseM = d3.utcParse('%Y-%m');
  const rows = d.data.map((r) => {
    const o = { month: r.month, date: parseM(r.month) };
    cfg.keys.forEach((k) => { o[k] = window.gaNum(r[k]); });
    return o;
  });
  const base = rows[0];
  const hidden = window.gaHiddenSet(p, cfg.id);
  const shown = cfg.keys.filter((k) => !hidden.has(k));

  const W = Math.max(280, el.clientWidth || 600);
  const H = Math.round(Math.max(280, Math.min(440, W * 0.55)));
  el.replaceChildren();

  const svg = d3.select(el).append('svg')
    .attr('viewBox', `0 0 ${W} ${H}`)
    .attr('height', H)
    .attr('role', 'img')
    .attr('aria-label', cfg.aria + ' ' + periodLabel + '.');

  const pool = shown.length ? shown : cfg.keys;
  let lo = d3.min(pool, (k) => d3.min(rows, (r) => r[k]));
  let hi = d3.max(pool, (k) => d3.max(rows, (r) => r[k]));
  lo = Math.min(lo, 100000); hi = Math.max(hi, 100000);
  const nT = H < 320 ? 5 : 7;
  const y = d3.scaleLinear().domain([lo, hi]).nice(nT);
  const yTicks = y.ticks(nT);
  const fmtUsdShort = (v) => '$' + d3.format(',.0f')(v / 1000) + 'K';
  const fmtPctAxis = (v) => { const q = Math.round((v / 100000 - 1) * 100); return (q > 0 ? '+' : q < 0 ? '−' : '') + Math.abs(q) + '%'; };

  const probe = svg.append('g').attr('class', 'tick');
  const measure = (s) => { const tx = probe.append('text').text(s); const w = tx.node().getComputedTextLength(); tx.remove(); return w; };
  const leftW = d3.max(yTicks, (v) => measure(fmtUsdShort(v))) || 40;
  const rightW = d3.max(yTicks, (v) => measure(fmtPctAxis(v))) || 36;
  probe.remove();

  const M = { top: 10, right: Math.ceil(rightW) + 12, bottom: 28, left: Math.ceil(leftW) + 12 };
  const iw = W - M.left - M.right;
  const perMonth = iw / Math.max(1, rows.length - 1);
  const twoTier = perMonth >= 10;
  if (twoTier) M.bottom = 46;
  const ih = H - M.top - M.bottom;
  y.range([M.top + ih, M.top]);
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => r.date)).range([M.left, M.left + iw]);

  svg.append('g').attr('class', 'ga-grid').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).tickValues(yTicks).tickSize(-iw).tickFormat(''));

  svg.append('line').attr('x1', M.left).attr('x2', M.left + iw).attr('y1', y(100000)).attr('y2', y(100000))
    .style('stroke', 'var(--cds-chart-reference)')
    .attr('stroke-width', cfg.id !== 'nominal' ? 2 : 1)
    .attr('stroke-dasharray', cfg.id !== 'nominal' ? '6 4' : '3 3');

  svg.append('g').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(fmtUsdShort).tickSizeOuter(0))
    .call((g) => g.select('.domain').remove());
  svg.append('g').attr('transform', `translate(${M.left + iw},0)`)
    .call(d3.axisRight(y).tickValues(yTicks).tickFormat(fmtPctAxis).tickSizeOuter(0))
    .call((g) => g.select('.domain').remove());

  // x axis: a tick every month where there is room (every quarter or year when crowded)
  const months = rows.map((r) => r.date);
  const tickStep = perMonth >= 4 ? 1 : perMonth * 3 >= 4 ? 3 : 12;
  const tickVals = months.filter((dt, i) => i === 0 || dt.getUTCMonth() % tickStep === 0);
  const step = [1, 2, 3, 6, 12, 24, 36, 60].filter((s) => s % tickStep === 0).find((s) => perMonth * s >= 56) || 60;
  const fmtTick = step >= 12 ? d3.utcFormat('%Y') : d3.utcFormat('%b ’%y');
  const labeled = (dt) => (step >= 12 ? dt.getUTCMonth() === 0 && dt.getUTCFullYear() % (step / 12) === 0 : dt.getUTCMonth() % step === 0);
  const xg = svg.append('g').attr('transform', `translate(0,${M.top + ih})`)
    .call(d3.axisBottom(x).tickValues(tickVals).tickSize(4).tickSizeOuter(0).tickFormat((dt) => (twoTier ? d3.utcFormat('%b')(dt).charAt(0) : labeled(dt) ? fmtTick(dt) : '')));
  if (!twoTier) xg.selectAll('.tick').filter((dt) => labeled(dt)).select('line').attr('y2', 7);
  xg.selectAll('.tick text').each(function (dt) {
    const len = this.getComputedTextLength(); if (!len) return;
    const tx = x(dt);
    if (tx - len / 2 < 0) d3.select(this).attr('text-anchor', 'start').attr('x', -2);
    if (tx + len / 2 > W) d3.select(this).attr('text-anchor', 'end').attr('x', 2);
  });
  if (twoTier) {
    xg.selectAll('.tick').filter((dt, i) => i === 0 || dt.getUTCMonth() === 0).each(function (dt) {
      d3.select(this).select('line').attr('y2', 30);
      d3.select(this).append('text').attr('y', 22).attr('dy', '0.71em').attr('x', 4).attr('text-anchor', 'start').text(d3.utcFormat('%Y')(dt));
    });
  }

  const lines = svg.append('g');
  shown.forEach((k) => {
    const line = d3.line().defined((r) => r[k] != null).x((r) => x(r.date)).y((r) => y(r[k])).curve(d3.curveLinear);
    lines.append('path').datum(rows)
      .attr('fill', 'none')
      .attr('d', line)
      .style('stroke', window.gaColor(k))
      .attr('stroke-width', k === 'sp500' || k === 'nasdaq' || k === 'acwi' || k === 'balanced' ? 2.25 : 2)
      .attr('stroke-dasharray', k === 'cpi' ? '6 4' : k === 'checking' ? '2 3' : null)
      .attr('stroke-linejoin', 'round');
  });

  const focus = svg.append('g').style('display', 'none');
  const rule = focus.append('line').attr('y1', M.top).attr('y2', M.top + ih).style('stroke', 'var(--cds-chart-axis)');
  const dots = shown.map((k) => focus.append('circle').attr('r', 3.5).style('fill', window.gaColor(k)).style('stroke', 'var(--color-bg)').attr('stroke-width', 1.5));
  const tip = document.createElement('div');
  tip.className = 'ga-tip';
  tip.hidden = true;
  el.appendChild(tip);

  // The month-by-month (nominal) chart's pop-up adds a third figure: the change in buying power, i.e. the return
  // after inflation since the start of the period (value growth divided by CPI growth).
  const withReal = cfg.id === 'nominal' && cfg.keys.includes('cpi');
  const mkRow = (k, a, b, c, cCls) => {
    const r = document.createElement('div');
    r.className = 'ga-tip-row' + (withReal ? ' ga-tip-row3' : '');
    const sw = document.createElement('span'); sw.className = 'ga-sw' + (k === 'cpi' ? ' ga-dashed' : '') + (k === 'checking' ? ' ga-dotted' : ''); sw.style.color = window.gaColor(k);
    const nm = document.createElement('span'); nm.textContent = window.gaName(k);
    const c3 = document.createElement('span'); c3.textContent = a;
    const c4 = document.createElement('span'); c4.textContent = b;
    r.append(sw, nm, c3, c4);
    if (withReal) {
      const c5 = document.createElement('span'); c5.textContent = c || '';
      if (cCls) c5.className = cCls;
      r.appendChild(c5);
    }
    return r;
  };
  const colHead = () => {
    const r = document.createElement('div');
    r.className = 'ga-tip-row ga-tip-row3 ga-tip-cols';
    ['', '', 'Value', 'Total', 'Buying power/ inflation'].forEach((t) => { const s = document.createElement('span'); s.textContent = t; r.appendChild(s); });
    return r;
  };

  function show(i) {
    const r = rows[i];
    const px = x(r.date);
    focus.style('display', null);
    rule.attr('x1', px).attr('x2', px);
    shown.forEach((k, j) => {
      if (r[k] == null) dots[j].style('display', 'none');
      else dots[j].style('display', null).attr('cx', px).attr('cy', y(r[k]));
    });
    const head = document.createElement('div');
    head.className = 'ga-tip-h';
    head.textContent = d3.utcFormat('%B %Y')(r.date) + ' month-end' + (cfg.id === 'real' ? ' · ' + baseLabel + ' dollars' : cfg.id === 'aftertax' ? ' · after tax, in ' + baseLabel + ' dollars' : '');
    const cpiOk = withReal && r.cpi != null && base.cpi;
    const items = shown.filter((k) => r[k] != null).sort((a, b) => r[b] - r[a])
      .map((k) => {
        let c = '', cls = '';
        if (withReal && k !== 'cpi') {
          if (cpiOk) {
            const real = Math.round(((r[k] / base[k]) / (r.cpi / base.cpi) - 1) * 1000) / 10;
            c = window.gaFmtPct(real);
            cls = real > 0 ? 'ga-good' : real < 0 ? 'ga-bad' : '';
          } else c = '—';
        }
        return mkRow(k, window.gaFmtUsd(r[k]), window.gaFmtPct(Math.round((r[k] / base[k] - 1) * 1000) / 10), c, cls);
      });
    const missing = shown.filter((k) => r[k] == null).map((k) => mkRow(k, 'not yet released', ''));
    const note = [];
    if (withReal && !cpiOk && shown.some((k) => k !== 'cpi')) {
      const n = document.createElement('div');
      n.className = 'ga-tip-note';
      n.textContent = 'Buying power shows once this month’s CPI is released.';
      note.push(n);
    }
    tip.replaceChildren(window.gaTipClose(tip, hide), head, ...(withReal ? [colHead()] : []), ...items, ...missing, ...note);
    tip.hidden = false;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = px + 14;
    if (left + tw > W) left = px - tw - 14;
    if (left < 0) left = Math.max(0, Math.min(W - tw, px - tw / 2));
    tip.style.left = left + 'px';
    tip.style.top = Math.max(0, Math.min(H - th, M.top + 4)) + 'px';
  }
  function hide() { focus.style('display', 'none'); tip.hidden = true; }

  const bis = d3.bisector((r) => r.date).center;
  svg.append('rect')
    .attr('x', M.left).attr('y', M.top).attr('width', iw).attr('height', ih)
    .attr('fill', 'transparent')
    .style('touch-action', 'pan-y')
    .on('pointermove pointerdown', (ev) => {
      const [mx] = d3.pointer(ev);
      show(bis(rows, x.invert(mx)));
    })
    .on('pointerleave', (ev) => { if (ev.pointerType === 'mouse') hide(); });
};

dash.draw('chart', (el) => window.gaChart(el, {
  id: 'nominal',
  kind: 'growth',
  keys: ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst', 'cpi'],
  aria: 'Line chart of the value of $100,000 at each month-end for the S&P 500, the Nasdaq-100, the MSCI ACWI global stock index, a 60/40 portfolio, a 35/65 portfolio, cash equivalents (money market funds), a checking account at 0.02% APY, the Bloomberg U.S. Aggregate bond index, short-term corporate bonds, and CPI inflation,',
}));
dash.draw('realchart', (el) => window.gaChart(el, {
  id: 'real',
  kind: 'real',
  keys: ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst'],
  aria: 'Line chart of the inflation-adjusted buying power of $100,000 at each month-end for the S&P 500, the Nasdaq-100, the MSCI ACWI global stock index, a 60/40 portfolio, a 35/65 portfolio, cash equivalents (money market funds), a checking account at 0.02% APY, the Bloomberg U.S. Aggregate bond index and short-term corporate bonds, with a break-even line at $100,000,',
}));
dash.draw('taxchart', (el) => window.gaChart(el, {
  id: 'aftertax',
  kind: 'aftertax',
  keys: ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst'],
  aria: 'Line chart of what $100,000 would be worth after a 20% tax on gains and adjusted for inflation, if sold at each month-end, for the S&P 500, the Nasdaq-100, the MSCI ACWI global stock index, a 60/40 portfolio, a 35/65 portfolio, cash equivalents (money market funds), a checking account at 0.02% APY, the Bloomberg U.S. Aggregate bond index and short-term corporate bonds, with a break-even line at $100,000,',
}));
dash.draw('taxtake', (el) => {
  const p = window.gaPeriod(el);
  const d = dash.data('aftertax_' + p);
  if (d.status !== 'loading') el.classList.remove('dash-skeleton');
  if (d.status !== 'ok' || !Array.isArray(d.data) || !d.data.length) {
    el.textContent = d.status === 'error' ? 'The data couldn’t be loaded.' : '—';
    return;
  }
  const last = d.data[d.data.length - 1];
  const keys = window.gaKeys.filter((k) => k !== 'cpi' && last[k] != null);
  const sorted = keys.slice().sort((x, y) => last[y] - last[x]);
  const best = sorted[0];
  const losers = sorted.filter((k) => last[k] < 100000);
  const src = 'aftertax_' + p, where = 'month=' + last.month;
  const parts = [];
  const t = (s) => parts.push(document.createTextNode(s));
  const b = (k, text) => {
    const n = document.createElement('b');
    n.setAttribute('data-source', src); n.setAttribute('data-field', k); n.setAttribute('data-where', where);
    n.textContent = text; parts.push(n);
  };
  const pct = (v) => window.gaFmtPct(Math.round((v / 100000 - 1) * 1000) / 10);
  t('Selling at the end of ' + window.gaFmtMonth(last.month) + ' and paying 20% tax on the gain, ' + window.gaName(best) + ' would leave ');
  b(best, window.gaFmtUsd(last[best]));
  t(' in ' + window.gaBase(el) + ' dollars (' + pct(last[best]) + ' after taxes and inflation).');
  if (losers.length) {
    t(' ' + losers.length + ' of ' + keys.length + ' would leave less buying power than the $100,000 they started with: ');
    losers.forEach((k, i) => {
      if (i) t(i === losers.length - 1 ? (losers.length > 2 ? ', and ' : ' and ') : ', ');
      t(window.gaName(k) + ' ');
      b(k, window.gaFmtUsd(last[k]));
    });
    t('.');
  } else {
    t(' Every option stayed ahead of taxes and inflation.');
  }
  el.replaceChildren(...parts);
});

// ---------------- Risk & drawdowns ----------------
['30y', '20y', '10y', '5y', '2023', '2y', '1y'].forEach((p) => {
  const label = { '30y': 'last 30 years', '20y': 'last 20 years', '10y': 'last 10 years', '5y': 'last 5 years', '2023': 'since 2023', '2y': 'last 2 years', '1y': 'last 12 months' }[p];
  dash.calc('risk_' + p, {
    inputs: ['growth_' + p],
    title: 'Worst drop and return per year, ' + label,
    description: 'Largest fall from a previous high (month-end values), when it started, bottomed and recovered, and the compound annual return.',
    fn: (growth) => {
      const num = (v) => (v == null || v === '' ? null : +v);
      const keys = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst'];
      const [y0, m0] = growth[0].month.split('-').map(Number);
      return keys.map((k) => {
        const pts = growth.filter((r) => num(r[k]) != null).map((r) => [r.month, num(r[k])]);
        let peak = -Infinity, peakM = null, worst = 0, wPeak = null, wTrough = null, wPeakV = null;
        pts.forEach(([m, v]) => {
          if (v > peak) { peak = v; peakM = m; }
          const dd = v / peak - 1;
          if (dd < worst) { worst = dd; wPeak = peakM; wTrough = m; wPeakV = peak; }
        });
        let recovered = null;
        if (wTrough) {
          const i = pts.findIndex((q) => q[0] === wTrough);
          for (let j = i + 1; j < pts.length; j++) if (pts[j][1] >= wPeakV) { recovered = pts[j][0]; break; }
        }
        const last = pts[pts.length - 1];
        const [y1, m1] = last[0].split('-').map(Number);
        const years = ((y1 - y0) * 12 + (m1 - m0)) / 12;
        return {
          series: k,
          worst_drop_pct: Math.round(worst * 1000) / 10,
          worst_drop_usd: Math.round(worst * 1000) * 100 || 0,
          trough_value_usd: 100000 + (Math.round(worst * 1000) * 100 || 0),
          peak_month: wPeak,
          trough_month: wTrough,
          recovery_month: recovered,
          ann_return_pct: Math.round((Math.pow(last[1] / pts[0][1], 1 / years) - 1) * 1000) / 10,
        };
      });
    },
  });
  dash.calc('years_' + p, {
    inputs: ['growth_' + p],
    title: 'Calendar-year return and biggest drop within the year, ' + label,
    description: 'Each calendar year that starts inside the period: return from the prior December to that December (or the latest month), and the largest fall from a high in that window, from month-end values.',
    fn: (growth) => {
      const num = (v) => (v == null || v === '' ? null : +v);
      const keys = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst'];
      const idx = {};
      growth.forEach((r, i) => { idx[r.month] = i; });
      const y0 = Number(growth[0].month.slice(0, 4));
      const yN = Number(growth[growth.length - 1].month.slice(0, 4));
      const out = [];
      for (let y = y0; y <= yN; y++) {
        const s = idx[(y - 1) + '-12'];
        if (s == null) continue;
        const partial = idx[y + '-12'] == null;
        const e = partial ? growth.length - 1 : idx[y + '-12'];
        if (e <= s) continue;
        keys.forEach((k) => {
          let peak = -Infinity, worst = 0;
          for (let i = s; i <= e; i++) {
            const v = num(growth[i][k]);
            if (v == null) continue;
            if (v > peak) peak = v;
            worst = Math.min(worst, v / peak - 1);
          }
          out.push({
            key: y + '-' + k, year: y, series: k,
            ret_pct: Math.round((num(growth[e][k]) / num(growth[s][k]) - 1) * 1000) / 10,
            drop_pct: Math.round(worst * 1000) / 10,
            drop_usd: Math.round(worst * 1000) * 100 || 0,
            partial: partial, end_month: growth[e].month,
          });
        });
      }
      return out;
    },
  });
  dash.calc('drops_' + p, {
    inputs: ['growth_' + p],
    title: 'Three biggest drops and their causes, ' + label,
    description: 'Separate drawdown episodes from month-end values: each runs from a high to its lowest point before the value got back above that high. The three deepest of at least 1% per investment, with a short note on what was happening.',
    fn: (growth) => {
      const num = (v) => (v == null || v === '' ? null : +v);
      // What was going on during each drop, matched on the month it hit bottom (month-end values).
      // stock = stock indexes; mix = 60/40 and 35/65 (falls back to stock); bond = Agg and short-term corporate.
      const EV = [
        { from: '1998-07', to: '1998-10', stock: 'Russia defaulted on its debt and the giant hedge fund Long-Term Capital Management nearly collapsed, setting off a global scramble for safety. The Fed cut rates three times that fall.' },
        { from: '1999-02', to: '2000-05', bond: 'The Fed raised rates six times between June 1999 and May 2000 to cool a booming economy, pushing bond yields up.' },
        { from: '2000-09', to: '2003-03', stock: 'The dot-com bust: richly priced internet and tech stocks collapsed from March 2000. A recession, the 9/11 attacks and accounting scandals at Enron and WorldCom stretched the slide into late 2002.' },
        { from: '2001-11', to: '2002-04', bond: 'Yields jumped back from their post-9/11 lows as signs of recovery led investors to expect the Fed’s rate cuts to end.' },
        { from: '2003-07', to: '2003-09', bond: 'Yields leapt in mid-2003 as deflation fears faded and the economy picked up speed.' },
        { from: '2004-04', to: '2004-06', bond: 'Strong job growth in spring 2004 signaled the Fed would start raising rates, which it did in June.' },
        { from: '2008-02', to: '2009-06', stock: 'The global financial crisis: the U.S. housing bust spread through the banking system, Lehman Brothers failed in September 2008, and stocks bottomed in March 2009 in a deep recession.', bond: 'The financial crisis: investors fled to Treasuries, and corporate and mortgage bonds fell as the extra yield they paid hit record highs after Lehman Brothers failed in September 2008.' },
        { from: '2010-05', to: '2010-08', stock: 'Europe’s debt crisis, starting in Greece, and the May 2010 “flash crash” shook confidence in the recovery.' },
        { from: '2011-08', to: '2011-12', stock: 'Europe’s debt crisis spread to Italy and Spain, and S&P cut the U.S. government’s AAA credit rating in August 2011.' },
        { from: '2013-05', to: '2013-12', bond: 'The “taper tantrum”: yields jumped after the Fed said it might slow its bond buying.' },
        { from: '2015-08', to: '2016-02', stock: 'China’s slowdown and surprise currency devaluation, plus a collapse in oil prices, stoked fears of a global recession.' },
        { from: '2016-11', to: '2017-03', bond: 'Yields jumped after the November 2016 U.S. election on expectations of faster growth, tax cuts and more government spending.' },
        { from: '2018-02', to: '2018-03', stock: 'A sudden spike in volatility in February 2018, as fears of faster inflation and rate hikes ended a long calm stretch.' },
        { from: '2018-10', to: '2019-01', stock: 'The Fed kept raising rates while the U.S.–China trade war escalated; stocks had their worst December since 1931.' },
        { from: '2018-02', to: '2018-11', bond: 'The Fed raised rates four times in 2018, and the 10-year Treasury yield rose to its highest since 2011.' },
        { from: '2020-02', to: '2020-05', stock: 'The COVID-19 pandemic: lockdowns froze the economy and U.S. stocks fell about a third in five weeks before record Fed and government support sparked a rebound.', bond: 'The March 2020 “dash for cash”: as the pandemic hit, investors sold even high-quality corporate bonds until the Fed stepped in to buy them.' },
        { from: '2021-01', to: '2023-01', stock: 'The 2022 inflation shock: the Fed raised rates at the fastest pace in four decades and Russia invaded Ukraine. Highly valued tech stocks fell hardest.', mix: 'The 2022 inflation shock: as the Fed raised rates at the fastest pace in four decades, stocks and bonds fell together, so bonds gave little cushion.', bond: 'Inflation surged and the Fed raised rates at the fastest pace in four decades, lifting yields from record lows; 2022 was the worst year on record for U.S. investment-grade bonds.' },
        { from: '2023-02', to: '2023-03', bond: 'Strong job and inflation reports in February 2023 raised expectations for more Fed rate hikes.' },
        { from: '2023-08', to: '2023-11', stock: 'Long-term Treasury yields climbed to 16-year highs, the 10-year near 5%, as the Fed signaled rates would stay higher for longer and government borrowing swelled.', bond: 'Long-term Treasury yields climbed to 16-year highs, the 10-year near 5%, as the Fed signaled rates would stay higher for longer and government borrowing swelled.' },
        { from: '2024-04', to: '2024-05', stock: 'Hotter-than-expected inflation reports pushed expected Fed rate cuts further out; yields rose and stocks dipped in April 2024.', bond: 'Hotter-than-expected inflation reports pushed expected Fed rate cuts further out, and yields rose in early 2024.' },
        { from: '2024-12', to: '2025-01', stock: 'The Fed cut rates but signaled fewer cuts for 2025; long-term yields rose and stocks slipped in December 2024.', bond: 'The Fed cut rates but signaled fewer cuts for 2025, and long-term yields rose in December 2024.' },
        { from: '2025-02', to: '2025-05', stock: 'Tariff shock: worries about new U.S. tariffs built in early 2025, and sweeping tariffs announced on April 2 set off a sharp global sell-off until a 90-day pause sparked a rebound.', bond: 'Tariff turmoil in April 2025 briefly sent Treasury yields sharply higher as investors sold.' },
        { from: '2026-02', to: '2026-04', stock: 'U.S. and Israeli strikes on Iran and Iran’s retaliation sent oil prices soaring and revived inflation fears; U.S. stocks fell more than 5% in March 2026.' },
        { from: '2026-06', to: '2026-08', stock: 'Chip stocks fell sharply in July 2026 after a record run, as investors rotated out of the biggest AI winners.' },
        { from: '2026-03', to: '2026-10', bond: 'The oil shock from the Iran war revived inflation fears, and a global bond sell-off in September 2026 pushed the 10-year Treasury yield above 5%, its highest since 2007, as markets braced for a Fed rate hike.', mix: 'A global bond sell-off in September 2026 pushed the 10-year Treasury yield above 5%, its highest since 2007, weighing on bond-heavy portfolios.' },
        { from: '2026-10', to: '2027-01', stock: 'AI and chip stocks sold off as investors questioned lofty valuations and the pace of AI data-center spending, while worries about a Fed rate hike added pressure.' },
];
      const cause = (k, trough) => {
        const cls = k === 'agg' || k === 'jpst' ? 'bond' : k === 'balanced' || k === 'conservative' ? 'mix' : 'stock';
        const e = EV.find((x) => trough >= x.from && trough <= x.to && (x[cls] || (cls === 'mix' && x.stock)));
        return e ? (e[cls] || e.stock) : '';
      };
      const keys = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst'];
      const out = [];
      keys.forEach((k) => {
        const pts = growth.filter((r) => num(r[k]) != null).map((r) => [r.month, num(r[k])]);
        if (!pts.length) return;
        const eps = [];
        let peak = pts[0][1], peakM = pts[0][0], cur = null;
        pts.forEach(([m, v]) => {
          if (v >= peak) {
            if (cur) { cur.recovery = m; eps.push(cur); cur = null; }
            peak = v; peakM = m;
          } else {
            const dd = v / peak - 1;
            if (!cur) cur = { peak: peakM, trough: m, depth: dd };
            else if (dd < cur.depth) { cur.depth = dd; cur.trough = m; }
          }
        });
        if (cur) { cur.recovery = null; eps.push(cur); }
        eps.filter((e) => e.depth <= -0.01).sort((x, y) => x.depth - y.depth).slice(0, 3).forEach((e, i) => {
          out.push({
            key: k + '-' + (i + 1), series: k, rank: i + 1,
            drop_pct: Math.round(e.depth * 1000) / 10,
            drop_usd: Math.round(e.depth * 1000) * 100,
            trough_value_usd: 100000 + Math.round(e.depth * 1000) * 100,
            peak_month: e.peak, trough_month: e.trough, recovery_month: e.recovery,
            cause: cause(k, e.trough),
          });
        });
      });
      return out;
    },
  });
  dash.calc('yearstats_' + p, {
    inputs: ['years_' + p],
    title: 'Year-by-year summary, ' + label,
    description: 'Across full calendar years in the period: how many ended higher, the average biggest drop within a year, and the deepest one.',
    fn: (years) => {
      const keys = ['sp500', 'nasdaq', 'acwi', 'balanced', 'conservative', 'cash', 'checking', 'agg', 'jpst'];
      return keys.map((k) => {
        const full = years.filter((r) => r.series === k && !r.partial);
        let worst = null;
        full.forEach((r) => { if (!worst || r.drop_pct < worst.drop_pct) worst = r; });
        return {
          series: k,
          full_years: full.length,
          up_years: full.filter((r) => r.ret_pct > 0).length,
          avg_drop_pct: full.length ? Math.round(full.reduce((t, r) => t + r.drop_pct, 0) / full.length * 10) / 10 : null,
          avg_drop_usd: full.length ? Math.round(full.reduce((t, r) => t + r.drop_pct, 0) / full.length * 10) * 100 || 0 : null,
          worst_drop_pct: worst ? worst.drop_pct : null,
          worst_drop_usd: worst ? worst.drop_usd : null,
          worst_drop_year: worst ? worst.year : null,
        };
      });
    },
  });
});

(function () {
  function names(el) {
    const box = el.closest('[data-names]');
    const map = {};
    (box ? box.getAttribute('data-names') : '').split('|').forEach((pair) => {
      const i = pair.indexOf(':');
      if (i > 0) map[pair.slice(0, i)] = pair.slice(i + 1);
    });
    return map;
  }
  function mark(src, field, where, text) {
    const n = document.createElement('b');
    n.setAttribute('data-source', src);
    n.setAttribute('data-field', field);
    n.setAttribute('data-where', where);
    n.textContent = text;
    return n;
  }
  function selected(el) {
    const sec = window.gaSection(el);
    const sel = sec ? sec.querySelector('.ga-yearsel') : null;
    return sel && sel.value ? sel.value : 'sp500';
  }
  const fmtPct = (v) => window.gaFmtPct(v);
  const fmtLoss = (v) => (v == null ? '—' : (v < 0 ? '−' : '') + window.gaFmtUsd(Math.abs(v)));
  const fmtK = (v) => (v < 0 ? '−' : '') + '$' + (Math.abs(v) / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  const fmtM = (m) => (m ? window.gaFmtMonth(m) : '');

  dash.draw('ddlist', (el) => {
    const p = window.gaPeriod(el);
    const sec = window.gaSection(el);
    const sel = sec ? sec.querySelector('.ga-ddsel') : null;
    const k = sel && sel.value ? sel.value : 'sp500';
    const d = dash.data('drops_' + p);
    if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !Array.isArray(d.data)) {
      const m = document.createElement('p');
      m.className = 'ga-msg';
      m.textContent = d.status === 'error' ? 'This list couldn’t load its data.' : '—';
      el.replaceChildren(m);
      return;
    }
    const nm = names(el);
    const rows = d.data.filter((r) => r.series === k);
    const src = 'drops_' + p;
    const nodes = [];
    if (rows.length) {
      const deepest = Math.max(...rows.map((r) => -r.drop_pct));
      const ol = document.createElement('ol');
      ol.className = 'dd-ol';
      rows.forEach((r) => {
        const li = document.createElement('li');
        li.className = 'dd-item';
        const head = document.createElement('div');
        head.className = 'dd-head';
        const rank = document.createElement('span');
        rank.className = 'dd-rank';
        rank.textContent = r.rank;
        const pct = mark(src, 'drop_pct', 'key=' + r.key, fmtPct(r.drop_pct));
        pct.className = 'dd-pct';
        const path = document.createElement('span');
        path.className = 'dd-path';
        path.append('$100,000 → ', mark(src, 'trough_value_usd', 'key=' + r.key, window.gaFmtUsd(r.trough_value_usd)));
        head.append(rank, pct, path);
        const bar = document.createElement('div');
        bar.className = 'dd-bar';
        const fill = document.createElement('span');
        fill.className = 'dd-fill';
        fill.style.width = (Math.abs(r.drop_pct) / deepest * 100).toFixed(1) + '%';
        bar.appendChild(fill);
        const when = document.createElement('div');
        when.className = 'dd-when';
        when.textContent = fmtM(r.peak_month) + ' high → ' + fmtM(r.trough_month) + ' low · ' + (r.recovery_month ? 'back above the high by ' + fmtM(r.recovery_month) : 'not yet back to the high');
        li.append(head, bar, when);
        if (r.cause) {
          const c = document.createElement('p');
          c.className = 'dd-cause';
          c.textContent = r.cause;
          li.appendChild(c);
        }
        ol.appendChild(li);
      });
      nodes.push(ol);
    }
    if (rows.length < 3) {
      const m = document.createElement('p');
      m.className = 'ga-note dd-none';
      m.textContent = rows.length
        ? 'No other drop of 1% or more in this period.'
        : (k === 'cash' || k === 'checking'
          ? (nm[k] || k) + ' never fell at a month-end in this period: it only earned interest.'
          : (nm[k] || k) + ' never fell 1% or more at a month-end in this period.');
      nodes.push(m);
    }
    el.replaceChildren(...nodes);
  });

  dash.draw('riskchart', (el) => {
    const p = window.gaPeriod(el);
    const d = dash.data('risk_' + p);
    const s = dash.data('summary_' + p);
    if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !Array.isArray(d.data)) {
      const m = document.createElement('div');
      m.className = 'ga-msg';
      m.textContent = d.status === 'error' ? 'This chart couldn’t load its data.' : '';
      el.replaceChildren(m);
      return;
    }
    const nm = names(el);
    const rows = d.data;
    const cpiRow = s.status === 'ok' && Array.isArray(s.data) ? s.data.find((r) => r.series === 'cpi') : null;
    const infl = cpiRow ? cpiRow.cagr_pct : null;
    const scale = Math.max(5, d3.max(rows, (r) => Math.max(-r.worst_drop_pct, Math.abs(r.ann_return_pct))), infl || 0) * 1.05;
    const grid = document.createElement('div');
    grid.className = 'gr-grid';
    rows.forEach((r) => {
      const name = document.createElement('div');
      name.className = 'gr-name';
      const sw = document.createElement('span');
      sw.className = 'ga-sw' + (r.series === 'checking' ? ' ga-dotted' : '');
      sw.style.color = window.gaColor(r.series);
      const t = document.createElement('span');
      t.className = 'gr-label';
      t.textContent = nm[r.series] || r.series;
      const when = document.createElement('span');
      when.className = 'gr-when';
      when.textContent = r.trough_month
        ? fmtM(r.peak_month) + ' → ' + fmtM(r.trough_month) + (r.recovery_month ? ' · back by ' + fmtM(r.recovery_month) : ' · not yet back')
        : 'never fell at a month-end';
      name.append(sw, t, when);

      const left = document.createElement('div');
      left.className = 'gr-left';
      const lv = document.createElement('span');
      lv.className = 'gr-valwrap';
      const lp = mark('risk_' + p, 'worst_drop_pct', 'series=' + r.series, fmtPct(r.worst_drop_pct));
      lp.className = 'gr-val';
      const lu = mark('risk_' + p, 'worst_drop_usd', 'series=' + r.series, fmtLoss(r.worst_drop_usd));
      lu.className = 'gr-usd';
      lv.append(lp, lu);
      const lb = document.createElement('span');
      lb.className = 'gr-bar gr-drop';
      lb.style.width = 'calc((100% - 56px) * ' + (Math.abs(r.worst_drop_pct) / scale).toFixed(4) + ')';
      left.append(lv, lb);

      const right = document.createElement('div');
      right.className = 'gr-right';
      const rb = document.createElement('span');
      rb.className = 'gr-bar gr-ret' + (r.ann_return_pct < 0 ? ' gr-neg' : '');
      rb.style.width = 'calc((100% - 56px) * ' + (Math.abs(r.ann_return_pct) / scale).toFixed(4) + ')';
      if (r.ann_return_pct >= 0) rb.style.background = window.gaColor(r.series);
      const rv = mark('risk_' + p, 'ann_return_pct', 'series=' + r.series, fmtPct(r.ann_return_pct));
      rv.className = 'gr-val';
      right.append(rb, rv);
      if (infl != null && infl > 0) right.appendChild(inflSeg(infl / scale));
      let leftCell = left;
      if (r.worst_drop_pct < 0) {
        leftCell = document.createElement('div');
        leftCell.className = 'gr-leftcol';
        const path = document.createElement('span');
        path.className = 'gr-path';
        path.append('$100,000 → ', mark('risk_' + p, 'trough_value_usd', 'series=' + r.series, window.gaFmtUsd(r.trough_value_usd)));
        leftCell.append(left, path);
      }
      grid.append(name, leftCell, right);
    });
    if (infl != null && infl > 0) {
      const sp = document.createElement('div');
      sp.className = 'gr-spacer';
      const lc = document.createElement('div');
      lc.className = 'gr-spacer-left';
      const rc = document.createElement('div');
      rc.className = 'gr-right gr-infl-row';
      const seg = inflSeg(infl / scale);
      const lab = mark('summary_' + p, 'cagr_pct', 'series=cpi', 'Inflation ' + fmtPct(infl) + ' a year');
      lab.className = 'gr-infl-label';
      seg.appendChild(lab);
      rc.appendChild(seg);
      grid.append(sp, lc, rc);
    }
    el.replaceChildren(grid);
  });
  function inflSeg(frac) {
    const s = document.createElement('span');
    s.className = 'gr-infl';
    s.style.left = 'calc((100% - 56px) * ' + frac.toFixed(4) + ')';
    return s;
  }

  dash.draw('risktake', (el) => {
    const p = window.gaPeriod(el);
    const d = dash.data('risk_' + p);
    const s = dash.data('summary_' + p);
    if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !Array.isArray(d.data) || s.status !== 'ok' || !Array.isArray(s.data)) {
      el.textContent = d.status === 'error' ? 'The data couldn’t be loaded.' : '—';
      return;
    }
    const nm = names(el);
    const by = {};
    d.data.forEach((r) => { by[r.series] = r; });
    const best = d.data.slice().sort((a, b) => b.ann_return_pct - a.ann_return_pct)[0];
    const infl = (s.data.find((r) => r.series === 'cpi') || {}).cagr_pct;
    const src = 'risk_' + p;
    const parts = [];
    const t = (x) => parts.push(document.createTextNode(x));
    t(nm[best.series] + ' earned the most, ');
    parts.push(mark(src, 'ann_return_pct', 'series=' + best.series, fmtPct(best.ann_return_pct)));
    if (best.trough_month) {
      t(' a year, but investors had to sit through a ');
      parts.push(mark(src, 'worst_drop_pct', 'series=' + best.series, fmtPct(best.worst_drop_pct)));
      t(' drop from a high (' + fmtM(best.peak_month) + ' to ' + fmtM(best.trough_month) + '), or ');
      parts.push(mark(src, 'worst_drop_usd', 'series=' + best.series, fmtLoss(best.worst_drop_usd)));
      t(' on a $100,000 portfolio. ');
    } else {
      t(' a year without ever falling at a month-end. ');
    }
    const b60 = by.balanced, b35 = by.conservative;
    t('The 60/40 mix’s worst drop was ');
    parts.push(mark(src, 'worst_drop_pct', 'series=balanced', fmtPct(b60.worst_drop_pct)));
    t(' (');
    parts.push(mark(src, 'worst_drop_usd', 'series=balanced', fmtLoss(b60.worst_drop_usd)));
    t(') for ');
    parts.push(mark(src, 'ann_return_pct', 'series=balanced', fmtPct(b60.ann_return_pct)));
    t(' a year; the 35/65 mix’s was ');
    parts.push(mark(src, 'worst_drop_pct', 'series=conservative', fmtPct(b35.worst_drop_pct)));
    t(' (');
    parts.push(mark(src, 'worst_drop_usd', 'series=conservative', fmtLoss(b35.worst_drop_usd)));
    t(') for ');
    parts.push(mark(src, 'ann_return_pct', 'series=conservative', fmtPct(b35.ann_return_pct)));
    t(' a year. ');
    const cash = by.cash;
    if (infl != null) {
      t(nm.cash + (cash.worst_drop_pct === 0 ? ' never dropped, but at ' : ' earned '));
      parts.push(mark(src, 'ann_return_pct', 'series=cash', fmtPct(cash.ann_return_pct)));
      t(' a year' + (cash.worst_drop_pct === 0 ? ' it ' : ', which ') + (cash.ann_return_pct >= infl ? 'kept up with' : 'trailed') + ' inflation of ');
      parts.push(mark('summary_' + p, 'cagr_pct', 'series=cpi', fmtPct(infl)));
      t('.');
    }
    el.replaceChildren(...parts);
  });

  dash.draw('yearchart', (el) => {
    const p = window.gaPeriod(el);
    const k = selected(el);
    const d = dash.data('years_' + p);
    if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !Array.isArray(d.data)) {
      const m = document.createElement('div');
      m.className = 'ga-msg';
      m.textContent = d.status === 'error' ? 'This chart couldn’t load its data.' : '—';
      el.replaceChildren(m);
      return;
    }
    const rows = d.data.filter((r) => r.series === k);
    const nm = names(el);
    el.replaceChildren();
    if (!rows.length) return;
    const W = Math.max(280, el.clientWidth || 600);
    const H = Math.round(Math.max(260, Math.min(400, W * 0.5)));
    const svg = d3.select(el).append('svg')
      .attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img')
      .attr('aria-label', 'Bar chart of calendar-year returns for ' + (nm[k] || k) + ', with a dot for the biggest drop from a high within each year.');
    const hi = Math.max(0, d3.max(rows, (r) => r.ret_pct));
    const minDrop = d3.min(rows, (r) => r.drop_pct);
    const Ph = H - 44;
    let lo = Math.min(0, d3.min(rows, (r) => Math.min(r.ret_pct, r.drop_pct)));
    if (minDrop < 0) lo = Math.min(lo, (minDrop * Ph - 30 * hi) / (Ph - 30));
    const y = d3.scaleLinear().domain([lo, hi]).nice(5);
    y.domain([Math.max(y.domain()[0], lo), y.domain()[1]]);
    const ticks = y.ticks(5);
    const fmtAxis = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%';
    const probe = svg.append('g').attr('class', 'tick');
    const measure = (s) => { const tx = probe.append('text').text(s); const w = tx.node().getComputedTextLength(); tx.remove(); return w; };
    const leftW = d3.max(ticks, (v) => measure(fmtAxis(v))) || 30;
    probe.remove();
    const M = { top: 18, right: 8, bottom: 26, left: Math.ceil(leftW) + 10 };
    y.range([H - M.bottom, M.top]);
    const x = d3.scaleBand().domain(rows.map((r) => r.year)).range([M.left, W - M.right]).padding(0.28);
    const bw = x.bandwidth();
    const step = x.step();
    svg.append('g').attr('class', 'ga-grid').attr('transform', `translate(${M.left},0)`)
      .call(d3.axisLeft(y).tickValues(ticks).tickSize(-(W - M.left - M.right)).tickFormat(''));
    svg.append('g').attr('transform', `translate(${M.left},0)`)
      .call(d3.axisLeft(y).tickValues(ticks).tickFormat(fmtAxis).tickSizeOuter(0))
      .call((g) => g.select('.domain').remove());
    svg.append('line').attr('x1', M.left).attr('x2', W - M.right).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--cds-chart-axis)');
    const every = Math.max(1, Math.ceil(34 / step));
    const short = step < 34;
    svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
      .call(d3.axisBottom(x).tickSize(0).tickFormat((yr) => {
        const r = rows.find((q) => q.year === yr);
        const i = rows.indexOf(r);
        if ((rows.length - 1 - i) % every !== 0) return '';
        return (short ? '’' + String(yr).slice(2) : String(yr)) + (r && r.partial ? '*' : '');
      }))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('text').attr('dy', '1em'));
    const color = window.gaColor(k);
    svg.append('g').selectAll('rect').data(rows).join('rect')
      .attr('x', (r) => x(r.year)).attr('width', bw)
      .attr('y', (r) => Math.min(y(0), y(r.ret_pct))).attr('height', (r) => Math.max(1, Math.abs(y(r.ret_pct) - y(0))))
      .attr('rx', 2).style('fill', color).style('opacity', 0.85);
    svg.append('g').selectAll('circle').data(rows.filter((r) => r.drop_pct < 0)).join('circle')
      .attr('cx', (r) => x(r.year) + bw / 2).attr('cy', (r) => y(r.drop_pct)).attr('r', Math.max(3, Math.min(5, bw / 3)))
      .style('fill', 'var(--color-bad)').style('stroke', 'var(--color-panel)').attr('stroke-width', 1.5);
    if (step >= 40) {
      const lab = svg.append('g').attr('class', 'gr-barlabels');
      lab.selectAll('text.ret').data(rows).join('text').attr('class', 'ret')
        .attr('x', (r) => x(r.year) + bw / 2).attr('y', (r) => (r.ret_pct >= 0 ? y(r.ret_pct) : y(0)) - 4)
        .attr('text-anchor', 'middle').text((r) => fmtPct(r.ret_pct));
      lab.selectAll('text.drop').data(rows.filter((r) => r.drop_pct < 0)).join('text').attr('class', 'drop')
        .attr('x', (r) => x(r.year) + bw / 2).attr('y', (r) => y(r.drop_pct) + 15)
        .attr('text-anchor', 'middle').text((r) => fmtPct(r.drop_pct));
      if (step >= 50) {
        lab.selectAll('text.dropusd').data(rows.filter((r) => r.drop_pct < 0)).join('text').attr('class', 'drop dropusd')
          .attr('x', (r) => x(r.year) + bw / 2).attr('y', (r) => y(r.drop_pct) + 27)
          .attr('text-anchor', 'middle').text((r) => fmtK(r.drop_usd));
      }
    }
    const tip = document.createElement('div');
    tip.className = 'ga-tip';
    tip.hidden = true;
    el.appendChild(tip);
    const focus = svg.append('rect').attr('y', M.top).attr('height', H - M.top - M.bottom).attr('width', step)
      .style('fill', 'var(--cds-chart-grid)').style('opacity', 0.5).style('display', 'none').lower();
    function show(r) {
      focus.style('display', null).attr('x', x(r.year) - (step - bw) / 2);
      const head = document.createElement('div');
      head.className = 'ga-tip-h';
      head.textContent = (nm[k] || k) + ', ' + r.year + (r.partial ? ' (through ' + fmtM(r.end_month) + ')' : '');
      const l1 = document.createElement('div');
      l1.textContent = 'Return for the year: ' + fmtPct(r.ret_pct);
      const l2 = document.createElement('div');
      l2.textContent = 'Biggest drop within the year: ' + (r.drop_pct < 0 ? fmtPct(r.drop_pct) + ' (' + fmtLoss(r.drop_usd) + ' on $100,000)' : 'none');
      tip.replaceChildren(window.gaTipClose(tip, hide), head, l1, l2);
      tip.hidden = false;
      const tw = tip.offsetWidth;
      let left = x(r.year) + bw + 10;
      if (left + tw > W) left = x(r.year) - tw - 10;
      tip.style.left = Math.max(0, left) + 'px';
      tip.style.top = M.top + 'px';
    }
    function hide() { tip.hidden = true; focus.style('display', 'none'); }
    svg.append('rect').attr('x', M.left).attr('y', M.top).attr('width', W - M.left - M.right).attr('height', H - M.top - M.bottom)
      .attr('fill', 'transparent').style('touch-action', 'pan-y')
      .on('pointermove pointerdown', (ev) => {
        const [mx] = d3.pointer(ev);
        const i = Math.max(0, Math.min(rows.length - 1, Math.floor((mx - M.left - x.paddingOuter() * step) / step)));
        show(rows[i]);
      })
      .on('pointerleave', (ev) => { if (ev.pointerType === 'mouse') hide(); });
  });

  dash.draw('yeartake', (el) => {
    const p = window.gaPeriod(el);
    const k = selected(el);
    const st = dash.data('yearstats_' + p);
    const yr = dash.data('years_' + p);
    if (st.status !== 'loading') el.classList.remove('dash-skeleton');
    if (st.status !== 'ok' || yr.status !== 'ok' || !Array.isArray(st.data) || !Array.isArray(yr.data)) {
      el.textContent = st.status === 'error' ? 'The data couldn’t be loaded.' : '—';
      return;
    }
    const nm = names(el);
    const name = nm[k] || k;
    const s = st.data.find((r) => r.series === k);
    const rows = yr.data.filter((r) => r.series === k);
    const parts = [];
    const t = (x) => parts.push(document.createTextNode(x));
    const src = 'yearstats_' + p;
    if (s && s.full_years >= 3) {
      t(name + ' ended ');
      parts.push(mark(src, 'up_years', 'series=' + k, String(s.up_years)));
      t(' of ');
      parts.push(mark(src, 'full_years', 'series=' + k, String(s.full_years)));
      if (!(s.worst_drop_pct < 0)) {
        t(' full years higher and never fell at a month-end.');
        el.replaceChildren(...parts);
        return;
      }
      t(' full years higher, yet the average year still included a drop of ');
      parts.push(mark(src, 'avg_drop_pct', 'series=' + k, fmtPct(s.avg_drop_pct)));
      t(' from a high along the way (');
      parts.push(mark(src, 'avg_drop_usd', 'series=' + k, fmtLoss(s.avg_drop_usd)));
      t(' on a $100,000 portfolio)');
      if (s.worst_drop_pct < 0) {
        t('; the deepest was ');
        parts.push(mark(src, 'worst_drop_pct', 'series=' + k, fmtPct(s.worst_drop_pct)));
        t(' (');
        parts.push(mark(src, 'worst_drop_usd', 'series=' + k, fmtLoss(s.worst_drop_usd)));
        t(') in ' + s.worst_drop_year);
      }
      t('.');
    } else {
      rows.forEach((r, i) => {
        t((i ? ' ' : '') + (r.partial ? r.year + ' so far' : 'In ' + r.year) + ', ' + name + ' returned ');
        parts.push(mark('years_' + p, 'ret_pct', 'key=' + r.key, fmtPct(r.ret_pct)));
        if (r.drop_pct < 0) {
          t(' after falling as much as ');
          parts.push(mark('years_' + p, 'drop_pct', 'key=' + r.key, fmtPct(r.drop_pct)));
          t(' from a high along the way, or ');
          parts.push(mark('years_' + p, 'drop_usd', 'key=' + r.key, fmtLoss(r.drop_usd)));
          t(' on a $100,000 portfolio.');
        } else {
          t(' without falling at a month-end.');
        }
      });
    }
    el.replaceChildren(...parts);
  });

  dash.draw('ytdnote', (el) => {
    const d = dash.data('years_' + window.gaPeriod(el));
    if (d.status !== 'ok' || !Array.isArray(d.data)) { el.textContent = ''; return; }
    const part = d.data.find((r) => r.partial);
    el.textContent = part ? '* ' + part.year + ' runs through ' + d3.utcFormat('%b %-d, %Y')(d3.utcDay.offset(d3.utcMonth.offset(d3.utcParse('%Y-%m')(part.end_month), 1), -1)) + '.' : '';
  });
})();

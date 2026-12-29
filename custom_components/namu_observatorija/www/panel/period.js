/* Namų observatorija – Sub-tabs, period bar and period statistics (KPI cards, comparison with the previous period).
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { PERIODS, PREV } = await import(`./const.js${Q}`);
const { esc, nf, periodRange, bucketStart, granOf, hhmm, ltD, fmtS } = await import(`./util.js${Q}`);

export default {
  _P() { return periodRange(this._period); },

  _pLabel(k = this._period) { return (PERIODS.find((x) => x[0] === k) || PERIODS[0])[1]; },

  /** Sub-pages inside one view. The chosen tab is remembered per view. */
  _subTab(view, keys) {
    this._sub ||= (() => { try { return JSON.parse(localStorage.getItem('obs-sub') || '{}'); } catch { return {}; } })();
    return keys.includes(this._sub[view]) ? this._sub[view] : keys[0];
  },

  _tabs(view, list) {
    const cur = this._subTab(view, list.map((t) => t[0]));
    return `<div class="vtabs" role="tablist" data-tabs="${view}">${list.map(([k, l, id]) => `<button role="tab" data-t="${k}" ${id ? `id="${id}"` : ''} aria-selected="${k === cur}">${l}</button>`).join('')}<i class="vtbar"></i></div>`;
  },

  _sec(view, k, keys, html) { return `<section data-tab="${k}" ${this._subTab(view, keys) === k ? '' : 'hidden'}>${html}</section>`; },

  _placeTabBar(bar) {
    const b = bar.querySelector('[aria-selected="true"]'), i = bar.querySelector('.vtbar');
    if (b && i) { i.style.width = b.offsetWidth + 'px'; i.style.transform = `translateX(${b.offsetLeft}px)`; }
  },

  _wireTabs() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-tabs]').forEach((bar) => {
      const view = bar.dataset.tabs;
      requestAnimationFrame(() => { bar.classList.add('noanim'); this._placeTabBar(bar); requestAnimationFrame(() => bar.classList.remove('noanim')); });
      bar.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {
        if (b.getAttribute('aria-selected') === 'true') return;
        bar.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-selected', x === b));
        this._placeTabBar(bar);
        this._sub[view] = b.dataset.t; try { localStorage.setItem('obs-sub', JSON.stringify(this._sub)); } catch { /* private mode */ }
        // switching tabs is frequent: the content swaps instantly, only the indicator moves
        root.querySelectorAll('#view section[data-tab]').forEach((sec) => { sec.hidden = sec.dataset.tab !== b.dataset.t; });
        this._toTop();
        this._wirePeriod(); this._drawCharts(false); this._fillPeriod();
        if (view === 'labs') this._refreshLabs?.();
      });
    });
  },

  _periodBar() {
    return `<div class="pbar" role="tablist" aria-label="Laikotarpis"><i class="pill"></i>${PERIODS.map(([k, l]) => `<button role="tab" data-period="${k}" aria-pressed="${k === this._period}">${l}</button>`).join('')}</div>`;
  },

  _sumHead() {
    return `<div class="sumhead"><h2>Suvestinė · <span data-plabel="cur">${esc(this._pLabel())}</span></h2><span data-plabel="prev">lyginant su: ${esc(PREV[this._period])}</span></div>`;
  },

  _kpiCard(key, label, color = 'sage', d = '', slotKey = '') {
    const id = slotKey ? this._slot(slotKey) : '';
    return `<article class="card kpi c-${color} ${d} loading" data-kpi="${key}" ${id ? `data-more="${esc(id)}"` : ''}>${slotKey ? this._edit('slots.' + slotKey) : ''}<div class="label">${esc(label)}</div><div class="kv"><b>—</b><small></small></div><div class="ks"></div></article>`;
  },

  _sumRow(key, label, color = 'sage') {
    return `<div class="row sumrow" data-kpi="${key}" style="--c:var(--${color === 'sage' ? 'primary' : color})"><span>${esc(label)}</span><span class="rv"><span class="ks"></span><b class="kv val"><b>—</b><small></small></b></span></div>`;
  },

  _wirePeriod() {
    const bar = this.shadowRoot.querySelector('.pbar');
    if (!bar) return;
    const place = () => {
      const b = bar.querySelector('[aria-pressed=true]'), pill = bar.querySelector('.pill');
      if (b && pill) { pill.style.transform = `translateX(${b.offsetLeft}px)`; pill.style.width = b.offsetWidth + 'px'; }
    };
    requestAnimationFrame(() => { bar.classList.add('noanim'); place(); requestAnimationFrame(() => bar.classList.remove('noanim')); });
    setTimeout(place, 400);
    document.fonts?.addEventListener('loadingdone', place, { once: true }); // the web font changes the button widths
    bar.querySelectorAll('[data-period]').forEach((b) => b.onclick = () => {
      if (b.dataset.period === this._period) return;
      this._period = b.dataset.period;
      bar.querySelectorAll('[data-period]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      place();
      bar.scrollTo?.({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
      this._onPeriod();
    });
  },

  _onPeriod() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-plabel]').forEach((el) => { el.textContent = el.dataset.plabel === 'prev' ? 'lyginant su: ' + PREV[this._period] : this._pLabel(); });
    root.querySelectorAll('[data-pshow]').forEach((el) => { el.hidden = !el.dataset.pshow.split(' ').includes(this._period); });
    root.querySelectorAll('[data-kpi]').forEach((el) => el.classList.add('loading'));
    this._drawCharts(false);
    this._fillPeriod();
  },

  /**
   * Statistics for a window, aggregated per bucket. Sensors with a state_class come from the recorder's
   * long-term statistics (kept forever); the rest fall back to the state history (kept ~10 days).
   * → { [id]: { src, from, change, mean, min, max, rows: [[t, mean]], b: Map(bucket → {change, mean}) } }
   */
  async _pfetch(ids, s0, e0, bucket) {
    ids = [...new Set(ids.filter((id) => id && (this._st(id) || id.includes(':'))))];
    const out = {};
    if (!ids.length || e0 <= s0) return out;
    const gran = granOf(s0, e0);
    const key = [ids.join(','), s0, e0, gran, bucket].join('|');
    const hit = this._pCache.get(key);
    const ttl = e0 > Date.now() - 120e3 ? 240e3 : 6 * 3600e3;
    if (hit && Date.now() - hit.t < ttl) return hit.d;
    let st = {};
    try {
      st = await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(s0).toISOString(), end_time: new Date(e0).toISOString(), statistic_ids: ids, period: gran, types: ['change', 'mean', 'min', 'max'] });
    } catch (e) { st = {}; }
    // imported (external) statistics such as ESO have hourly rows only – no 5-minute table
    if (gran === '5minute') {
      const empty = ids.filter((id) => !(st[id] || []).some((r) => Number.isFinite(r.change) || Number.isFinite(r.mean)));
      if (empty.length) {
        try {
          const h = await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(s0).toISOString(), end_time: new Date(e0).toISOString(), statistic_ids: empty, period: 'hour', types: ['change', 'mean', 'min', 'max'] });
          for (const id of empty) if (h[id]?.length) st[id] = h[id];
        } catch { /* keep what we have */ }
      }
    }
    const miss = [];
    for (const id of ids.filter((x) => !x.includes(':') || st[x])) {
      // energy counters glitch: a meter reset shows up as a negative step, a re-added sensor as its whole lifetime
      // in one row (e.g. inverter 24 206 kWh in January). Drop rows that a house cannot physically produce.
      const unit = id.includes(':') ? 'kWh' : this._st(id)?.attributes?.unit_of_measurement || '';
      const perH = { Wh: 40000, kWh: 40, MWh: 0.04 }[unit];
      const rows = (st[id] || []).map((r) => {
        const t = typeof r.start === 'number' ? r.start : Date.parse(r.start), en = typeof r.end === 'number' ? r.end : Date.parse(r.end);
        const h = Math.max(1, ((Number.isFinite(en) ? en : t + 3600e3) - t) / 3600e3);
        const bad = Number.isFinite(r.change) && (r.change < -1e-6 || (perH && r.change > perH * h));
        return { ...r, t, change: bad ? NaN : r.change, bad };
      }).filter((r) => r.t >= s0 - 1 && r.t < e0);
      const hasData = rows.some((r) => Number.isFinite(r.change) || Number.isFinite(r.mean));
      if (!hasData) { if (this._st(id)) miss.push(id); continue; }
      const o = { src: 'stats', glitch: rows.filter((r) => r.bad).length, from: rows[0].t, change: NaN, mean: NaN, min: NaN, max: NaN, rows: [], b: new Map() };
      let ch = 0, nc = 0, ms = 0, nm = 0, lo = Infinity, hi = -Infinity;
      for (const r of rows) {
        const k = bucketStart(r.t, bucket);
        const b = o.b.get(k) || { change: 0, nc: 0, ms: 0, nm: 0 };
        if (Number.isFinite(r.change)) { ch += r.change; nc++; b.change += r.change; b.nc++; const en = typeof r.end === 'number' ? r.end : Date.parse(r.end); o.last = Math.max(o.last || 0, Number.isFinite(en) ? en : r.t); }
        if (Number.isFinite(r.mean)) { ms += r.mean; nm++; b.ms += r.mean; b.nm++; o.rows.push([r.t, r.mean]); }
        if (Number.isFinite(r.min)) lo = Math.min(lo, r.min);
        if (Number.isFinite(r.max)) hi = Math.max(hi, r.max);
        o.b.set(k, b);
      }
      if (nc) o.change = ch;
      if (nm) o.mean = ms / nm;
      if (lo !== Infinity) o.min = lo;
      if (hi !== -Infinity) o.max = hi;
      for (const b of o.b.values()) { b.mean = b.nm ? b.ms / b.nm : NaN; if (!b.nc) b.change = NaN; }
      out[id] = o;
    }
    if (miss.length && s0 > Date.now() - 400 * 864e5) {
      let hist = {};
      try { hist = await this._historyRange(miss, s0, e0); } catch { hist = {}; }
      for (const id of miss) {
        const pts = (hist[id] || []).map(([t, v]) => [t, parseFloat(v)]).filter(([, v]) => Number.isFinite(v));
        if (!pts.length) continue;
        const o = { src: 'history', from: Math.max(pts[0][0], s0), change: 0, mean: NaN, min: Infinity, max: -Infinity, rows: pts, b: new Map() };
        let wsum = 0, wt = 0;
        for (let i = 0; i < pts.length; i++) {
          const [t, v] = pts[i];
          const a = Math.max(t, s0), z = i + 1 < pts.length ? Math.min(pts[i + 1][0], e0) : Math.min(Date.now(), e0);
          const dt = Math.max(0, z - a);
          wsum += v * dt; wt += dt;
          o.min = Math.min(o.min, v); o.max = Math.max(o.max, v);
          const k = bucketStart(a, bucket);
          const b = o.b.get(k) || { change: 0, nc: 0, ws: 0, wt: 0 };
          b.ws += v * dt; b.wt += dt;
          if (i && v > pts[i - 1][1]) { o.change += v - pts[i - 1][1]; b.change += v - pts[i - 1][1]; b.nc++; }
          o.b.set(k, b);
        }
        o.mean = wt ? wsum / wt : NaN;
        for (const b of o.b.values()) b.mean = b.wt ? b.ws / b.wt : NaN;
        out[id] = o;
      }
    }
    this._pCache.set(key, { t: Date.now(), d: out });
    return out;
  },

  async _two(ids, P) {
    const [cur, prev] = await Promise.all([this._pfetch(ids, P.s, P.e, P.bucket), this._pfetch(ids, P.ps, P.pe, P.bucket)]);
    return { cur, prev };
  },

  /** Change of a counter over the period; for "today" a live daily counter wins (no 5-minute lag). */
  _chg(o, id, P, liveSlot) {
    if (P && P.k === 'today' && liveSlot) { const v = this._num(this._slot(liveSlot)); if (Number.isFinite(v)) return v; }
    return o?.[id]?.change ?? NaN;
  },

  _covNote(o, P) {
    if (!o || o.from <= P.s + 3600e3) return '';
    return 'duomenys nuo ' + (P.e - P.s > 2 * 864e5 ? ltD(o.from) : hhmm(new Date(o.from)));
  },

  _setKpi(key, v, unit, prev, opts = {}) {
    const el = this.shadowRoot.querySelector(`[data-kpi="${key}"]`);
    if (!el) return;
    el.classList.remove('loading');
    const kv = el.querySelector('.kv'), ks = el.querySelector('.ks');
    if (Number.isFinite(v)) this._tween(kv, v, unit, false); else this._setText(kv, '—', false);
    let chip = '';
    if (Number.isFinite(v) && Number.isFinite(prev) && opts.delta !== false) {
      const title = esc(PREV[this._period] + ': ' + fmtS(prev, unit));
      if (opts.diff) {
        const d = v - prev, dir = Math.abs(d) < 0.15 ? 0 : d > 0 ? 1 : -1;
        chip = `<span class="dchip" title="${title}">${dir > 0 ? '▲' : dir < 0 ? '▼' : '≈'} ${nf(Math.abs(d), 1)} ${esc(unit)}</span>`;
      } else if (Math.abs(prev) > 1e-9) {
        const pct = ((v - prev) / Math.abs(prev)) * 100, dir = Math.abs(pct) < 2 ? 0 : pct > 0 ? 1 : -1;
        const cls = !opts.better || !dir ? '' : (dir > 0) === (opts.better === 'up') ? 'good' : 'bad';
        chip = `<span class="dchip ${cls}" title="${title}">${dir > 0 ? '▲' : dir < 0 ? '▼' : '≈'} ${Math.abs(pct) >= 999 ? '>999' : nf(Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)} %</span>`;
      }
    }
    if (ks) ks.innerHTML = chip + (opts.sub ? `<span>${esc(opts.sub)}</span>` : '');
  },

  async _fillPeriod() {
    const v = this._view;
    if (!['overview', 'heating', 'ventilation', 'energy'].includes(v)) return;
    const P = this._P();
    const tok = this._ptok = (this._ptok || 0) + 1;
    try {
      if (v === 'overview') await this._fillOverview(P, tok);
      if (v === 'heating') await this._fillHeating(P, tok);
      if (v === 'ventilation') await this._fillVent(P, tok);
      if (v === 'energy') await this._fillEnergy(P, tok);
    } catch (e) { console.warn('[observatorija] laikotarpis', e); }
  },
};

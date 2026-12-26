/* Namų observatorija – Bar charts and sparklines.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { LT_MON } = await import(`./const.js${Q}`);
const { esc, nf, bucketNext, bucketList, hhmm, ltD } = await import(`./util.js${Q}`);

export default {
  async _drawCharts(fromTimer) {
    const root = this.shadowRoot;
    if (fromTimer) { this._histCache.clear(); this._pCache.clear(); }
    const s = (k) => this._slot(k);
    const P = this._P();
    const jobs = [];
    // the 5-minute refresh swaps the data in place; only a draw the user asked for animates (see _paintChart)
    root.querySelectorAll('[data-chart],[data-spark],[data-spark-id]').forEach((el) => { el._quiet = !!fromTimer; });
    for (const el of root.querySelectorAll('[data-chart]')) {
      const kind = el.dataset.chart;
      if (kind === 'energy') jobs.push(this._energyBars(el, P));
      if (kind === 'hpbars') jobs.push(this._hpBars(el, P));
      if (kind === 'thermal') jobs.push(this._chart(el, [[s('hp_thermal_heating') || s('hp_thermal'), '#ffb38a', 'Šildymas'], [s('hp_thermal_dhw'), '#b5c4ff', 'Karštas vanduo']], P, s('hp_compressor')));
      if (kind === 'heat') jobs.push(this._chart(el, [[s('hp_hot_water'), '#ffb38a', 'Karštas vanduo'], [s('hp_supply'), '#f5c56b', 'Tiekimas'], [s('hp_outdoor'), '#b5c4ff', 'Lauke']], P, s('hp_compressor')));
      if (kind === 'vent') jobs.push(this._chart(el, [[s('hrv_supply_temp'), '#f5c56b', 'Į kambarius'], [s('hrv_outdoor'), '#b5c4ff', 'Lauke'], [s('hrv_exhaust_temp'), '#88d1ec', 'Laukan']], P));
      if (kind === 'copout') jobs.push(this._copOutdoor(el));
      if (kind === 'hist') jobs.push(this._histView(el));
      // energy charts are drawn by _fillEnergy (they share one statistics request)
    }
    const sparks = [...root.querySelectorAll('[data-spark],[data-spark-id]')];
    if (sparks.length) jobs.push(this._sparks(sparks));
    if (fromTimer) jobs.push(this._fillPeriod());
    await Promise.allSettled(jobs);
  },

  /** Put a drawn chart into its element, without the entrance animation when it is only a background refresh. */
  _paintChart(el, html) {
    el.classList.toggle('quiet', !!el._quiet);
    el.innerHTML = html;
  },

  _bunit(name, P) {
    const el = this.shadowRoot.querySelector(`[data-bunit="${name}"]`);
    if (el) el.textContent = `${this._pLabel()} · kWh per ${{ hour: 'valandą', day: 'dieną', month: 'mėnesį' }[P.bucket]}`;
  },

  async _energyBars(el, P) {
    const s = (k) => this._slot(k);
    const solarId = s('solar_energy') || s('solar_today'), hpId = s('hp_today');
    this._bunit('energy', P);
    const d = await this._pfetch([solarId, hpId], P.s, P.e, P.bucket);
    const ts = bucketList(P.s, P.e, P.bucket);
    const get = (id) => ts.map((t) => d[id]?.b.get(t)?.change ?? NaN);
    this._bars(el, P, ts, [{ label: 'Saulė', color: '#f5c56b', vals: get(solarId) }, { label: 'Šilumos siurblys', color: '#b5c4ff', vals: get(hpId) }], { groups: [[0], [1]], unit: 'kWh' });
  },

  async _hpBars(el, P) {
    const s = (k) => this._slot(k);
    this._bunit('hp', P);
    const ids = [s('hp_heating_today'), s('hp_dhw_today'), s('hp_heat_heating'), s('hp_heat_dhw')];
    const d = await this._pfetch(ids, P.s, P.e, P.bucket);
    const ts = bucketList(P.s, P.e, P.bucket);
    const get = (id) => ts.map((t) => d[id]?.b.get(t)?.change ?? NaN);
    const hh = get(ids[2]), hd = get(ids[3]);
    const heat = ts.map((_, i) => (Number.isFinite(hh[i]) || Number.isFinite(hd[i]) ? (hh[i] || 0) + (hd[i] || 0) : NaN));
    const eh = get(ids[0]), ed = get(ids[1]);
    this._bars(el, P, ts, [{ label: 'Šildymui', color: '#f5c56b', vals: eh }, { label: 'Karštam vandeniui', color: '#ffb38a', vals: ed }], {
      groups: [[0, 1]], unit: 'kWh', line: { label: 'Šiluma', color: '#5dd5fb', vals: heat },
      extra: (i) => { const e = (eh[i] || 0) + (ed[i] || 0); return heat[i] > 0 && e > 0.05 ? `COP ${nf(heat[i] / e, 1)}` : ''; },
    });
  },

  /** Bar chart per bucket: groups of stacked series side by side, optional line on top. */
  _bars(el, P, ts, series, opt = {}) {
    const W = Math.max(300, Math.round(el.clientWidth || 800)), H = Math.max(160, Math.round(el.clientHeight || 230)), X0 = 40, X1 = W - 8, Y0 = 14, Y1 = H - 26;
    const groups = opt.groups || [series.map((_, i) => i)];
    const neg = opt.neg || [];
    const totals = groups.map((g) => ts.map((_, i) => g.reduce((a, k) => a + (Number.isFinite(series[k].vals[i]) ? Math.max(0, series[k].vals[i]) : 0), 0)));
    const negT = ts.map((_, i) => neg.reduce((a, k) => a + (Number.isFinite(series[k].vals[i]) ? Math.max(0, series[k].vals[i]) : 0), 0));
    const lineVals = opt.line ? opt.line.vals.filter(Number.isFinite) : [];
    let mx = Math.max(0, ...totals.flat(), ...lineVals), mn = Math.max(0, ...negT);
    if (!(mx > 0) && !(mn > 0)) { el._bars = null; el.innerHTML = `<div class="empty">Šiam laikotarpiui duomenų nėra.<br><small>${esc(opt.empty || 'Reikia sensorių su ilgalaike statistika (state_class).')}</small></div>`; return; }
    const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((x) => (mx + mn) / x <= 4) || 10000;
    mx = Math.ceil(mx / step) * step; mn = Math.ceil(mn / step) * step;
    const n = ts.length, slot = (X1 - X0) / n, gw = (slot * 0.74) / groups.length, gap = slot * 0.13;
    const y = (v) => Y1 - ((v + mn) / (mx + mn)) * (Y1 - Y0);
    // where every bar stands, as shares of the plot height: the next draw moves its bars from here
    const geo = { n, by: new Map() }, order = [], PH = Y1 - Y0;
    const note = (k, i, top, h) => {
      const key = series[k].label, a = geo.by.get(key) || geo.by.set(key, []).get(key);
      a[i] = [(Y1 - top - h) / PH, h / PH]; order.push([key, i]);
    };
    let svg = '';
    for (let v = -mn; v <= mx + 1e-9; v += step) svg += `<line x1="${X0}" x2="${X1}" y1="${y(v)}" y2="${y(v)}" stroke="#414659" stroke-opacity="${Math.abs(v) < 1e-9 ? 1 : 0.6}"/><text x="${X0 - 6}" y="${y(v) + 4}" text-anchor="end">${nf(Math.abs(v), step < 1 ? 1 : 0)}</text>`;
    ts.forEach((_, i) => {
      let base = 0;
      for (const k of neg) {
        const v = series[k].vals[i];
        if (!(v > 0)) continue;
        const x = X0 + i * slot + gap, h = Math.max(0.8, (v / (mx + mn)) * (Y1 - Y0));
        note(k, i, y(-base), h);
        svg += `<rect class="b neg" x="${x.toFixed(1)}" y="${y(-base).toFixed(1)}" width="${Math.max(1, slot * 0.74).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, slot / 4).toFixed(1)}" fill="${series[k].color}" style="animation-delay:${Math.min(0.25, i * (0.25 / Math.max(n, 1))).toFixed(2)}s"/>`;
        base += v;
      }
    });
    const delay = (i) => Math.min(0.25, i * (0.25 / Math.max(n, 1)));
    groups.forEach((g, gi) => {
      ts.forEach((_, i) => {
        let base = 0;
        for (const k of g) {
          const v = series[k].vals[i];
          if (!(v > 0)) continue;
          const x = X0 + i * slot + gap + gi * gw, h = Math.max(0.8, (v / (mx + mn)) * (Y1 - Y0));
          note(k, i, y(base) - h, h);
          svg += `<rect class="b" x="${x.toFixed(1)}" y="${(y(base) - h).toFixed(1)}" width="${Math.max(1, gw - (groups.length > 1 ? 1.5 : 0)).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, gw / 3).toFixed(1)}" fill="${series[k].color}" style="animation-delay:${delay(i).toFixed(2)}s"/>`;
          base += v;
        }
      });
    });
    if (opt.line) {
      const pts = ts.map((_, i) => [X0 + (i + 0.5) * slot, opt.line.vals[i]]).filter(([, v]) => Number.isFinite(v));
      if (pts.length > 1) svg += `<polyline class="draw" pathLength="1" points="${pts.map(([x, v]) => `${x.toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${opt.line.color}" stroke-width="2.2" stroke-linejoin="round"/>`;
      svg += pts.map(([x, v]) => `<circle cx="${x.toFixed(1)}" cy="${y(v).toFixed(1)}" r="${n > 40 ? 1.8 : 3}" fill="${opt.line.color}"/>`).join('');
    }
    const fmt = (t) => {
      const d = new Date(t);
      if (P.bucket === 'hour') return String(d.getHours()).padStart(2, '0');
      if (P.bucket === 'month') return LT_MON[d.getMonth()];
      return d.getDate() === 1 || n <= 8 ? ltD(t) : String(d.getDate());
    };
    const every = Math.max(1, Math.ceil(n / Math.max(3, Math.floor((X1 - X0) / (P.bucket === 'hour' ? 34 : 52)))));
    ts.forEach((t, i) => { if (i % every === 0) svg += `<text x="${(X0 + (i + 0.5) * slot).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(fmt(t))}</text>`; });
    svg += `<rect id="hov" x="0" y="${Y0 - 6}" width="${slot}" height="${Y1 - Y0 + 6}" rx="6" fill="#ffffff" opacity="0" style="pointer-events:none"/>`;
    svg += `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="transparent" class="hit"/>`;
    const old = el._bars;
    el._bars = geo;
    el.classList.toggle('morph', !!old);
    this._paintChart(el, `<svg class="barsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${svg}</svg><div class="tip"></div>`);
    if (old && !el._quiet && !this._reduced) this._moveBars(el, old, geo, order, PH);
    const sv = el.querySelector('svg'), tip = el.querySelector('.tip'), hov = el.querySelector('#hov');
    const lbl = (t) => (P.bucket === 'hour' ? `${ltD(t, 'time')}–${hhmm(new Date(bucketNext(t, 'hour')))}` : P.bucket === 'day' ? ltD(t, 'wday') : ltD(t, 'month'));
    el.querySelector('.hit').addEventListener('pointermove', (e) => {
      const r = sv.getBoundingClientRect();
      const i = Math.max(0, Math.min(n - 1, Math.floor((((e.clientX - r.left) / r.width) * W - X0) / slot)));
      hov.setAttribute('x', X0 + i * slot); hov.setAttribute('opacity', 0.05);
      const rows = series.map((x) => `<div><span style="color:${x.color}">●</span> ${esc(x.label)}: ${Number.isFinite(x.vals[i]) ? nf(x.vals[i], 2) : '—'} ${esc(opt.unit || '')}</div>`);
      if (opt.line) rows.push(`<div><span style="color:${opt.line.color}">●</span> ${esc(opt.line.label)}: ${Number.isFinite(opt.line.vals[i]) ? nf(opt.line.vals[i], 2) : '—'} ${esc(opt.unit || '')}</div>`);
      const ex = opt.extra ? opt.extra(i) : '';
      tip.innerHTML = `<div style="color:var(--muted)">${esc(lbl(ts[i]))}</div>${rows.join('')}${ex ? `<div style="color:var(--primary)">${esc(ex)}</div>` : ''}`;
      tip.style.left = (e.clientX - el.getBoundingClientRect().left) + 'px';
      tip.style.top = (e.clientY - el.getBoundingClientRect().top - 8) + 'px';
      tip.style.opacity = 1;
    });
    el.querySelector('.hit').addEventListener('pointerleave', () => { tip.style.opacity = 0; hov.setAttribute('opacity', 0); });
  },

  /** Move freshly drawn bars from where the previous draw had them (24 hours → 7 days: the bar nearest in place). */
  _moveBars(el, old, geo, order, PH) {
    el.querySelectorAll('rect.b').forEach((r, j) => {
      const [key, i] = order[j], [bottom, h] = geo.by.get(key)[i];
      const [b0, h0] = old.by.get(key)?.[Math.floor(((i + 0.5) / geo.n) * old.n)] || [bottom, 0];
      // the origin is the bar's bottom edge, for bars under the axis its top edge
      const shift = r.classList.contains('neg') ? (bottom + h - b0 - h0) * PH : (bottom - b0) * PH;
      r.animate([{ transform: `translateY(${shift.toFixed(1)}px) scaleY(${(h0 / h).toFixed(3)})` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.77,0,.175,1)' });
    });
  },

  async _sparks(els) {
    const idOf = (e) => e.dataset.sparkId || this._slot(e.dataset.spark);
    const byH = new Map();
    for (const e of els) { const id = idOf(e); if (!id || !this._st(id)) continue; const h = +(e.dataset.hours || 6); (byH.get(h) || byH.set(h, new Set()).get(h)).add(id); }
    if (!byH.size) return;
    const hist = {};
    for (const [h, set] of byH) { try { hist[h] = await this._history([...set], h); } catch { /* ignore */ } }
    for (const el of els) {
      const id = idOf(el), h = +(el.dataset.hours || 6);
      const pts = ((hist[h] || {})[id] || []).map(([t, v]) => [t, parseFloat(v)]).filter(([, v]) => Number.isFinite(v));
      if (pts.length < 2) { el.innerHTML = ''; continue; }
      const t0 = Date.now() - h * 3600e3, t1 = Date.now();
      let mn = Math.min(...pts.map((p) => p[1])), mx = Math.max(...pts.map((p) => p[1]));
      if (mn === mx) { mn -= 1; mx += 1; }
      const d = pts.map(([t, v], i) => `${i ? 'L' : 'M'}${(((Math.max(t, t0) - t0) / (t1 - t0)) * 200).toFixed(1)} ${(30 - ((v - mn) / (mx - mn)) * 28).toFixed(1)}`).join(' ');
      this._paintChart(el, `<svg class="reveal" viewBox="0 0 200 32" preserveAspectRatio="none"><path d="${d} L200 32 L0 32Z" fill="${el.dataset.color}" opacity=".08"/><path d="${d}" fill="none" stroke="${el.dataset.color}" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`);
    }
  },
};

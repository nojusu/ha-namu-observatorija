/* Namų observatorija – History (Istorija): pick sensors and draw their history.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { esc, nf, hhmm, ltD, fmtVal } = await import(`../util.js${Q}`);

export default {
  _v_history() {
    const opts = this._historyCandidates().map((id) => `<option value="${esc(id)}">${esc(this._name(id))}</option>`).join('');
    const cur = this._histEntity || this._slot('solar_power');
    return `
<article class="card chart-card"><div class="heading"><h2>Sensoriaus istorija</h2>
 <select data-range="hist"><option value="24">24 val.</option><option value="6">6 val.</option><option value="72">3 dienos</option><option value="168">7 dienos</option><option value="720">30 dienų</option></select></div>
 <div class="pick"><input id="histPick" list="dl-hist" value="${esc(cur)}" placeholder="sensor.…"><datalist id="dl-hist">${opts}${Object.keys(this._hass.states).filter((e) => e.startsWith('sensor.') && Number.isFinite(parseFloat(this._hass.states[e].state))).map((e) => `<option value="${esc(e)}">${esc(this._name(e))}</option>`).join('')}</datalist><span class="note" id="histName" style="margin:0"></span></div>
 <div class="chart tall" data-chart="hist" style="margin-top:18px"></div><p class="note" id="coverage"></p></article>
<article class="card" style="margin-top:20px"><div class="heading"><h2>Paskutiniai pakeitimai</h2><span class="unit">12 naujausių</span></div>
 <div class="table-scroll"><table><thead><tr><th>Laikas</th><th>Reikšmė</th></tr></thead><tbody id="histTable"></tbody></table></div></article>`;
  },

  _historyCandidates() {
    const ids = new Set();
    Object.values(this.config.slots).forEach((e) => e && e.startsWith('sensor.') && ids.add(e));
    (this.config.pv || []).forEach((p) => p.entity && ids.add(p.entity));
    (this.config.tiles || []).forEach((t) => t.entity && ids.add(t.entity));
    this.config.rooms.forEach((r) => { (r.power || []).forEach((p) => ids.add(p)); r.temperature && ids.add(r.temperature); r.humidity && ids.add(r.humidity); });
    return [...ids].filter((e) => this._st(e));
  },

  _wireHistory() {
    const inp = this.shadowRoot.getElementById('histPick');
    inp.onchange = () => { if (this._st(inp.value)) { this._histEntity = inp.value; this._drawCharts(false); } };
  },

  /* -------------------------------------------------------------- charts */
  async _history(ids, hours) { return this._historyRange(ids, Date.now() - hours * 3600e3, Date.now()); },

  async _historyRange(ids, s0, e0) {
    const live = e0 > Date.now() - 120e3;
    const key = ids.join(',') + '|' + Math.round(s0 / 60e3) + '|' + (live ? 'now' : e0);
    const hit = this._histCache.get(key);
    if (hit && Date.now() - hit.t < (live ? 280000 : 6 * 3600e3)) return hit.data;
    const res = await this._hass.callWS({
      type: 'history/history_during_period',
      start_time: new Date(s0).toISOString(), ...(live ? {} : { end_time: new Date(e0).toISOString() }),
      entity_ids: ids, minimal_response: true, no_attributes: true, significant_changes_only: false,
    });
    const data = {};
    for (const id of ids) {
      data[id] = (res[id] || []).map((p) => [((p.lu ?? p.lc) || 0) * 1000, p.s]);
      const cur = this._st(id);
      if (cur && live) data[id].push([Date.now(), cur.state]);
    }
    this._histCache.set(key, { t: Date.now(), data });
    return data;
  },

  _rangeOf(name, def) { const s = this.shadowRoot.querySelector(`select[data-range="${name}"]`); return s ? +s.value : def; },

  async _histView(el) {
    const id = this._histEntity || this._slot('solar_power');
    const root = this.shadowRoot;
    if (!id || !this._st(id)) { el.innerHTML = '<div class="empty">Pasirink sensorių.</div>'; return; }
    root.getElementById('histName').textContent = this._name(id) + (this._unit(id) ? ' · ' + this._unit(id) : '');
    const hours = this._rangeOf('hist', 24);
    const data = await this._chart(el, [[id, '#f5c56b', this._name(id)]], hours);
    const pts = (data?.[id] || []);
    const valid = pts.filter(([, v]) => Number.isFinite(parseFloat(v))).length;
    root.getElementById('coverage').textContent = `${valid} iš ${pts.length} įrašų turi skaitinę reikšmę. Laikas – tavo naršyklės laiko juostoje.`;
    root.getElementById('histTable').innerHTML = pts.slice(-13, -1).reverse().map(([t, v]) => {
      const n = parseFloat(v);
      const f = fmtVal(n, this._unit(id));
      return `<tr><td>${new Date(t).toLocaleString('lt-LT', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td><td>${Number.isFinite(n) ? esc(f.n + ' ' + f.u) : esc(v)}</td></tr>`;
    }).join('');
  },

  /** Line chart with optional binary band (e.g. compressor). `range` = hours back from now, or a period. */
  async _chart(el, series, range, bandId) {
    series = series.filter(([id]) => id && this._st(id));
    const ids = series.map((s) => s[0]);
    if (!series.length) { el.innerHTML = '<div class="empty">Pasirink sensorius skiltyje „Nustatymai“.</div>'; return null; }
    const t0 = typeof range === 'number' ? Date.now() - range * 3600e3 : range.s;
    const t1 = typeof range === 'number' ? Date.now() : Math.min(range.e, Date.now());
    const hours = (t1 - t0) / 3600e3;
    const useHist = hours <= 74 && t0 > Date.now() - 9.5 * 864e5;
    if (useHist && bandId && this._st(bandId)) ids.push(bandId);
    let hist;
    try {
      if (useHist) hist = await this._historyRange(ids, t0, t1);
      else {
        const d = await this._pfetch(ids, t0, t1, 'day');
        hist = Object.fromEntries(ids.map((id) => [id, d[id]?.rows || []]));
      }
    } catch (e) { el.innerHTML = `<div class="empty">Istorija nepasiekiama: ${esc(e.message || e.code || e)}</div>`; return null; }
    const W = Math.max(300, Math.round(el.clientWidth || 800)), H = Math.max(140, Math.round(el.clientHeight || 230)), X0 = 44, X1 = W - 10, Y0 = 18, Y1 = H - 36;
    const unit = this._unit(series[0][0]);
    const isW = unit === 'W' || unit === 'kW';
    const lines = series.map(([id, color, label]) => {
      const f = this._unit(id) === 'kW' ? 1000 : 1;
      let pts = (hist[id] || []).map(([t, v]) => [Math.max(t, t0), parseFloat(v) * f]);
      if (pts.length > 700) { const k = Math.ceil(pts.length / 700); pts = pts.filter((_, i) => i % k === 0 || i === pts.length - 1); }
      return { id, color, label, pts };
    });
    const vals = lines.flatMap((l) => l.pts.map((p) => p[1])).filter(Number.isFinite);
    if (!vals.length) { el.innerHTML = '<div class="empty">Šiame laikotarpyje rodmenų nėra.</div>'; return hist; }
    let mn = Math.min(...vals), mx = Math.max(...vals);
    if (isW) mn = Math.min(0, mn);
    if (mn === mx) { mn -= 1; mx += 1; }
    const pad = (mx - mn) * 0.1; mx += pad; if (!isW || mn < 0) mn -= pad;
    const div = isW && Math.max(Math.abs(mx), Math.abs(mn)) >= 1000 ? 1000 : 1;
    // round axis: steps of 1/2/2.5/5 × 10ⁿ so the gridlines read 0 · 20 · 40 · 60, not −9 · 12 · 35 · 57
    const raw = (mx - mn) / div / 3, mag = 10 ** Math.floor(Math.log10(raw)), stepU = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw) * div;
    mn = Math.floor(mn / stepU) * stepU; mx = mn + 3 * stepU;
    while (mx < Math.max(...vals)) mx += stepU;
    const nTicks = Math.round((mx - mn) / stepU);
    const axisU = isW ? (div === 1000 ? 'kW' : 'W') : unit;
    const x = (t) => X0 + ((t - t0) / (t1 - t0)) * (X1 - X0);
    const y = (v) => Y0 + ((mx - v) / (mx - mn)) * (Y1 - Y0);
    let svg = '';
    for (let i = 0; i <= nTicks; i++) {
      const yy = Y0 + i * (Y1 - Y0) / nTicks;
      const v = (mx - i * stepU) / div;
      svg += `<line x1="${X0}" x2="${X1}" y1="${yy}" y2="${yy}" stroke="#414659"/><text x="1" y="${yy + 4}">${nf(v, stepU / div < 1 ? (stepU / div < 0.5 ? 2 : 1) : 0)}</text>`;
    }
    svg += `<text x="1" y="12" opacity=".7">${esc(axisU)}</text>`;
    if (bandId && hist[bandId]) {
      const b = hist[bandId];
      for (let i = 0; i < b.length; i++) {
        if (b[i][1] !== 'on') continue;
        const a = Math.max(b[i][0], t0), e = i + 1 < b.length ? b[i + 1][0] : t1;
        svg += `<rect x="${x(a).toFixed(1)}" y="${Y1 + 4}" width="${Math.max(1, x(e) - x(a)).toFixed(1)}" height="8" fill="#5dd5fb" rx="1"/>`;
      }
    }
    for (const l of lines) {
      let seg = [], prev = null;
      const flush = () => {
        if (seg.length > 1) svg += `<polyline class="draw" pathLength="1" points="${seg.join(' ')}" fill="none" stroke="${l.color}" stroke-width="2" stroke-linejoin="round"/>`;
        else if (seg.length === 1) { const [cx, cy] = seg[0].split(','); svg += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${l.color}"/>`; }
        seg = [];
      };
      for (const [t, v] of l.pts) {
        if (!Number.isFinite(v)) { flush(); prev = null; continue; }
        // sensors report on change: hold the previous value until the next point (step line)
        if (prev) seg.push(`${x(t).toFixed(1)},${y(prev[1]).toFixed(1)}`);
        seg.push(`${x(t).toFixed(1)},${y(v).toFixed(1)}`);
        prev = [t, v];
      }
      flush();
    }
    const fmtT = (t) => (hours > 48 ? ltD(t) : hhmm(new Date(t)));
    svg += `<text x="${X0}" y="${H - 4}">${fmtT(t0)}</text><text x="${(X0 + X1) / 2}" y="${H - 4}" text-anchor="middle">${fmtT((t0 + t1) / 2)}</text><text x="${X1}" y="${H - 4}" text-anchor="end">${fmtT(t1)}</text>`;
    svg += `<line id="cross" x1="0" x2="0" y1="${Y0}" y2="${Y1}" stroke="#8b90a5" stroke-dasharray="3 3" opacity="0"/><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="transparent" class="hit"/>`;
    this._paintChart(el, `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${svg}</svg><div class="tip"></div>`);
    // hover readout
    const sv = el.querySelector('svg'), tip = el.querySelector('.tip'), cross = el.querySelector('#cross');
    const valueAt = (pts, t) => { let lo = 0, hi = pts.length - 1, ans = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (pts[m][0] <= t) { ans = pts[m]; lo = m + 1; } else hi = m - 1; } return ans ? ans[1] : NaN; };
    el.querySelector('.hit').addEventListener('pointermove', (e) => {
      const r = sv.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const t = t0 + ((px - X0) / (X1 - X0)) * (t1 - t0);
      cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('opacity', 1);
      tip.innerHTML = `<div style="color:var(--muted)">${hours > 48 ? ltD(t, 'dt') : ltD(t, 'time')}</div>` + lines.map((l) => { const v = valueAt(l.pts, t); const f = fmtVal(v, isW ? 'W' : this._unit(l.id)); return `<div><span style="color:${l.color}">●</span> ${esc(l.label)}: ${f.n} ${f.u}</div>`; }).join('');
      tip.style.left = (e.clientX - el.getBoundingClientRect().left) + 'px';
      tip.style.top = (e.clientY - el.getBoundingClientRect().top - 8) + 'px';
      tip.style.opacity = 1;
    });
    el.querySelector('.hit').addEventListener('pointerleave', () => { tip.style.opacity = 0; cross.setAttribute('opacity', 0); });
    return hist;
  },
};

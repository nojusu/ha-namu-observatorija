/* Namų observatorija – Heating (Šildymas): heat pump diagram, controls, COP and statistics.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { esc, nf, pl, durT, ltD } = await import(`../util.js${Q}`);

export default {
  _cop(k) {
    // the vitocal_cop package sensors come first; own statistics only fill the gaps
    const v = this._num(this._slot(k));
    if (v >= 1 && v <= 7) return v;
    this._loadCop();
    return this._copStat?.v[k] ?? NaN;
  },

  /** COP = heat ÷ electricity from recorder statistics, counted only over hours where both meters have data. */
  async _loadCop() {
    if (this._copBusy || (this._copStat && Date.now() - this._copStat.t < 600e3)) return;
    const ids = { hh: this._slot('hp_heat_heating'), hd: this._slot('hp_heat_dhw'), eh: this._slot('hp_el_heating_total'), ed: this._slot('hp_el_dhw_total') };
    if (!ids.hh || !ids.eh) return;
    this._copBusy = true;
    try {
      const now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const m0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), lm0 = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      const y0 = new Date(now.getFullYear(), 0, 1).getTime(), s0 = Math.min(lm0, y0);
      const list = Object.values(ids).filter(Boolean);
      const st = await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(s0).toISOString(), end_time: now.toISOString(), statistic_ids: list, period: 'hour', types: ['change'] });
      const rows = {};
      for (const id of list) rows[id] = (st[id] || []).map((r) => [typeof r.start === 'number' ? r.start : Date.parse(r.start), r.change]).filter(([, c]) => Number.isFinite(c));
      const first = (id) => (rows[id]?.length ? rows[id][0][0] : Infinity);
      const sum = (id, a, b) => (rows[id] || []).reduce((x, [t, c]) => (t >= a && t < b ? x + c : x), 0);
      const kinds = { heating: [[ids.hh], [ids.eh]], dhw: [[ids.hd], [ids.ed]], system: [[ids.hh, ids.hd], [ids.eh, ids.ed]] };
      const win = { today: [d0, Infinity], yesterday: [d0 - 864e5, d0], month: [m0, Infinity], last: [lm0, m0], year: [y0, Infinity] };
      const v = {}, info = {};
      for (const [kind, [heat, el]] of Object.entries(kinds)) {
        if (heat.some((x) => !x) || el.some((x) => !x)) continue;
        for (const [w, [a, b]] of Object.entries(win)) {
          const start = Math.max(a, ...heat.map(first), ...el.map(first));
          const key = w === 'year' ? (kind === 'system' ? 'hp_scop_year' : `hp_scop_${kind}_year`) : `hp_cop_${kind}_${w}`;
          let cop = NaN, H = 0, E = 0;
          if (start < b) {
            H = heat.reduce((x, id) => x + sum(id, start, b), 0); E = el.reduce((x, id) => x + sum(id, start, b), 0);
            // ViCare reports electricity late and in coarse steps: too little of it means the ratio is not meaningful yet
            // (same limits as the vitocal_cop package)
            const minE = w === 'year' ? 10 : w === 'month' || w === 'last' ? (kind === 'dhw' ? 3 : 5) : w === 'yesterday' ? (kind === 'dhw' ? 1 : 3) : (kind === 'dhw' ? 1 : 2);
            if (E >= minE && H > 0) { const c = H / E; if (c >= 1 && c <= 7) cop = c; }
          }
          v[key] = cop; info[key] = { H, E, from: start };
        }
      }
      this._copStat = { t: Date.now(), v, info };
      this._refresh?.();
    } catch { this._copStat = { t: Date.now() - 480e3, v: {}, info: {} }; } finally { this._copBusy = false; }
  },

  /**
   * Daily heating COP against the day's mean outdoor temperature, this heating season (from September) and the one before.
   * "Expected" is a straight line fitted to last season's days (or to all days while there are too few), so a day well
   * under the line is a day the heat pump did worse than it used to at that temperature.
   */
  async _copOutdoor(el) {
    const s = (k) => this._slot(k);
    const ids = { heat: s('hp_heat_heating'), el: s('hp_el_heating_total') || s('hp_heating_today'), out: s('hp_outdoor') || s('outdoor_temp') };
    const sum = this.shadowRoot.getElementById('copOutSum');
    if (!ids.heat || !ids.el || !ids.out) {
      el.innerHTML = '<div class="empty">Reikia šilumos ir elektros skaitiklių bei lauko temperatūros.<br><small>Nustatymai → Šildymas: „Pagaminta šiluma šildymui“, „Elektra šildymui“, „Lauko temperatūra (ŠS)“.</small></div>';
      if (sum) sum.innerHTML = '';
      return;
    }
    const now = new Date(), y = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
    const s0 = +new Date(y, 8, 1), p0 = +new Date(y - 1, 8, 1);
    const key = Object.values(ids).join('|');
    if (!this._copOut || this._copOut.key !== key || Date.now() - this._copOut.t > 1800e3) {
      if (!this._copOutBusy) {
        this._copOutBusy = (async () => {
          let st = {};
          try { st = await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(p0).toISOString(), end_time: now.toISOString(), statistic_ids: Object.values(ids), period: 'day', types: ['change', 'mean'] }); } catch { st = {}; }
          const m = (id, f) => new Map((st[id] || []).map((r) => [typeof r.start === 'number' ? r.start : Date.parse(r.start), r[f]]));
          const H = m(ids.heat, 'change'), E = m(ids.el, 'change'), T = m(ids.out, 'mean');
          const pts = [];
          for (const [t, h] of H) {
            const e = E.get(t), temp = T.get(t);
            // too little electricity in a day (mild weather, late meter) makes the ratio meaningless
            if (!(e >= 1.5) || !(h > 0) || !Number.isFinite(temp)) continue;
            const cop = h / e;
            if (cop < 1 || cop > 7) continue;
            pts.push({ t, temp, cop, e, h, cur: t >= s0 });
          }
          this._copOut = { key, t: Date.now(), pts };
        })().finally(() => { this._copOutBusy = null; });
      }
      await this._copOutBusy;
    }
    this._copOutDraw(el, sum, this._copOut?.pts || []);
  },

  _copOutDraw(el, sum, pts) {
    if (!pts.length) {
      el.innerHTML = '<div class="empty">Šiam sezonui duomenų dar nėra.<br><small>Reikia skaitiklių su ilgalaike statistika (state_class) ir bent kelių šildymo dienų.</small></div>';
      if (sum) sum.innerHTML = '';
      return;
    }
    // least-squares line cop = a + b·temp
    const fit = (arr) => {
      const n = arr.length, mx = arr.reduce((x, p) => x + p.temp, 0) / n, my = arr.reduce((x, p) => x + p.cop, 0) / n;
      const sxx = arr.reduce((x, p) => x + (p.temp - mx) ** 2, 0), sxy = arr.reduce((x, p) => x + (p.temp - mx) * (p.cop - my), 0);
      const b = sxx > 1 ? sxy / sxx : 0;
      return { a: my - b * mx, b, n };
    };
    const prev = pts.filter((p) => !p.cur), cur = pts.filter((p) => p.cur);
    // fit twice: bad days (defrost, a fault) would otherwise drag the line down, so the second pass leaves them out
    const robust = (arr) => { const f = fit(arr), ok = arr.filter((p) => Math.abs(p.cop - (f.a + f.b * p.temp)) <= 0.15 * (f.a + f.b * p.temp)); return ok.length >= arr.length / 2 && ok.length >= 8 ? fit(ok) : f; };
    const base = prev.length >= 20 ? robust(prev) : pts.length >= 8 ? robust(pts) : null;
    const trendEl = this.shadowRoot.getElementById('copOutTrend');
    if (trendEl) trendEl.textContent = base ? (prev.length >= 20 ? 'Praėjusio sezono tendencija' : 'Tendencija') : 'Tendencija (per mažai dienų)';
    const exp = (p) => (base ? base.a + base.b * p.temp : NaN);
    for (const p of pts) { p.exp = exp(p); p.low = p.cur && Number.isFinite(p.exp) && p.cop < p.exp * 0.85; }

    const W = Math.max(300, Math.round(el.clientWidth || 800)), Hh = Math.max(200, Math.round(el.clientHeight || 320)), X0 = 34, X1 = W - 10, Y0 = 12, Y1 = Hh - 26;
    let tmin = Math.floor(Math.min(...pts.map((p) => p.temp)) / 5) * 5, tmax = Math.ceil(Math.max(...pts.map((p) => p.temp)) / 5) * 5;
    if (tmax - tmin < 10) tmax = tmin + 10;
    const cmax = Math.max(4, Math.ceil(Math.max(...pts.map((p) => p.cop))));
    const x = (t) => X0 + ((t - tmin) / (tmax - tmin)) * (X1 - X0), yy = (c) => Y1 - ((c - 1) / (cmax - 1)) * (Y1 - Y0);
    let svg = '';
    for (let c = 1; c <= cmax; c++) svg += `<line x1="${X0}" x2="${X1}" y1="${yy(c)}" y2="${yy(c)}" stroke="#414659" stroke-opacity="${c === 1 ? 1 : 0.6}"/><text x="${X0 - 6}" y="${yy(c) + 4}" text-anchor="end">${c}</text>`;
    const tstep = tmax - tmin > 30 ? 10 : 5;
    for (let t = tmin; t <= tmax; t += tstep) svg += `<line x1="${x(t)}" x2="${x(t)}" y1="${Y0}" y2="${Y1}" stroke="#414659" stroke-opacity="${t === 0 ? 0.9 : 0.3}"/><text x="${x(t)}" y="${Hh - 8}" text-anchor="middle">${t} °C</text>`;
    if (base) {
      const tl = [tmin, tmax].map((t) => [x(t), yy(Math.max(1, Math.min(cmax, base.a + base.b * t)))]);
      svg += `<line class="draw" pathLength="1" x1="${tl[0][0].toFixed(1)}" y1="${tl[0][1].toFixed(1)}" x2="${tl[1][0].toFixed(1)}" y2="${tl[1][1].toFixed(1)}" stroke="#f5c56b" stroke-width="2" stroke-dasharray="6 5" opacity=".85"/>`;
    }
    const dot = (p, i) => `<circle cx="${x(p.temp).toFixed(1)}" cy="${yy(p.cop).toFixed(1)}" r="${p.cur ? 4 : 3}" fill="${p.cur ? (p.low ? '#ffb38a' : '#5dd5fb') : '#8b90a5'}" opacity="${p.cur ? 0.9 : 0.35}" data-i="${i}"/>`;
    // last season under this one, so the current days stay on top
    svg += pts.map((p, i) => (p.cur ? '' : dot(p, i))).join('') + pts.map((p, i) => (p.cur ? dot(p, i) : '')).join('');
    svg += `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="transparent" class="hit"/>`;
    this._paintChart(el, `<svg viewBox="0 0 ${W} ${Hh}">${svg}</svg><div class="tip"></div>`);
    const sv = el.querySelector('svg'), tip = el.querySelector('.tip');
    const line = (p) => `<div style="color:var(--muted)">${esc(ltD(p.t, 'wday'))}${p.cur ? '' : ' · praėjęs sezonas'}</div><div>Lauke: ${nf(p.temp, 1)} °C</div><div>COP: ${nf(p.cop, 2)}${Number.isFinite(p.exp) ? ` <span style="color:var(--muted)">(tikėtasi ${nf(p.exp, 2)})</span>` : ''}</div><div style="color:var(--muted)">${nf(p.h, 1)} kWh šilumos / ${nf(p.e, 1)} kWh elektros</div>`;
    el.querySelector('.hit').addEventListener('pointermove', (e) => {
      const r = sv.getBoundingClientRect(), k = W / r.width, mx = (e.clientX - r.left) * k, my = (e.clientY - r.top) * k;
      let best = null, bd = 14 * k;
      for (const p of pts) { const d = Math.hypot(x(p.temp) - mx, yy(p.cop) - my); if (d < bd && (p.cur || !best || !best.cur)) { bd = d; best = p; } }
      if (!best) { tip.style.opacity = 0; return; }
      tip.innerHTML = line(best);
      tip.style.left = (x(best.temp) / k) + 'px'; tip.style.top = (yy(best.cop) / k - 8) + 'px'; tip.style.opacity = 1;
    });
    el.querySelector('.hit').addEventListener('pointerleave', () => { tip.style.opacity = 0; });

    if (!sum) return;
    const avg = (a, f) => a.reduce((x, p) => x + f(p), 0) / a.length;
    const scop = (a) => a.reduce((x, p) => x + p.h, 0) / a.reduce((x, p) => x + p.e, 0);
    const low = cur.filter((p) => p.low).sort((a, b) => (a.cop / a.exp) - (b.cop / b.exp));
    // same-temperature comparison: this season's days vs. last season's line, as one number
    const rel = base && prev.length >= 20 && cur.length ? avg(cur, (p) => p.cop / p.exp) - 1 : NaN;
    const row = (label, v1, v2, v3, v4, cls = '') => `<div class="cmp ${cls}"><span>${label}</span><span class="d">${v1}</span><span class="d">${v2}</span><b class="now">${v3}</b><span class="prev">${v4}</span></div>`;
    sum.innerHTML = `<div style="margin-top:14px">
 <div class="cmp head"><span></span><span>dienų</span><span>lauke</span><span>COP</span><span>skirt.</span></div>
 ${cur.length ? row('Šis sezonas', cur.length, `${nf(avg(cur, (p) => p.temp), 1)}°`, nf(scop(cur), 2), Number.isFinite(rel) ? `${rel >= 0 ? '+' : '−'}${nf(Math.abs(rel) * 100, 0)} %` : '', Number.isFinite(rel) ? (rel >= 0.005 ? 'up' : rel <= -0.05 ? 'down' : '') : '') : ''}
 ${prev.length ? row('Praėjęs sezonas', prev.length, `${nf(avg(prev, (p) => p.temp), 1)}°`, nf(scop(prev), 2), '') : ''}
 ${low.length ? `<div class="cmp head" style="margin-top:14px"><span style="text-align:left">Prasčiausios dienos (${low.length} ${pl(low.length, 'diena', 'dienos', 'dienų')} ≥15 % žemiau)</span><span></span><span>lauke</span><span>COP</span><span>tikėtasi</span></div>
 ${low.slice(0, 5).map((p) => row(esc(ltD(p.t, 'wday')), '', `${nf(p.temp, 1)}°`, nf(p.cop, 2), nf(p.exp, 2), 'down')).join('')}` : base && cur.length ? '<p class="hint" style="margin-top:10px">Šį sezoną nė viena diena nebuvo gerokai (15 %) prastesnė nei tikėtasi.</p>' : ''}
</div>`;
  },

  _v_heating() {
    const s = (k) => this._slot(k);
    const HT = ['ctl', 'stats'];
    return `${this._setupHint(/^hp_/, 'Šilumos siurblio sensoriai nepasirinkti. Nustatymai → Šildymas.')}${this._tabs('heating', [['ctl', 'Valdymas'], ['stats', 'Statistika']])}
<section data-tab="ctl" ${this._subTab('heating', HT) === 'ctl' ? '' : 'hidden'}>
<article class="card diagram" data-more="${esc(s('hp_climate'))}">${this._edit('slots.hp_supply')}
<svg viewBox="0 0 800 250">
 <rect x="40" y="55" width="160" height="150" rx="8" fill="#272a34" stroke="#414659"/>
 <circle cx="120" cy="130" r="50" fill="#191b25" stroke="#414659"/>
 <g id="hFan" class="spin" style="transform-origin:120px 130px;--dur:.8s"><path d="M120 130 L120 88 M120 130 L156 151 M120 130 L84 151" stroke="#5dd5fb" stroke-width="5" stroke-linecap="round"/></g>
 <circle cx="120" cy="130" r="6" fill="#5dd5fb"/>
 <text x="40" y="40" class="lbl">Lauko blokas</text>
 <text x="40" y="232" class="lbl" id="hCompTxt">Kompresorius</text>
 <path d="M200 95 H560" stroke="#3a2a24" stroke-width="10" stroke-linecap="round"/>
 <path d="M560 165 H200" stroke="#26304a" stroke-width="10" stroke-linecap="round"/>
 <path id="hSup" class="flow off" d="M200 95 H560" stroke="#ffb38a" stroke-width="4"/>
 <path id="hRet" class="flow off" d="M560 165 H200" stroke="#b5c4ff" stroke-width="4"/>
 <text x="250" y="80" class="lbl">Tiekimas</text><text x="350" y="80" class="big" data-ent="${esc(s('hp_supply'))}" data-plain="1">—</text>
 <text x="250" y="195" class="lbl">Grįžimas</text><text x="350" y="195" class="big" data-ent="${esc(s('hp_return'))}" data-plain="1">—</text>
 <text x="460" y="138" class="lbl" text-anchor="middle" id="hDelta"></text>
 <rect x="560" y="55" width="200" height="150" rx="8" fill="#272a34" stroke="#414659"/>
 <text x="580" y="88" class="lbl">Grindinis šildymas</text>
 ${s('hp_thermal') ? '<text x="560" y="40" class="lbl">Šiluma</text>' : ''}<text x="760" y="40" class="big" text-anchor="end" data-ent="${esc(s('hp_thermal'))}" data-plain="1"></text>
 <path d="M580 110 q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#ffb38a" stroke-width="2" fill="none" opacity=".7"/>
 <rect x="580" y="125" width="40" height="60" rx="5" fill="#191b25" stroke="#414659"/>
 <rect id="tankFill" x="582" y="183" width="36" height="0" rx="3" fill="#ffb38a" opacity=".75" style="transition:height .6s cubic-bezier(.23,1,.32,1),y .6s cubic-bezier(.23,1,.32,1)"/>
 <text x="636" y="143" class="lbl tank">Karštas vanduo</text>
 <text x="636" y="168" class="big tank" data-ent="${esc(s('hp_hot_water'))}" data-plain="1">—</text>
 <text x="636" y="185" class="lbl" id="tankMax"></text>
</svg></article>
<div class="four mt">
 ${this._stat('Karštas vanduo', 'hp_hot_water', 'orange', '', 'd1')}
 ${this._stat('Lauke', 'hp_outdoor', 'blue', '', 'd2')}
 ${this._stat('Vandens srautas', 'hp_flow', 'sage', '', 'd3')}
 ${this._stat('Sistemos slėgis', 'hp_pressure', 'rose', '', 'd4')}
</div>
${this._heatCtl()}
</section>
<section data-tab="stats" ${this._subTab('heating', HT) === 'stats' ? '' : 'hidden'}>
${this._periodBar()}
${this._sumHead()}
<div class="kpis">
 ${this._kpiCard('h_el', 'Suvartota elektros', 'gold', 'd1', 'hp_today')}
 ${this._kpiCard('h_heat', 'Pagaminta šilumos', 'orange', 'd2', 'hp_heat_heating')}
 ${this._kpiCard('h_cop', 'Efektyvumas (COP)', 'sage', 'd3', 'hp_cop_system_month')}
 ${this._kpiCard('h_comp', 'Kompresorius dirbo', 'blue', 'd4', 'hp_compressor_hours')}
 ${this._kpiCard('h_rod', 'Tenas dirbo', 'rose', 'd5', 'hp_rod_hours')}
 ${this._kpiCard('h_out', 'Lauke vidutiniškai', 'blue', 'd6', 'hp_outdoor')}
 ${this._kpiCard('h_dhw', 'Karštas vanduo vidutiniškai', 'orange', 'd1', 'hp_hot_water')}
 ${this._kpiCard('h_sup', 'Tiekimas vidutiniškai', 'gold', 'd2', 'hp_supply')}
</div>
<article class="card chart-card mt">${this._edit('slots.hp_heating_today')}<div class="heading"><h2>Elektra ir šiluma</h2><span class="unit" data-bunit="hp"></span></div>
 <div class="legend"><span style="--c:var(--gold)">Elektra šildymui</span><span style="--c:var(--orange)">Elektra karštam vandeniui</span><span style="--c:var(--primary)">Pagaminta šiluma</span></div>
 <div class="chart" data-chart="hpbars"></div></article>
<div class="copgrid">
 <article class="card copcard d1" data-more="${esc(s('hp_cop_system_month'))}">${this._edit('slots.hp_cop_system_month')}
  <div class="label">COP · <span data-plabel="cur">${esc(this._pLabel())}</span></div>
  <svg viewBox="0 0 200 120" class="gauge"><path class="gtrack" d="M20 110 A80 80 0 0 1 180 110"/><path id="copArc" class="garc" d="M20 110 A80 80 0 0 1 180 110" pathLength="100"/><text id="copVal" x="100" y="98" text-anchor="middle" class="gval">—</text></svg>
  <div class="gsub" id="copSub">skaičiuojama…</div></article>
 <article class="card c-orange d2" data-more="${esc(s('hp_thermal'))}">${this._edit('slots.hp_thermal')}
  <div class="label">Šiluminė galia dabar</div>${s('hp_thermal') ? this._bind(s('hp_thermal')) : '<div class="reading">—</div>'}
  <div class="split"><span>Šildymas <b data-ent="${esc(s('hp_thermal_heating'))}" class="val"><b>—</b><small></small></b></span><span>Karštas vanduo <b data-ent="${esc(s('hp_thermal_dhw'))}" class="val"><b>—</b><small></small></b></span></div>
  <div class="spark" data-spark="hp_thermal" data-color="#ffb38a"></div></article>
 <article class="card d3 copt">${this._edit('slots.hp_cop_heating_month')}<div class="heading"><h2>COP pagal laikotarpį</h2>${this._copMenu()}</div>
  <div class="cmp head"><span></span><span>šiandien</span><span>vakar</span><span>šis mėn.</span><span>praėjęs</span></div>
  ${['heating', 'dhw', 'system'].map((k, i) => `<div class="cmp" data-cmp="hp_cop_${k}_month|hp_cop_${k}_last" data-day="hp_cop_${k}_today|hp_cop_${k}_yesterday" data-more="${esc(s('hp_cop_' + k + '_today'))}"><span>${['Šildymas', 'Karštas vanduo', 'Sistema'][i]}</span><span class="d t">—</span><span class="d y">—</span><b class="now">—</b><span class="prev">—</span></div>`).join('')}
  <p class="hint" id="toolMsg" hidden></p>
  <div class="cmp yr"><span>SCOP šiais metais</span><b id="scopYear">—</b><span class="prev" title="Viessmann skaičiuotas sezoninis koeficientas">${(() => { const v = this._num(s('hp_scop')); return Number.isFinite(v) ? 'Viessmann ' + nf(v, 1) : ''; })()}</span></div></article>
</div>
<article class="card chart-card mt">${this._edit('slots.hp_heat_heating')}<div class="heading"><h2>COP pagal lauko temperatūrą</h2><span class="unit">vienas taškas yra viena diena</span></div>
 <div class="legend"><span style="--c:var(--primary)">Šis sezonas</span><span style="--c:var(--orange)">Prasčiau nei tikėtasi</span><span style="--c:#8b90a5">Praėjęs sezonas</span><span style="--c:var(--gold)" id="copOutTrend">Tendencija</span></div>
 <div class="chart tall" data-chart="copout"></div>
 <div id="copOutSum"></div></article>
<article class="card chart-card mt">${this._edit('slots.hp_hot_water')}<div class="heading"><h2>Temperatūros</h2><span class="unit" data-plabel="cur">${esc(this._pLabel())}</span></div>
 <div class="legend"><span style="--c:var(--orange)">Karštas vanduo</span><span style="--c:var(--gold)">Tiekimas</span><span style="--c:var(--blue)">Lauke</span><span style="--c:#5dd5fb">Kompresorius veikia</span></div>
 <div class="chart tall" data-chart="heat"></div></article>
<article class="card chart-card">${this._edit('slots.hp_thermal')}<div class="heading"><h2>Šiluminė galia</h2><span class="unit" data-plabel="cur">${esc(this._pLabel())}</span></div>
 <div class="legend"><span style="--c:var(--orange)">Šildymas</span><span style="--c:var(--blue)">Karštas vanduo</span><span style="--c:#5dd5fb">Kompresorius veikia</span></div>
 <div class="chart" data-chart="thermal"></div></article>
</section>`;
  },

  _refreshHeating(set) {
    const root = this.shadowRoot;
    const comp = this._on(this._slot('hp_compressor'));
    const circ = this._slot('hp_circulation') ? this._on(this._slot('hp_circulation')) : comp;
    root.getElementById('hFan')?.classList.toggle('on', comp);
    root.getElementById('hSup')?.classList.toggle('off', !circ);
    root.getElementById('hRet')?.classList.toggle('off', !circ);
    set('hCompTxt', 'Kompresorius ' + (comp ? 'veikia' : 'stovi'));
    const t = this._num(this._slot('hp_hot_water')), mx = this._num(this._slot('hp_hot_water_max')) || 60;
    const fill = root.getElementById('tankFill');
    if (fill && Number.isFinite(t)) { const h = Math.max(2, Math.min(56, ((t - 10) / (mx - 10)) * 56)); fill.setAttribute('height', h); fill.setAttribute('y', 183 - h); }
    set('tankMax', Number.isFinite(mx) ? `iki ${nf(mx, 0)} °C` : '');
    const sup = this._num(this._slot('hp_supply')), ret = this._num(this._slot('hp_return'));
    set('hDelta', Number.isFinite(sup) && Number.isFinite(ret) ? `ΔT ${nf(sup - ret, 1)} K` : '');
    root.querySelectorAll('[data-cmp]').forEach((row) => {
      const [a, b] = row.dataset.cmp.split('|').map((k) => this._cop(k));
      const now = row.querySelector('.now'), prev = row.querySelector('.prev');
      if (row.dataset.day) {
        const [t, y] = row.dataset.day.split('|').map((k) => this._cop(k));
        row.querySelector('.t').textContent = Number.isFinite(t) ? nf(t, 1) : '—';
        row.querySelector('.y').textContent = Number.isFinite(y) ? nf(y, 1) : '—';
      }
      now.textContent = Number.isFinite(a) ? nf(a, 1) : '—';
      prev.textContent = Number.isFinite(b) ? nf(b, 1) : '—';
      const inf = this._copStat?.info || {};
      row.querySelectorAll('.t,.y,.now,.prev').forEach((el, i) => { const k = (i < 2 ? row.dataset.day.split('|')[i] : row.dataset.cmp.split('|')[i - 2]); const sv = this._num(this._slot(k)), o = inf[k]; el.title = sv >= 1 && sv <= 7 ? 'iš vitocal_cop paketo' : o ? (Number.isFinite(this._copStat.v[k]) ? `šiluma ${nf(o.H, 1)} kWh ÷ elektra ${nf(o.E, 1)} kWh` : 'per mažai elektros duomenų, ViCare juos pateikia vėluodamas') : ''; });
      row.classList.toggle('up', Number.isFinite(a) && Number.isFinite(b) && a > b + 0.05);
      row.classList.toggle('down', Number.isFinite(a) && Number.isFinite(b) && a < b - 0.05);
    });
    const sy = this._cop('hp_scop_year'); set('scopYear', Number.isFinite(sy) ? nf(sy, 1) : '—');
  },

  /** COP for the period; for today/yesterday ViCare's electricity counters lag, so use the month while they are implausible. */
  _copShown(P, kind, heat, el) {
    const v = this._copFor(P, kind, heat, el);
    if (Number.isFinite(v) || !['today', 'yesterday', 'week'].includes(P.k)) return { v, fb: false };
    const m = this._cop(`hp_cop_${kind}_month`);
    return { v: m, fb: Number.isFinite(m) };
  },

  _copFor(P, kind, heat, el) {
    const key = { today: 'today', yesterday: 'yesterday', month: 'month', last_month: 'last' }[P.k];
    let v = key ? this._cop(`hp_cop_${kind}_${key}`) : NaN;
    if (!Number.isFinite(v) && P.k === 'year' && kind === 'system') v = this._cop('hp_scop_year');
    if (!Number.isFinite(v) && heat > 0 && el > 0.3) { const c = heat / el; if (c > 0.5 && c < 9) v = c; }
    return v;
  },

  async _fillHeating(P, tok) {
    const s = (k) => this._slot(k);
    const ids = ['hp_today', 'hp_heating_today', 'hp_dhw_today', 'hp_heat_heating', 'hp_heat_dhw', 'hp_compressor_hours', 'hp_compressor_starts', 'hp_rod_hours', 'hp_outdoor', 'hp_hot_water', 'hp_supply'].map(s);
    const { cur, prev } = await this._two(ids, P);
    if (tok !== this._ptok) return;
    const add = (a, b) => (Number.isFinite(a) || Number.isFinite(b) ? (Number.isFinite(a) ? a : 0) + (Number.isFinite(b) ? b : 0) : NaN);
    const elH = this._chg(cur, s('hp_heating_today'), P, 'hp_heating_today'), elD = this._chg(cur, s('hp_dhw_today'), P, 'hp_dhw_today');
    let el = this._chg(cur, s('hp_today'), P, 'hp_today');
    if (!Number.isFinite(el)) el = add(elH, elD);
    const elP = Number.isFinite(prev[s('hp_today')]?.change) ? prev[s('hp_today')].change : add(prev[s('hp_heating_today')]?.change, prev[s('hp_dhw_today')]?.change);
    const hH = cur[s('hp_heat_heating')]?.change, hD = cur[s('hp_heat_dhw')]?.change, heat = add(hH, hD);
    const heatP = add(prev[s('hp_heat_heating')]?.change, prev[s('hp_heat_dhw')]?.change);
    const f1 = (v) => (Number.isFinite(v) ? nf(v, 1) : '—');
    this._setKpi('h_el', el, 'kWh', elP, { sub: Number.isFinite(elH) || Number.isFinite(elD) ? `šildymui ${f1(elH)} · vandeniui ${f1(elD)}` : '' });
    this._setKpi('h_heat', heat, 'kWh', heatP, { sub: this._covNote(cur[s('hp_heat_heating')], P) || (Number.isFinite(hH) ? `šildymui ${f1(hH)} · vandeniui ${f1(hD)}` : '') });
    const cS = this._copShown(P, 'system', heat, el), cH = this._copShown(P, 'heating', hH, elH), cD = this._copShown(P, 'dhw', hD, elD);
    const cop = cS.v, copH = cH.v, copD = cD.v, isFb = cS.fb;
    this._setKpi('h_cop', cop, '', isFb ? NaN : heatP > 0 && elP > 0.3 ? heatP / elP : NaN, { better: 'up', sub: (isFb ? 'šio mėnesio: ' : '') + `šildymo ${f1(copH)}, vandens ${f1(copD)}` });
    const hrs = cur[s('hp_compressor_hours')]?.change, starts = cur[s('hp_compressor_starts')]?.change;
    this._setKpi('h_comp', hrs, 'val.', prev[s('hp_compressor_hours')]?.change, { sub: Number.isFinite(starts) ? `${nf(starts, 0)} ${pl(starts, 'paleidimas', 'paleidimai', 'paleidimų')}${starts > 0 && hrs > 0 ? ' · ciklas ~' + durT((hrs / starts) * 3600e3) : ''}` : '' });
    this._setKpi('h_rod', cur[s('hp_rod_hours')]?.change, 'val.', prev[s('hp_rod_hours')]?.change, { better: 'down' });
    const mm = (o) => (o && Number.isFinite(o.min) ? `${nf(o.min, 1)}…${nf(o.max, 1)} °C` : '');
    this._setKpi('h_out', cur[s('hp_outdoor')]?.mean, '°C', prev[s('hp_outdoor')]?.mean, { diff: true, sub: mm(cur[s('hp_outdoor')]) });
    this._setKpi('h_dhw', cur[s('hp_hot_water')]?.mean, '°C', prev[s('hp_hot_water')]?.mean, { diff: true, sub: mm(cur[s('hp_hot_water')]) });
    this._setKpi('h_sup', cur[s('hp_supply')]?.mean, '°C', prev[s('hp_supply')]?.mean, { diff: true, sub: mm(cur[s('hp_supply')]) });
    // gauge
    const root = this.shadowRoot, arc = root.getElementById('copArc');
    if (arc) {
      const fb = this._num(s('hp_scop')), v = Number.isFinite(cop) ? cop : NaN;
      const f = Number.isFinite(v) ? Math.max(0, Math.min(1, v / 6)) : 0;
      arc.style.strokeDashoffset = String(100 - f * 100);
      arc.style.stroke = !Number.isFinite(v) ? 'var(--line)' : v < 2.5 ? 'var(--orange)' : v < 3.5 ? 'var(--gold)' : 'var(--primary)';
      const cv = root.getElementById('copVal');
      if (Number.isFinite(v)) this._tween(cv, v, '', true); else { cv._v = undefined; cv.textContent = '—'; }
      const sub = root.getElementById('copSub');
      if (sub) sub.textContent = Number.isFinite(v) ? `${isFb ? 'šio mėnesio · ' : ''}šildymo ${f1(copH)}, karšto vandens ${f1(copD)}` : (Number.isFinite(fb) ? `kaupiami duomenys · Viessmann SCOP ${nf(fb, 1)}` : 'kaupiami duomenys…');
    }
  },

  _heatCtl() {
    const s = (k) => this._slot(k), cl = this._st(s('hp_climate')), wh = this._st(s('hp_dhw_heater')), dm = this._st(s('hp_dhw_mode'));
    if (!cl && !wh) return '';
    const HV = { off: 'Išjungta', auto: 'Automatiškai', heat: 'Šildymas', cool: 'Vėsinimas', heat_cool: 'Šild./vės.', dry: 'Sausinimas', fan_only: 'Ventiliacija' };
    const PR = { comfort: 'Komfortas', home: 'Namie', sleep: 'Miegas', eco: 'Eko', away: 'Išvykęs', boost: 'Intensyvus', none: 'Joks' };
    const DM = { efficient: 'Taupus', efficient_with_min_comfort: 'Taupus su min. komfortu', comfort: 'Komfortas', off: 'Išjungta', eco: 'Eko', performance: 'Galingas' };
    return `<div class="ctlgrid">
<article class="card ctl d1">${this._edit('slots.hp_climate')}<h2>Šildymo valdymas</h2>
 ${cl ? this._seg('hvac', s('hp_climate'), (cl.attributes.hvac_modes || []).map((m) => [m, HV[m] || m]), 'Režimas') : ''}
 ${cl && (cl.attributes.preset_modes || []).length ? this._seg('preset', s('hp_climate'), cl.attributes.preset_modes.map((m) => [m, PR[m] || m]), 'Programa') : ''}
 ${cl && cl.attributes.temperature != null ? `<div class="crow"><span>Norima temperatūra</span><div class="step" data-step="climate" data-stepent="${esc(s('hp_climate'))}" data-d="0.5"><button data-dd="-1">−</button><b>—</b><button data-dd="1">+</button></div></div>` : ''}
</article>
<article class="card ctl d2">${this._edit('slots.hp_dhw_heater')}<h2>Karštas vanduo</h2>
 ${wh ? `<div class="crow"><span>Norima temperatūra</span><div class="step" data-step="water" data-stepent="${esc(s('hp_dhw_heater'))}" data-d="1"><button data-dd="-1">−</button><b>—</b><button data-dd="1">+</button></div></div>` : ''}
 ${dm ? this._seg('dhwmode', s('hp_dhw_mode'), (dm.attributes.options || []).map((m) => [m, DM[m.replace(/-/g, '_')] || m.replace(/[_-]/g, ' ')]), 'Režimas') : ''}
 ${this._st(s('hp_dhw_once')) ? `<div class="crow"><span>Reikia karšto vandens dabar?</span><button class="pillbtn" data-press="${esc(s('hp_dhw_once'))}">${this._ic('mdi:water-boiler', '♨')}<span class="cl">Pašildyti dabar</span></button></div>` : ''}
</article></div>`;
  },

  /** Heat-pump COP tools, next to the numbers they change. */
  _copMenu() {
    const copIds = Object.keys(this.config.slots || {}).filter((k) => /^hp_(cop|scop)_/.test(k)).map((k) => this._slot(k)).filter((i) => this._st(i));
    const hasMeters = !!(this._st('sensor.vitocal_el_heating_month') && this._st('sensor.e3_vitocal_heating_electricity_consumption_this_month'));
    return `<div class="menuwrap"><button class="icon-btn mbtn" id="copMenuBtn" aria-haspopup="menu" aria-expanded="false" aria-label="COP veiksmai">${this._ic('mdi:dots-horizontal', '⋯')}</button>
 <div class="copmenu" id="copMenu" role="menu" hidden>
  <button role="menuitem" data-tool="cop" ${copIds.length ? '' : 'disabled'}><b>Perskaičiuoti COP</b><small>paketo jutikliai ir statistika</small></button>
  <button role="menuitem" data-tool="vicare"><b>Atnaujinti ViCare duomenis</b><small>naujausia elektra ir temperatūros</small></button>
  ${hasMeters ? '<button role="menuitem" data-tool="calib" data-confirm="1"><b class="cl">Sulyginti su Viessmann</b><small>šildymo skaitikliai nuo mėnesio pradžios</small></button>' : ''}
 </div></div>`;
  },
};

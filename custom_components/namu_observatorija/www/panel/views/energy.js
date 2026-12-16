/* Namų observatorija – Energy (Energija): mirrors the HA Energy dashboard from its prefs.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { PREV } = await import(`../const.js${Q}`);
const { esc, nf, pl, bucketStart, bucketList, ltD, fmtS } = await import(`../util.js${Q}`);

export default {
  /* --------------------------------------------------------------- energy */
  async _energyPrefs() {
    if (this._eprefs && Date.now() - this._eprefs.t < 600e3) return this._eprefs.d;
    let d = null;
    try { d = await this._hass.callWS({ type: 'energy/get_prefs' }); } catch { d = null; }
    this._eprefs = { t: Date.now(), d };
    return d;
  },

  _energyIds(pr) {
    const src = pr?.energy_sources || [];
    const solar = src.filter((x) => x.type === 'solar').map((x) => x.stat_energy_from).filter(Boolean);
    const grids = src.filter((x) => x.type === 'grid');
    const gin = grids.flatMap((g) => (g.flow_from ? g.flow_from.map((f) => f.stat_energy_from) : [g.stat_energy_from])).filter(Boolean);
    const gout = grids.flatMap((g) => (g.flow_to ? g.flow_to.map((f) => f.stat_energy_to) : [g.stat_energy_to])).filter(Boolean);
    const bin = src.filter((x) => x.type === 'battery').map((x) => x.stat_energy_from).filter(Boolean);
    const bout = src.filter((x) => x.type === 'battery').map((x) => x.stat_energy_to).filter(Boolean);
    const gas = src.filter((x) => x.type === 'gas').map((x) => x.stat_energy_from).filter(Boolean);
    const devs = (pr?.device_consumption || []).filter((d) => d.stat_consumption);
    const water = [...(pr?.device_consumption_water || []).filter((d) => d.stat_consumption), ...src.filter((x) => x.type === 'water').map((x) => ({ stat_consumption: x.stat_energy_from, name: 'Vandentiekis' }))];
    return { solar, gin, gout, bin, bout, gas, devs, water };
  },

  _v_energy() {
    const gauge = (k, l, sub) => `<div class="eg"><svg viewBox="0 0 200 120"><path class="gtrack" d="M20 110 A80 80 0 0 1 180 110"/><path id="eg-${k}" class="garc" d="M20 110 A80 80 0 0 1 180 110" pathLength="100"/><text id="egv-${k}" x="100" y="100" text-anchor="middle" class="gval sm">—</text></svg><b>${l}</b><small id="egs-${k}">${sub}</small></div>`;
    const ET = ['sum', 'el', 'dev', 'water'], sec = (k, h) => this._sec('energy', k, ET, h);
    return `${this._tabs('energy', [['sum', 'Suvestinė'], ['el', 'Elektra'], ['dev', 'Prietaisai'], ['water', 'Vanduo', 'eWaterTab']])}
${this._periodBar()}
<section data-tab="sum" ${this._subTab('energy', ET) === 'sum' ? '' : 'hidden'}>
<div class="egrid">
 <article class="card eflow d1"><div class="heading"><h2>Energijos paskirstymas</h2><span class="unit" data-plabel="cur">${esc(this._pLabel())}</span></div>
  <svg viewBox="0 0 520 330" class="flowsvg">
   <path id="ef-sg" class="efl" d="M260 92 C 260 170, 120 170, 98 214"/><path id="ef-sh" class="efl" d="M260 92 C 260 170, 400 170, 422 214"/><path id="ef-gh" class="efl" d="M140 260 H380"/>
   <path id="ef-sg-a" class="efa sol" d="M260 92 C 260 170, 120 170, 98 214"/><path id="ef-sh-a" class="efa sol" d="M260 92 C 260 170, 400 170, 422 214"/><path id="ef-gh-a" class="efa grid" d="M140 260 H380"/>
   <g class="enode solar" transform="translate(260 52)"><circle r="44"/><text y="-6" class="en">Saulė</text><text y="16" class="ev" id="en-solar">—</text></g>
   <g class="enode gridn" transform="translate(92 260)"><circle r="48"/><text y="-14" class="en">Tinklas</text><text y="6" class="ev sm" id="en-gin">—</text><text y="26" class="ev sm out" id="en-gout">—</text></g>
   <g class="enode home" transform="translate(428 260)"><circle r="48" class="hbase"/><circle r="48" class="hring sol" id="hr-sol" pathLength="100" transform="rotate(-90)"/><circle r="48" class="hring grid" id="hr-grid" pathLength="100" transform="rotate(-90)"/><text y="-10" class="en">Namai</text><text y="12" class="ev" id="en-home">—</text><text y="30" class="en sm" id="en-avg"></text></g>
   <text x="180" y="196" class="efv" id="ev-sg" text-anchor="middle"></text><text x="340" y="196" class="efv" id="ev-sh" text-anchor="middle"></text><text x="260" y="250" class="efv" id="ev-gh" text-anchor="middle"></text>
  </svg>
  <p class="hint" id="eHint" hidden></p></article>
 <article class="card egauges d2"><h2>Rodikliai</h2>
  <div class="egs">${gauge('self', 'Saulės suvartota pačių', 'pagamintos energijos dalis, sunaudota namuose')}${gauge('suff', 'Savarankiškumas', 'namų poreikio dalis, padengta saule')}${gauge('neut', 'Tinklo balansas', 'atiduota į tinklą minus paimta')}</div></article>
</div>
<article class="card" style="margin-top:20px"><div class="heading"><h2>Šaltiniai</h2><span class="unit" data-plabel="prev"></span></div><div id="eSources"></div></article>
</section>
<section data-tab="el" ${this._subTab('energy', ET) === 'el' ? '' : 'hidden'}>
<article class="card chart-card"><div class="heading"><h2>Elektros suvartojimas</h2><span class="unit" data-bunit="euse"></span></div>
 <div class="legend"><span style="--c:var(--blue)">Iš tinklo</span><span style="--c:var(--gold)">Saulė namams</span><span style="--c:#c9a7ff">Į tinklą</span></div>
 <div class="chart tall" data-chart="euse"></div></article>
<article class="card chart-card"><div class="heading"><h2>Saulės gamyba</h2><span class="unit" data-bunit="esol"></span></div>
 <div class="legend"><span style="--c:var(--gold)">Pagaminta</span><span style="--c:var(--primary)">Prognozė</span></div>
 <div class="chart" data-chart="esol"></div></article>
</section>
${sec('dev', `<div class="lower-grid devgrid">
 <article class="card"><div class="heading"><h2>Prietaisai</h2><span class="unit" id="eDevSum"></span></div><div id="eDevs"></div></article>
 <article class="card chart-card"><div class="heading"><h2>Prietaisų suvartojimas</h2><span class="unit" data-bunit="edev"></span></div>
 <div class="legend" id="eDevLegend"></div><div class="chart" data-chart="edev"></div></article>
</div>`)}
${sec('water', '<div id="eWaterWrap"></div><div class="empty" id="eWaterEmpty" hidden>Šiuo laikotarpiu vandens duomenų nėra.</div>')}`;
  },

  async _fillEnergy(P, tok) {
    const root = this.shadowRoot;
    const pr = await this._energyPrefs();
    if (tok !== this._ptok) return;
    if (!pr) { root.getElementById('eSources').innerHTML = '<div class="empty">Nepavyko nuskaityti Energy nustatymų (energy/get_prefs).</div>'; return; }
    const E = this._energyIds(pr);
    const ids = [...E.solar, ...E.gin, ...E.gout, ...E.bin, ...E.bout, ...E.devs.map((d) => d.stat_consumption), ...E.water.map((d) => d.stat_consumption)];
    const { cur, prev } = await this._two(ids, P);
    if (tok !== this._ptok) return;
    const sum = (o, list) => { const v = list.map((id) => o[id]?.change).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) : NaN; };
    const calc = (o) => {
      const S = sum(o, E.solar), G = sum(o, E.gin), X = sum(o, E.gout);
      const s = Number.isFinite(S) ? S : 0, g = Number.isFinite(G) ? G : 0, x = Number.isFinite(X) ? X : 0;
      const sg = Math.min(x, s), sh = Math.max(0, s - sg), home = g + sh;
      return { S, G, X, sg, sh, home, self: s > 0.01 ? sh / s : NaN, suff: home > 0.01 ? sh / home : NaN, neut: x - g, has: Number.isFinite(S) || Number.isFinite(G) };
    };
    const a = calc(cur), b = calc(prev);
    const f = (v) => (Number.isFinite(v) ? fmtS(v, 'kWh') : '—');
    // compact for the diagram and gauges: 37 244 kWh → 37,2 MWh
    const fe = (v) => { if (!Number.isFinite(v)) return '—'; const a2 = Math.abs(v); return a2 >= 1000 ? nf(v / 1000, a2 >= 10000 ? 1 : 2) + ' MWh' : nf(v, a2 < 10 ? 1 : 0) + ' kWh'; };
    const set = (id, t) => { const el = root.getElementById(id); if (el) el.textContent = t; };
    set('en-solar', fe(a.S)); set('en-gin', '→ ' + fe(a.G)); set('en-gout', '← ' + fe(a.X)); set('en-home', fe(a.home));
    { const days = (Math.min(P.e, Date.now()) - P.s) / 864e5; set('en-avg', days > 1.5 && a.home > 0 ? nf(a.home / days, a.home / days < 10 ? 1 : 0) + ' kWh/d.' : ''); }
    set('ev-sg', a.sg > 0.005 ? fe(a.sg) : ''); set('ev-sh', a.sh > 0.005 ? fe(a.sh) : ''); set('ev-gh', a.G > 0.005 ? fe(a.G) : '');
    // shrink any label that is still wider than its circle
    root.querySelectorAll('.enode .ev').forEach((t) => { t.style.fontSize = ''; try { const max = t.classList.contains('sm') ? 78 : 76; let fsz = parseFloat(getComputedStyle(t).fontSize); while (t.getComputedTextLength() > max && fsz > 9) { fsz -= 1; t.style.fontSize = fsz + 'px'; } } catch { /* not rendered yet */ } });
    const flow = (k, v) => { const el = root.getElementById(`ef-${k}-a`); if (!el) return; el.classList.toggle('off', !(v > 0.005)); const r = a.home + a.S || 1; el.style.setProperty('--dur', (Math.max(0.7, 3 - (v / r) * 3)).toFixed(2) + 's'); el.style.strokeWidth = (2 + Math.min(1, v / r) * 6).toFixed(1); };
    flow('sg', a.sg); flow('sh', a.sh); flow('gh', a.G);
    const hs = root.getElementById('hr-sol'), hg = root.getElementById('hr-grid');
    if (hs && hg && a.home > 0) { const ps = (a.sh / a.home) * 100; hs.style.strokeDasharray = `${ps} ${100 - ps}`; hg.style.strokeDasharray = `${100 - ps} ${ps}`; hg.style.strokeDashoffset = String(-ps); }
    const gauge = (k, v, txt, col) => {
      const arc = root.getElementById('eg-' + k), t = root.getElementById('egv-' + k);
      if (!arc) return;
      arc.style.strokeDashoffset = String(100 - (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) * 100 : 0));
      arc.style.stroke = col; t.textContent = txt;
      t.style.fontSize = txt.length > 8 ? '20px' : txt.length > 6 ? '24px' : '';
    };
    gauge('self', a.self, Number.isFinite(a.self) ? nf(a.self * 100, 0) + ' %' : '—', 'var(--gold)');
    gauge('suff', a.suff, Number.isFinite(a.suff) ? nf(a.suff * 100, 0) + ' %' : '—', 'var(--primary)');
    const nt = a.neut;
    gauge('neut', 0.5 + 0.5 * Math.max(-1, Math.min(1, nt / Math.max(a.G + a.X, 0.01))), Number.isFinite(nt) && a.has ? (nt >= 0 ? '+' : '−') + fe(Math.abs(nt)) : '—', nt >= 0 ? '#9ee6b0' : 'var(--orange)');
    set('egs-neut', !a.has ? '' : nt >= 0 ? 'daugiau atiduota nei paimta' : 'daugiau paimta nei atiduota');
    // ESO data arrives with a delay – say until when the grid is known
    const hint = root.getElementById('eHint');
    if (hint) {
      const lastG = Math.max(0, ...E.gin.map((id) => cur[id]?.last || 0));
      const lag = E.gin.length && P.e > Date.now() - 3600e3 && (!lastG || lastG < Date.now() - 3 * 3600e3);
      const gl = Object.values(cur).reduce((x, o) => x + (o.glitch || 0), 0);
      hint.hidden = !lag && !gl;
      if (!lag && gl) hint.textContent = `Praleista ${gl} ${pl(gl, 'klaidingas statistikos įrašas', 'klaidingi statistikos įrašai', 'klaidingų statistikos įrašų')} (skaitiklio nusinulinimas ar šuolis) – HA Energy juos įskaičiuoja.`;
      if (lag) hint.textContent = lastG ? `Tinklo (ESO) duomenys pasiekiami tik iki ${ltD(lastG, 'dt')} – jie importuojami su vėlavimu, todėl namų suvartojimas kol kas neišsamus.` : 'Tinklo (ESO) duomenų šiam laikotarpiui dar nėra – jie importuojami su vėlavimu.';
    }
    // sources table
    const rows = [
      ['Saulė pagamino', a.S, b.S, 'var(--gold)'], ['Paimta iš tinklo', a.G, b.G, 'var(--blue)'], ['Atiduota į tinklą', a.X, b.X, '#c9a7ff'],
      ['Saulės energija namams', a.sh, b.sh, 'var(--gold)'], ['Namų suvartojimas', a.home, b.home, 'var(--orange)'],
    ];
    const chip = (v, p) => { if (!Number.isFinite(v) || !Number.isFinite(p) || Math.abs(p) < 1e-6) return ''; const pct = ((v - p) / Math.abs(p)) * 100; const dir = Math.abs(pct) < 2 ? 0 : pct > 0 ? 1 : -1; return `<span class="dchip" title="${esc(PREV[this._period] + ': ' + f(p))}">${dir > 0 ? '▲' : dir < 0 ? '▼' : '▶'} ${nf(Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)} %</span>`; };
    const es = root.getElementById('eSources');
    if (es) es.innerHTML = rows.map(([l, v, p, c]) => `<div class="row sumrow" style="--c:${c}"><span>${esc(l)}</span><span class="rv">${chip(v, p)}<b class="val" style="color:var(--text)">${esc(f(v))}</b></span></div>`).join('');
    // devices
    const PAL = ['#f5c56b', '#ffb38a', '#5dd5fb', '#b5c4ff', '#ffb1c8', '#9ee6b0', '#c9a7ff', '#7fd1c7', '#e6c3a1'];
    const devs = E.devs.map((d, i) => ({ id: d.stat_consumption, name: d.name || this._name(d.stat_consumption), color: PAL[i % PAL.length], v: cur[d.stat_consumption]?.change, p: prev[d.stat_consumption]?.change }));
    const tracked = devs.reduce((s2, d) => s2 + (Number.isFinite(d.v) ? d.v : 0), 0);
    const untracked = a.home - tracked;
    const list = [...devs].sort((x, y) => (y.v || 0) - (x.v || 0));
    if (a.home > 0.05 && untracked > 0.05) list.push({ name: 'Nesekama', color: '#5b6480', v: untracked, untracked: true });
    const mxd = Math.max(0.001, ...list.map((d) => d.v || 0));
    const ed = root.getElementById('eDevs');
    if (ed) ed.innerHTML = list.length ? list.map((d) => `<div class="edev ${d.untracked ? 'un' : ''}" ${d.id ? `data-more="${esc(d.id)}"` : ''}><div class="edh"><span><i style="background:${d.color}"></i>${esc(d.name)}</span><span>${chip(d.v, d.p)}<b>${esc(f(d.v))}</b>${a.home > 0 && Number.isFinite(d.v) ? `<small>${nf((d.v / a.home) * 100, 0)} %</small>` : ''}</span></div><div class="bar" style="--c:${d.color}"><i style="width:${Number.isFinite(d.v) ? Math.max(1, (d.v / mxd) * 100) : 0}%"></i></div></div>`).join('') : '<div class="empty">Energy nustatymuose prietaisų nėra.</div>';
    ed?.querySelectorAll('[data-more]').forEach((el) => el.onclick = () => this._more(el.dataset.more));
    set('eDevSum', a.home > 0 ? `sekama ${nf(Math.min(100, (tracked / a.home) * 100), 0)} % suvartojimo` : '');
    const lg = root.getElementById('eDevLegend');
    if (lg) lg.innerHTML = devs.map((d) => `<span style="--c:${d.color}">${esc(d.name)}</span>`).join('');
    // charts
    const ts = bucketList(P.s, P.e, P.bucket);
    const bget = (id) => ts.map((t) => cur[id]?.b.get(t)?.change ?? NaN);
    const bsum = (list2) => ts.map((_, i) => { const v = list2.map((id) => bget(id)[i]).filter(Number.isFinite); return v.length ? v.reduce((x, y) => x + y, 0) : NaN; });
    const S = bsum(E.solar), G = bsum(E.gin), X = bsum(E.gout);
    const SH = ts.map((_, i) => (Number.isFinite(S[i]) ? Math.max(0, S[i] - Math.min(S[i], X[i] || 0)) : NaN));
    this._bunit('euse', P); this._bunit('esol', P); this._bunit('edev', P);
    const cu = root.querySelector('[data-chart="euse"]');
    if (cu) this._bars(cu, P, ts, [{ label: 'Iš tinklo', color: '#b5c4ff', vals: G }, { label: 'Saulė namams', color: '#f5c56b', vals: SH }, { label: 'Į tinklą', color: '#c9a7ff', vals: X }], { groups: [[0, 1]], neg: [2], unit: 'kWh', empty: 'Energy nustatymuose nėra tinklo ar saulės šaltinių.' });
    let fc = null;
    try { fc = P.e > Date.now() - 864e5 ? await this._forecast() : null; } catch { fc = null; }
    if (tok !== this._ptok) return;
    const FC = fc ? ts.map((t) => { let v = 0, any = false; for (const [k, wh] of fc) { if (bucketStart(k, P.bucket) === t) { v += wh / 1000; any = true; } } return any ? v : NaN; }) : null;
    const cs = root.querySelector('[data-chart="esol"]');
    if (cs) this._bars(cs, P, ts, [{ label: 'Pagaminta', color: '#f5c56b', vals: S }], { unit: 'kWh', line: FC && FC.some(Number.isFinite) ? { label: 'Prognozė', color: '#5dd5fb', vals: FC } : null, empty: 'Saulės šaltinio Energy nustatymuose nėra.' });
    const cd = root.querySelector('[data-chart="edev"]');
    if (cd) this._bars(cd, P, ts, devs.map((d) => ({ label: d.name, color: d.color, vals: bget(d.id) })), { groups: [devs.map((_, i) => i)], unit: 'kWh', empty: 'Energy nustatymuose prietaisų nėra.' });
    // water
    const ww = root.getElementById('eWaterWrap');
    const wHas = E.water.some((d) => cur[d.stat_consumption]?.change > 0);
    const wt = root.getElementById('eWaterTab'); if (wt) wt.hidden = !E.water.length;
    const we = root.getElementById('eWaterEmpty'); if (we) we.hidden = wHas || !E.water.length;
    if (ww && !wHas) ww.innerHTML = '';
    if (ww && E.water.length && wHas) {
      if (!ww.firstChild) ww.innerHTML = `<div class="sumhead"><h2>Vanduo</h2><span id="eWaterSum"></span></div><div class="lower-grid"><article class="card chart-card"><div class="heading"><h2>Vandens suvartojimas</h2><span class="unit" data-bunit="ewat"></span></div><div class="chart" data-chart="ewat"></div></article><article class="card" id="eWaterList"></article></div>`;
      const wv = E.water.map((d, i) => ({ id: d.stat_consumption, name: d.name || this._name(d.stat_consumption), color: ['#5dd5fb', '#7fd1c7', '#b5c4ff'][i % 3], v: cur[d.stat_consumption]?.change, p: prev[d.stat_consumption]?.change, unit: this._unit(d.stat_consumption) || 'L' }));
      const wl = root.getElementById('eWaterList');
      if (wl) wl.innerHTML = `<h2>Iš viso</h2>` + wv.map((d) => `<div class="row sumrow" style="--c:${d.color}"><span>${esc(d.name)}</span><span class="rv">${chip(d.v, d.p)}<b class="val" style="color:var(--text)">${Number.isFinite(d.v) ? esc(fmtS(d.v, d.unit)) : '—'}</b></span></div>`).join('');
      const el = root.querySelector('[data-chart="ewat"]');
      const bu = root.querySelector('[data-bunit="ewat"]'); if (bu) bu.textContent = `${this._pLabel()} · ${wv[0].unit} per ${{ hour: 'valandą', day: 'dieną', month: 'mėnesį' }[P.bucket]}`;
      if (el) this._bars(el, P, ts, wv.map((d) => ({ label: d.name, color: d.color, vals: bget(d.id) })), { unit: wv[0].unit });
    }
  },

  async _forecast() {
    if (this._fc && Date.now() - this._fc.t < 900e3) return this._fc.d;
    const r = await this._hass.callWS({ type: 'energy/solar_forecast' });
    const m = new Map();
    for (const v of Object.values(r || {})) for (const [k, wh] of Object.entries(v.wh_hours || {})) { const t = Date.parse(k); m.set(t, (m.get(t) || 0) + wh); }
    this._fc = { t: Date.now(), d: m };
    return m;
  },
};

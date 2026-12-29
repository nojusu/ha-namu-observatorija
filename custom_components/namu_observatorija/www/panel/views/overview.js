/* Namų observatorija – Overview (Apžvalga): layout, live values, period summary.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { isoScene, isoUpdate } = await import(`../../floorplan.js${Q}`);
const { WEATHER_LT, PREV } = await import(`../const.js${Q}`);
const { SCENE } = await import(`../scene.js${Q}`);
const { esc, nf, pl, hhmm } = await import(`../util.js${Q}`);

export default {
  /* --------------------------------------------------------------- views */
  _v_overview() {
    const s = (k) => this._slot(k);
    const pvRows = (this.config.pv || []).map((p, i) => `<div class="row" style="display:block"><div style="display:flex;justify-content:space-between"><span>${esc(p.label)}</span><b data-ent="${esc(p.entity)}" class="val"><b>—</b><small></small></b></div><div class="bar" style="--c:var(--gold)"><i data-pv="${i}"></i></div></div>`).join('');
    const tiles = (this.config.tiles || []).map((t, i) => `<article class="card tile c-${esc(t.color || 'sage')} d${(i % 6) + 1}" data-more="${esc(t.entity)}">${this._edit('tiles')}<div class="label">${esc(t.label || this._name(t.entity))}</div>${this._bind(t.entity)}</article>`).join('');
    return `${this._setupHint(/./, 'Skydelis dar tuščias. Nustatymuose pasirink saulės, tinklo, šildymo ir kitus sensorius.')}${this._periodBar()}
<div class="overview-grid">
 <article class="card scene ${this.config.floorplan ? 'isoscene' : ''}" id="scene">${this._edit('slots.solar_power')}${this.config.floorplan ? isoScene(this.config.floorplan, this.config.iso || {}) : SCENE}
  <div class="scene-caption"><span id="capSmall"></span><h2 id="capBig">Kas vyksta namuose?</h2></div></article>
 <div class="energy-cards">
  <article class="card energy-card c-gold d1" data-more="${esc(s('solar_power'))}">${this._edit('slots.solar_power')}<div class="label">Saulės gamyba</div><div class="reading" data-calc="solar"><b>—</b><small></small></div><p id="solarNote">Tik elektrinės gamyba.</p><div class="spark" data-spark="solar_power" data-color="#f5c56b"></div></article>
  <article class="card energy-card c-orange d2" ${s('home_power') ? `data-more="${esc(s('home_power'))}"` : ''}>${this._edit('slots.home_power')}<div class="label">Namų suvartojimas</div><div class="reading" data-calc="home"><b>—</b><small></small></div><p id="homeNote">${s('home_power') ? 'Viso namo poreikis.' : s('grid_power') ? 'Skaičiuojama: saulė + tinklas.' : ''}</p><div class="spark" data-spark="home_power" data-color="#ffb38a"></div></article>
  <article class="card energy-card c-sage d3" ${s('grid_power') ? `data-more="${esc(s('grid_power'))}"` : ''}>${this._edit('slots.grid_power')}<div class="label" id="gridLabel">Tinklas / importas</div><div class="reading" data-calc="gridAbs"><b>—</b><small></small></div><p id="gridNote">${s('grid_power') ? 'Teigiama – perkama, neigiama – atiduodama.' : ''}</p><div class="spark" data-spark="grid_power" data-color="#5dd5fb"></div></article>
  <article class="card energy-card c-blue d4" data-more="${esc(s('hp_today'))}">${this._edit('slots.hp_today')}<div class="label">Šilumos siurblys šiandien</div>${this._bind(s('hp_today'))}<p id="hpNote">—</p><div class="spark" data-spark="hp_supply" data-color="#b5c4ff"></div></article>
 </div>
</div>
<div class="lower-grid">
 <article class="card chart-card d2">${this._edit('slots.solar_energy')}<div class="heading"><h2>Energija</h2><span class="unit" data-bunit="energy"></span></div>
  <div class="legend"><span style="--c:var(--gold)">Saulė pagamino</span><span style="--c:var(--blue)">Šilumos siurblys suvartojo</span></div>
  <div class="chart" data-chart="energy"></div></article>
 <article class="card d3 sumcard"><div class="heading"><h2 data-plabel="cur">${esc(this._pLabel())}</h2><span class="unit" data-plabel="prev"></span></div>
  ${this._sumRow('o_solar', 'Saulė pagamino', 'gold')}
  <div class="row" style="display:block" data-pshow="today" ${this._period === 'today' ? '' : 'hidden'}><div style="display:flex;justify-content:space-between"><span>Pagaminta / prognozė</span><b id="todayVsFc">—</b></div><div class="bar"><i id="fcBar"></i></div></div>
  ${this._sumRow('o_hp', 'Šilumos siurblys suvartojo', 'blue')}
  ${this._sumRow('o_heat', 'Pagaminta šilumos', 'orange')}
  ${this._sumRow('o_cop', 'Efektyvumas (COP)', 'sage')}
  ${this._sumRow('o_out', 'Vidutinė lauko temperatūra', 'blue')}
  <div data-pshow="today" ${this._period === 'today' ? '' : 'hidden'}>
  ${pvRows}
  <div class="row"><span>Dega šviesų</span><b id="lightsOn">—</b></div>
  <div class="row"><span>Apšvietimo galia</span><b data-calc="lightW" class="val"><b>—</b><small></small></b></div>
  </div>
  ${s('battery') ? `<div class="row" data-more="${esc(s('battery'))}" style="cursor:pointer"><span>${esc(this._name(s('battery')))}</span><b data-ent="${esc(s('battery'))}" class="val"><b>—</b><small></small></b></div>` : ''}
</article>
</div>
${(this.config.actions || []).length ? `<div class="sumhead"><h2>Greiti veiksmai</h2></div><div class="qacts">${this.config.actions.map((a, i) => `<button class="qa d${(i % 6) + 1}" data-qa="${i}" ${this._st(a.entity) ? '' : 'disabled'}><span class="qi">${this._ic(a.icon || 'mdi:gesture-tap', '●')}</span><span class="ql"><b>${esc(a.label || this._name(a.entity))}</b><small data-qas="${i}"></small></span></button>`).join('')}</div>` : ''}
${tiles ? `<div class="tiles">${tiles}</div>` : ''}`;
  },

  _refreshOverview(c, set, fv) {
    const root = this.shadowRoot;
    const scene = root.getElementById('scene');
    if (!scene) return;
    const sun = this._st('sun.sun');
    const night = sun ? sun.state === 'below_horizon' : (new Date().getHours() < 7 || new Date().getHours() > 17);
    root.getElementById('skyNight').setAttribute('opacity', night ? 1 : 0);
    root.getElementById('stars').setAttribute('opacity', night ? 0.9 : 0);
    const orb = root.getElementById('orb');
    const iso = !!root.querySelector('svg.iso');
    if (iso) isoUpdate(root, this.config.floorplan, this._hass);
    orb.setAttribute('fill', night ? '#e1e1ef' : '#f5c56b');
    orb.setAttribute('r', (iso ? 2.2 : 1) * (night ? 26 : 44));
    orb.setAttribute('opacity', night ? 0.35 : 0.18);
    const solar = Number.isFinite(c.solar) ? c.solar : 0;
    const ratio = Math.max(0, Math.min(1, solar / 5000));
    root.getElementById('pvGlow').setAttribute('opacity', solar > 20 ? (iso ? 1 : (0.18 + 0.6 * ratio).toFixed(2)) : 0);
    if (iso) root.querySelectorAll('[data-pvs]').forEach((pg) => { const st = (this.config.pv || [])[+pg.dataset.pvs]; const w = st ? this._watts(st.entity) : solar / 2; pg.setAttribute('opacity', Number.isFinite(w) && w > 10 ? (0.12 + 0.7 * Math.min(1, w / 2500)).toFixed(2) : 0); });
    root.getElementById('rays').setAttribute('opacity', solar > 20 && !night ? 0.6 : 0);
    const flow = (id, on, watts, rev = false) => {
      const el = root.getElementById(id);
      el.classList.toggle('off', !on);
      el.classList.toggle('rev', rev);
      const w = Math.abs(watts || 0);
      el.style.setProperty('--dur', (on ? Math.max(0.35, 2.6 - Math.log10(Math.max(w, 10)) * 0.6) : 2) + 's');
    };
    flow('fSolar', solar > 20, solar);
    flow('fGrid', Number.isFinite(c.grid) && Math.abs(c.grid) > 30, c.grid, c.grid < 0);
    const comp = this._on(this._slot('hp_compressor'));
    flow('fHp', comp, 1500);
    root.getElementById('hpFan').classList.toggle('on', comp);
    // windows: room index mod 4 → window
    const lit = [false, false, false, false];
    c.roomOn.forEach((n, i) => { if (n > 0) lit[i % 4] = true; });
    root.querySelectorAll('.win').forEach((w) => w.classList.toggle('on', lit[+w.dataset.w]));
    // labels
    set('tSolar', Number.isFinite(c.solar) ? fv(c.solar, 'W') : '—');
    set('tGrid', Number.isFinite(c.grid) ? (c.grid < 0 ? '↑ ' : '↓ ') + fv(Math.abs(c.grid), 'W') : 'nepasirinkta');
    set('tHome', Number.isFinite(c.home) ? fv(c.home, 'W') : '—');
    // no meter picked: no label either, instead of a dash in the middle of the drawing
    for (const [id, v] of [['tSolar', c.solar], ['tGrid', c.grid], ['tHome', c.home]]) { const t = root.getElementById(id), k = t?.previousElementSibling; if (k?.tagName === 'text') t.style.display = k.style.display = Number.isFinite(v) ? '' : 'none'; }
    { const th2 = this._watts(this._slot('hp_thermal')); set('tHp', comp ? (Number.isFinite(th2) && th2 > 0 ? `${fv(th2, 'W')} šilumos` : 'veikia') : 'stovi'); }
    const ot = this._num(this._slot('outdoor_temp'));
    const wx = this._st(this._slot('weather'))?.state;
    const wxt = wx ? (WEATHER_LT[wx] || wx) : '';
    set('tLine', [Number.isFinite(ot) ? `Lauke ${nf(ot, 1)} °C${wxt ? ', ' + wxt : ''}` : wxt ? wxt.charAt(0).toUpperCase() + wxt.slice(1) : null, c.lightsOn ? `dega ${c.lightsOn} ${pl(c.lightsOn, 'šviesa', 'šviesos', 'šviesų')}` : 'šviesos išjungtos'].filter(Boolean).join(', '));
    // caption
    let big = 'Kas vyksta namuose?';
    if (Number.isFinite(c.home) && c.home > 0 && solar > 20) { const pct = Math.min(100, Math.round(solar / c.home * 100)); big = pct >= 100 ? 'Namai veikia saulės energija.' : `Saulė padengia ${pct} % namų poreikio.`; }
    else if (solar > 20) big = `Elektrinė gamina ${fv(solar, 'W')}.`;
    else if (c.lightsOn) big = `Dega ${c.lightsOn} ${pl(c.lightsOn, 'šviesa', 'šviesos', 'šviesų')}, ${fv(c.lightW, 'W')}.`;
    else if (night) big = 'Namuose ramu, visos šviesos išjungtos.';
    else if (this._on(this._slot('hp_compressor'))) big = 'Šilumos siurblys šildo namus.';
    set('capBig', big);
    // notes
    const th = this._watts(this._slot('hp_thermal')), copm = Number.isFinite(this._cop('hp_cop_system_today')) ? this._cop('hp_cop_system_today') : this._cop('hp_cop_system_month');
    set('hpNote', [comp ? 'Veikia ●' : 'Stovi ○', Number.isFinite(th) && th > 0 ? `${fv(th, 'W')} šilumos` : null, Number.isFinite(copm) ? `COP ${nf(copm, 1)}` : null].filter(Boolean).join(' · '));
    const gl = root.getElementById('gridLabel');
    if (gl && !gl.dataset.fb) gl.textContent = Number.isFinite(c.grid) && c.grid < 0 ? 'Tinklas / eksportas' : 'Tinklas / importas';
    set('lightsOn', `${c.lightsOn} iš ${c.lightsTotal}`);
    root.querySelectorAll('[data-plabel=prev]').forEach((el) => { el.textContent = 'lyginant su: ' + PREV[this._period]; });
    const today = this._num(this._slot('solar_today')), fc = this._num(this._slot('solar_forecast'));
    set('todayVsFc', `${Number.isFinite(today) ? nf(today, 1) : '—'} / ${Number.isFinite(fc) ? nf(fc, 1) : '—'} kWh`);
    const bar = root.getElementById('fcBar');
    if (bar) bar.style.setProperty('--v', (Number.isFinite(today) && fc > 0 ? Math.min(100, today / fc * 100) : 0) + '%');
    const pvs = (this.config.pv || []).map((p) => this._watts(p.entity));
    const pvMax = Math.max(1, ...pvs.filter(Number.isFinite));
    root.querySelectorAll('[data-pv]').forEach((el) => { const w = pvs[+el.dataset.pv]; el.style.setProperty('--v', (Number.isFinite(w) ? Math.max(0, w) / Math.max(pvMax, 2500) * 100 : 0) + '%'); });
  },

  async _fillOverview(P, tok) {
    const s = (k) => this._slot(k);
    const solarId = s('solar_energy') || s('solar_today');
    const pr = await this._energyPrefs().catch(() => null), E = pr ? this._energyIds(pr) : null;
    const ids = [solarId, s('hp_today'), s('hp_heat_heating'), s('hp_heat_dhw'), s('outdoor_temp'), ...(E ? [...E.gin, ...E.gout, ...E.solar] : [])];
    const { cur, prev } = await this._two(ids, P);
    if (tok !== this._ptok) return;
    // no live grid meter: the two power tiles show the period's energy from the Energy dashboard (ESO) instead of “—”
    if (E && E.gin.length && !Number.isFinite(this._num(s('grid_power'))) && !Number.isFinite(this._num(s('home_power')))) {
      const root = this.shadowRoot, sum = (o, l) => { const v = l.map((id) => o[id]?.change).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) : NaN; };
      const G = sum(cur, E.gin), X = sum(cur, E.gout), S = sum(cur, E.solar), Gp = sum(prev, E.gin);
      const home = Number.isFinite(G) ? G + Math.max(0, (Number.isFinite(S) ? S : 0) - (Number.isFinite(X) ? X : 0)) : NaN;
      const lastG = Math.max(0, ...E.gin.map((id) => cur[id]?.last || 0));
      const lag = P.e > Date.now() - 3600e3 && lastG && lastG < Date.now() - 3 * 3600e3 ? ` · ESO iki ${hhmm(new Date(lastG))}` : '';
      const put = (calc, v, note, noteId) => {
        const el = root.querySelector(`[data-calc="${calc}"]`); if (!el) return;
        el.dataset.fb = '1';
        if (Number.isFinite(v)) this._tween(el, v, 'kWh', false); else this._setText(el, '—', false);
        const n = root.getElementById(noteId); if (n) n.textContent = note;
        const sp = el.closest('.card')?.querySelector('.spark'); if (sp) sp.hidden = true;
      };
      put('home', home, this._pLabel() + lag, 'homeNote');
      put('gridAbs', G, (Number.isFinite(X) ? `atiduota ${nf(X, 1)} kWh` : this._pLabel()) + lag, 'gridNote');
      // a split bar where the spark would be: where the energy came from / went
      const mix = (calc, parts) => {
        const card = root.querySelector(`[data-calc="${calc}"]`)?.closest('.card'); if (!card) return;
        let m = card.querySelector('.mix'); if (!m) { m = document.createElement('div'); m.className = 'mix'; card.append(m); }
        const tot = parts.reduce((x, [, v]) => x + (v > 0 ? v : 0), 0);
        m.innerHTML = tot > 0 ? `<div class="mixbar">${parts.map(([, v, c]) => (v > 0 ? `<i style="flex:${v};background:${c}"></i>` : '')).join('')}</div><div class="mixl">${parts.map(([l, v, c]) => `<span style="--c:${c}">${l} ${nf((Math.max(0, v || 0) / tot) * 100, 0)} %</span>`).join('')}</div>` : '';
      };
      const sh = Math.max(0, (Number.isFinite(S) ? S : 0) - (Number.isFinite(X) ? X : 0));
      mix('home', [['saulė', sh, 'var(--gold)'], ['tinklas', G, 'var(--blue)']]);
      mix('gridAbs', [['paimta', G, 'var(--blue)'], ['atiduota', X, '#c9a7ff']]);
      const gl = root.getElementById('gridLabel'); if (gl) { gl.dataset.fb = '1'; gl.textContent = 'Iš tinklo'; }
      const ge = root.querySelector('[data-calc="gridAbs"]')?.closest('.card'); if (ge && Number.isFinite(G) && Number.isFinite(Gp) && Gp > 0) ge.querySelector('.reading')?.setAttribute('title', `${PREV[this._period]}: ${nf(Gp, 1)} kWh`);
    }
    const add = (a, b) => (Number.isFinite(a) || Number.isFinite(b) ? (Number.isFinite(a) ? a : 0) + (Number.isFinite(b) ? b : 0) : NaN);
    let solar = this._chg(cur, solarId, P);
    if (P.k === 'today') { const l = this._num(s('solar_today')); if (Number.isFinite(l)) solar = l; }
    const hp = this._chg(cur, s('hp_today'), P, 'hp_today'), hpP = prev[s('hp_today')]?.change;
    const heat = add(cur[s('hp_heat_heating')]?.change, cur[s('hp_heat_dhw')]?.change);
    const heatP = add(prev[s('hp_heat_heating')]?.change, prev[s('hp_heat_dhw')]?.change);
    this._setKpi('o_solar', solar, 'kWh', prev[solarId]?.change);
    this._setKpi('o_hp', hp, 'kWh', hpP);
    this._setKpi('o_heat', heat, 'kWh', heatP, { sub: this._covNote(cur[s('hp_heat_heating')], P) });
    const c = this._copShown(P, 'system', heat, hp);
    this._setKpi('o_cop', c.v, '', c.fb ? NaN : heatP > 0 && hpP > 0.3 ? heatP / hpP : NaN, { better: 'up', sub: c.fb ? 'šio mėnesio' : '' });
    const out = cur[s('outdoor_temp')];
    this._setKpi('o_out', out?.mean, '°C', prev[s('outdoor_temp')]?.mean, { diff: true, sub: out && Number.isFinite(out.min) ? `${nf(out.min, 1)}…${nf(out.max, 1)}` : '' });
  },

  /* ---------------------------------------------------------------- sky */
  /** The panel background follows the real sky: night with stars, blue hour, daylight, warm low sun. */
  _sky() {
    const el = this.shadowRoot?.getElementById('sky');
    if (!el) return;
    const sun = this._hass?.states['sun.sun'];
    let elev = parseFloat(sun?.attributes?.elevation), az = parseFloat(sun?.attributes?.azimuth);
    if (!Number.isFinite(elev)) { const h = new Date().getHours() + new Date().getMinutes() / 60; elev = 40 * Math.sin(((h - 6) / 12) * Math.PI) - 8; az = (h / 24) * 360; }
    const key = Math.round(elev * 2) + '|' + Math.round(az / 3);
    if (el._k === key) return;
    el._k = key;
    const night = Math.max(0, Math.min(1, (-elev - 2) / 10));        // 0 above −2°, 1 below −12°
    const day = Math.max(0, Math.min(1, (elev + 2) / 22));           // 0 at −2°, 1 above 20°
    const golden = Math.max(0, 1 - Math.abs(elev - 2) / 9);          // peaks around sunrise/sunset
    el.style.setProperty('--night', night.toFixed(2));
    el.style.setProperty('--day', day.toFixed(2));
    el.style.setProperty('--golden', golden.toFixed(2));
    // the glow sits where the sun is: east on the left, west on the right
    const x = Number.isFinite(az) ? Math.max(-10, Math.min(110, ((az - 90) / 180) * 100)) : 50;
    el.style.setProperty('--sx', x.toFixed(1) + '%');
    el.style.setProperty('--sy', (Math.max(-20, 30 - elev * 1.2)).toFixed(1) + '%');
  },
};

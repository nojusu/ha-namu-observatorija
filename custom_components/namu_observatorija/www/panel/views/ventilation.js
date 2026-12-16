/* Namų observatorija – Ventilation (Vėdinimas): heat recovery unit diagram, controls and statistics.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { esc, nf, ltD, fmtS } = await import(`../util.js${Q}`);

export default {
  _v_ventilation() {
    const s = (k) => this._slot(k);
    return `${this._setupHint(/^hrv_/, 'Rekuperatoriaus sensoriai nepasirinkti. Nustatymai → Vėdinimas.')}${this._periodBar()}
<article class="card diagram">${this._edit('slots.hrv_supply_temp')}
<svg viewBox="0 0 800 300">
 <path d="M60 60 L400 150 L740 240" stroke="#232a40" stroke-width="18" fill="none" stroke-linecap="round"/>
 <path d="M740 60 L400 150 L60 240" stroke="#2a2a3a" stroke-width="18" fill="none" stroke-linecap="round"/>
 <path id="vIn" class="flow" d="M60 60 L400 150" stroke="#b5c4ff" stroke-width="4"/>
 <path id="vSup" class="flow" d="M400 150 L740 240" stroke="#f5c56b" stroke-width="4"/>
 <path id="vExt" class="flow" d="M740 60 L400 150" stroke="#ffb38a" stroke-width="4"/>
 <path id="vExh" class="flow" d="M400 150 L60 240" stroke="#88d1ec" stroke-width="4"/>
 <rect x="355" y="105" width="90" height="90" rx="6" transform="rotate(45 400 150)" fill="#272a34" stroke="#8b90a5"/>
 <path d="M372 150 H428 M400 122 V178" stroke="#414659"/>
 <g transform="translate(600 203)"><circle r="17" fill="#191b25" stroke="#8b90a5"/><g id="fanS" class="spin on" style="transform-origin:0 0"><path d="M0 0 L0 -12 M0 0 L10 6 M0 0 L-10 6" stroke="#f5c56b" stroke-width="3" stroke-linecap="round"/></g></g>
 <g transform="translate(200 203)"><circle r="17" fill="#191b25" stroke="#8b90a5"/><g id="fanE" class="spin on" style="transform-origin:0 0"><path d="M0 0 L0 -12 M0 0 L10 6 M0 0 L-10 6" stroke="#ffb38a" stroke-width="3" stroke-linecap="round"/></g></g>
 <text x="40" y="22" class="lbl">Lauko oras</text><text x="40" y="56" class="big" data-ent="${esc(s('hrv_outdoor'))}" data-plain="1">—</text>
 <text x="760" y="22" class="lbl" text-anchor="end">Iš kambarių</text><text x="760" y="56" class="big" text-anchor="end" data-ent="${esc(s('hrv_exhaust_flow'))}" data-plain="1">—</text>
 <text x="760" y="256" class="lbl" text-anchor="end">Į kambarius</text><text x="760" y="292" class="big" text-anchor="end" id="vSupTxt">—</text>
 <text x="40" y="256" class="lbl">Laukan</text><text x="40" y="292" class="big" id="vExhTxt">—</text>
 <text x="400" y="232" class="lbl" text-anchor="middle" id="vBypass">APĖJIMAS —</text>
 <text x="400" y="22" class="lbl" text-anchor="middle">Atgaunama šilumos</text><text x="400" y="56" class="big" text-anchor="middle" id="vRec">—</text>
</svg></article>
<div class="four" style="margin-top:20px">
 ${this._stat('Tiekiamas srautas', 'hrv_supply_flow', 'gold', '', 'd1')}
 ${this._stat('Šalinamas srautas', 'hrv_exhaust_flow', 'orange', '', 'd2')}
 ${this._stat('Tiekiamo oro drėgmė', 'hrv_supply_hum', 'blue', '', 'd3')}
 ${this._stat('Filtras', 'hrv_filter_days', 'rose', '<span id="filterTxt"></span>', 'd4')}
</div>
${this._ventCtl()}
${this._sumHead()}
<div class="kpis">
 ${this._kpiCard('v_out', 'Lauke vidutiniškai', 'blue', 'd1', 'hrv_outdoor')}
 ${this._kpiCard('v_sup', 'Į kambarius', 'gold', 'd2', 'hrv_supply_temp')}
 ${this._kpiCard('v_exh', 'Laukan išmetama', 'sage', 'd3', 'hrv_exhaust_temp')}
 ${this._kpiCard('v_eff', 'Šilumos atgavimas', 'orange', 'd4', 'hrv_supply_temp')}
 ${this._kpiCard('v_rec', 'Atgauta šilumos', 'orange', 'd5', 'hrv_supply_flow')}
 ${this._kpiCard('v_flow', 'Vidutinis srautas', 'gold', 'd6', 'hrv_supply_flow')}
 ${this._kpiCard('v_hum', 'Tiekiamo oro drėgmė', 'blue', 'd1', 'hrv_supply_hum')}
</div>
<p class="hint" id="vHint" hidden></p>
<div class="lower-grid">
 <article class="card chart-card">${this._edit('slots.hrv_supply_temp')}<div class="heading"><h2>Temperatūros</h2><span class="unit" data-plabel="cur">${esc(this._pLabel())}</span></div>
  <div class="legend"><span style="--c:var(--gold)">Į kambarius</span><span style="--c:var(--blue)">Lauko oras</span><span style="--c:#88d1ec">Laukan</span></div>
  <div class="chart" data-chart="vent"></div></article>
 <article class="card"><h2>Ventiliatoriai</h2>
  <div class="row"><span>Tiekimo ventiliatorius</span><b data-ent="${esc(s('hrv_supply_rpm'))}" class="val"><b>—</b><small></small></b></div>
  <div class="row"><span>Šalinimo ventiliatorius</span><b data-ent="${esc(s('hrv_exhaust_rpm'))}" class="val"><b>—</b><small></small></b></div>
  <div class="row"><span>Išmetamo oro drėgmė</span><b data-ent="${esc(s('hrv_exhaust_hum'))}" class="val"><b>—</b><small></small></b></div>
  ${s('hrv_boost') ? `<div class="row"><span>Intensyvus vėdinimas</span><button class="chip" data-toggle="${esc(s('hrv_boost'))}" id="boostChip"><i></i><span>—</span></button></div>` : ''}
 </article>
</div>`;
  },

  _refreshVent(set) {
    const root = this.shadowRoot;
    const sf = this._num(this._slot('hrv_supply_flow')), ef = this._num(this._slot('hrv_exhaust_flow'));
    const dur = (f) => (Number.isFinite(f) && f > 0 ? Math.max(0.4, 120 / f) : 0) + 's';
    for (const [id, f] of [['vIn', sf], ['vSup', sf], ['vExt', ef], ['vExh', ef]]) {
      const el = root.getElementById(id);
      if (!el) continue;
      el.classList.toggle('off', !(f > 0));
      el.style.setProperty('--dur', dur(f));
    }
    const rpm = (k) => this._num(this._slot(k));
    const fs = root.getElementById('fanS'), fe = root.getElementById('fanE');
    if (fs) { const r = rpm('hrv_supply_rpm'); fs.classList.toggle('on', r > 0); fs.style.setProperty('--dur', (r > 0 ? 600 / r : 1) + 's'); }
    if (fe) { const r = rpm('hrv_exhaust_rpm'); fe.classList.toggle('on', r > 0); fe.style.setProperty('--dur', (r > 0 ? 600 / r : 1) + 's'); }
    const tf = (k) => { const v = this._num(this._slot(k)); return Number.isFinite(v) ? nf(v, 1) + ' °C' : '—'; };
    const hf = (k) => { const v = this._num(this._slot(k)); return Number.isFinite(v) ? ' · ' + nf(v, 0) + ' %' : ''; };
    set('vSupTxt', tf('hrv_supply_temp') + hf('hrv_supply_hum'));
    set('vExhTxt', tf('hrv_exhaust_temp') + hf('hrv_exhaust_hum'));
    set('vBypass', 'Apėjimas ' + String(this._text(this._slot('hrv_bypass'))).toLowerCase());
    const to = this._num(this._slot('hrv_outdoor')), ts = this._num(this._slot('hrv_supply_temp')), te = this._num(this._slot('hrv_exhaust_temp'));
    const rec = 0.335 * sf * (ts - to), den = ts + te - 2 * to;
    set('vRec', Number.isFinite(rec) && rec > 0 ? `≈ ${fmtS(rec, 'W')}${den > 3 ? ' · ' + nf(Math.min(99, ((ts - to) / den) * 100), 0) + ' %' : ''}` : '—');
    set('filterTxt', this._text(this._slot('hrv_filter')));
  },

  async _fillVent(P, tok) {
    const s = (k) => this._slot(k);
    const ids = ['hrv_outdoor', 'hrv_supply_temp', 'hrv_exhaust_temp', 'hrv_supply_flow', 'hrv_exhaust_flow', 'hrv_supply_hum', 'hrv_exhaust_hum'].map(s);
    const { cur, prev } = await this._two(ids, P);
    if (tok !== this._ptok) return;
    const m = (o, id) => o[id]?.mean;
    const mm = (o) => (o && Number.isFinite(o.min) ? `${nf(o.min, 1)}…${nf(o.max, 1)} °C` : '');
    const calc = (o, from, to) => {
      const out = m(o, s('hrv_outdoor')), sup = m(o, s('hrv_supply_temp')), exh = m(o, s('hrv_exhaust_temp')), fl = m(o, s('hrv_supply_flow'));
      const den = sup + exh - 2 * out;
      const eff = den > 3 && sup > out ? Math.min(99, ((sup - out) / den) * 100) : NaN;
      const fromT = Math.max(from, o[s('hrv_supply_flow')]?.from ?? from);
      const hours = Math.max(0, (to - fromT) / 3600e3);
      const rec = Number.isFinite(fl) && sup > out ? (0.335 * fl * (sup - out) * hours) / 1000 : NaN;
      return { out, sup, exh, fl, eff, rec };
    };
    const a = calc(cur, P.s, Math.min(P.e, Date.now())), b = calc(prev, P.ps, P.pe);
    this._setKpi('v_out', a.out, '°C', b.out, { diff: true, sub: mm(cur[s('hrv_outdoor')]) });
    this._setKpi('v_sup', a.sup, '°C', b.sup, { diff: true, sub: mm(cur[s('hrv_supply_temp')]) });
    this._setKpi('v_exh', a.exh, '°C', b.exh, { diff: true, sub: mm(cur[s('hrv_exhaust_temp')]) });
    this._setKpi('v_eff', a.eff, '%', b.eff, { better: 'up', sub: 'apytikslis, iš temperatūrų' });
    this._setKpi('v_rec', a.rec, 'kWh', b.rec, { sub: 'apytiksliai, iš srauto ir ΔT' });
    this._setKpi('v_flow', a.fl, 'm³/h', b.fl, { sub: Number.isFinite(m(cur, s('hrv_exhaust_flow'))) ? `šalinama ${nf(m(cur, s('hrv_exhaust_flow')), 0)} m³/h` : '' });
    this._setKpi('v_hum', m(cur, s('hrv_supply_hum')), '%', m(prev, s('hrv_supply_hum')), { diff: true, sub: Number.isFinite(m(cur, s('hrv_exhaust_hum'))) ? `išmetamo ${nf(m(cur, s('hrv_exhaust_hum')), 0)} %` : '' });
    const o = cur[s('hrv_supply_temp')];
    const hint = this.shadowRoot.getElementById('vHint');
    if (hint) {
      const short = !o || (o.src === 'history' && o.from > P.s + 2 * 3600e3);
      hint.hidden = !short;
      hint.textContent = !o ? 'Šiam laikotarpiui rekuperatoriaus duomenų nėra.' : `Rodomi duomenys nuo ${ltD(o.from, 'dt')}: rekuperatoriaus sensoriai neturi „state_class“, todėl Home Assistant nekaupia jų ilgalaikės statistikos (istorija laikoma ~10 dienų). Kaip įjungti – README, skyrius „Ilgalaikė statistika“.`;
    }
  },

  _ventCtl() {
    const s = (k) => this._slot(k), md = this._st(s('hrv_mode')), bp = this._st(s('hrv_bypass_mode'));
    if (!md && !bp && !this._st(s('hrv_flow_set'))) return '';
    const scripts = [['Pultelis', s('hrv_script_panel')], ['Modbus Žingsnis', s('hrv_script_step')], ['Modbus Srautas', s('hrv_script_flow')]];
    const range = (key, id, label, unit) => { const st = this._st(id); if (!st) return ''; const a = st.attributes; return `<div class="crow"><span>${esc(label)}</span><div class="rng"><input type="range" data-range-ent="${esc(id)}" min="${a.min ?? 0}" max="${a.max ?? 100}" step="${a.step ?? 1}" value="${esc(st.state)}"><b data-rngv="${esc(id)}">${esc(st.state)}</b><small>${esc(unit)}</small></div></div>`; };
    return `<div class="ctlgrid">
<article class="card ctl d1">${this._edit('slots.hrv_mode')}<h2>Rekuperatoriaus valdymas</h2>
 ${md ? `<div class="crow"><span>Kas valdo</span><div class="seg" data-segk="hrvmode" data-segent="${esc(s('hrv_mode'))}">${scripts.map(([v, sc]) => `<button data-v="${esc(v)}" data-script="${esc(sc)}">${esc({ Pultelis: 'Pultelis', 'Modbus Žingsnis': 'Žingsnis', 'Modbus Srautas': 'Srautas' }[v])}</button>`).join('')}<i class="segpill"></i></div></div>` : ''}
 ${range('lvl', s('hrv_level'), 'Lygis (žingsnis)', '')}
 ${range('flow', s('hrv_flow_set'), 'Srautas', 'm³/h')}
 ${bp ? `<div class="crow"><span>Apėjimas</span><div class="seg" data-segk="bypass" data-segent="${esc(s('hrv_bypass_mode'))}">${(bp.attributes.options || []).map((o) => `<button data-v="${esc(o)}">${esc(o)}</button>`).join('')}<i class="segpill"></i></div></div>` : ''}
</article>
<article class="card ctl d2"><h2>Veiksmai</h2>
 ${this._st(s('hrv_boost30')) ? `<div class="crow"><span>Išvėdinti greitai</span><button class="pillbtn" data-press="${esc(s('hrv_boost30'))}">${this._ic('mdi:fan-plus', '✦')}<span class="cl">MAX 30 min</span></button></div>` : ''}
 ${this._st(s('hrv_timer')) ? `<div class="crow" id="boostRow"><span>Boost <b id="boostLeft"></b></span><button class="pillbtn ghost" id="boostStop">${this._ic('mdi:stop', '■')}<span class="cl">Baigti</span></button></div>` : ''}
 ${this._st(s('hrv_filter_reset')) ? `<div class="crow"><span>Pakeitei filtrą?</span><button class="pillbtn ghost" data-confirm-act="${esc(s('hrv_filter_reset'))}">${this._ic('mdi:air-filter', '↺')}<span class="cl">Nulinti priminimą</span></button></div>` : ''}
</article></div>`;
  },
};

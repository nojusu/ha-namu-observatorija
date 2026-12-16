/* Namų observatorija – Settings (Nustatymai): slot pickers, rooms, actions, alerts, import/export.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { WS, SLOTS, DEFAULTS, COLORS } = await import(`../const.js${Q}`);
const { ents, esc, clone, getPath, setPath, fmtVal, mergeDefaults } = await import(`../util.js${Q}`);

export default {
  /* ----------------------------------------------------------- settings */
  _v_settings() {
    if (!this._draft) this._draft = clone(this.config);
    const d = this._draft;
    const field = (path, label, doms, hint) => {
      const val = getPath(d, path) || '';
      return `<label class="field" data-field="${esc(path)}"><span>${esc(label)}${hint ? `<em>${esc(hint)}</em>` : ''}</span><input data-path="${esc(path)}" list="dl-${doms.join('-')}" value="${esc(val)}" placeholder="pasirink arba įvesk entity_id" autocomplete="off"><small data-prev="${esc(path)}"></small></label>`;
    };
    const list = (path, doms) => {
      const arr = getPath(d, path) || [];
      return `<div class="elist" data-list="${esc(path)}">${arr.map((e, i) => `<span class="chip ${ents(e).every((x) => this._st(x)) ? '' : 'na'}" title="${esc(ents(e).join(' + '))}"><span>${esc(ents(e).map((x) => this._name(x)).join(' + '))}</span>${ents(e).length > 1 ? '<small style="color:var(--gold)">grupė</small>' : ''}<button data-rm="${esc(path)}" data-i="${i}" aria-label="Pašalinti">×</button></span>`).join('')}
        <span class="adder"><input list="dl-${doms.join('-')}" placeholder="+ pridėti… (kelis per kablelį = viena grupė)" data-addinput="${esc(path)}"><button data-add="${esc(path)}">+</button></span></div>`;
    };
    const sections = Object.entries(SLOTS).map(([k, sec]) => `
<article class="card"><div class="eyebrow">${sec.eyebrow}</div><h2>${sec.title}</h2>
 <div class="fields">${sec.fields.map(([key, label, doms, hint]) => field('slots.' + key, label, doms, hint)).join('')}</div>
 ${k === 'energy' ? `<h2 style="font-size:16px;margin-top:22px">Saulės stygos</h2>${(d.pv || []).map((p, i) => `<div class="tilerow" style="grid-template-columns:1fr 2fr auto"><input data-path="pv.${i}.label" value="${esc(p.label)}" placeholder="Pavadinimas"><input data-path="pv.${i}.entity" list="dl-sensor" value="${esc(p.entity)}"><button data-del="pv" data-i="${i}">Šalinti</button></div>`).join('')}<button data-new="pv" style="margin-top:10px;font-size:11px">+ Styga</button>` : ''}
</article>`).join('');
    const rooms = d.rooms.map((r, i) => `
<div class="roomedit" data-field="rooms.${i}">
 <div class="top"><input data-path="rooms.${i}.name" value="${esc(r.name)}"><button data-up="${i}" ${i === 0 ? 'disabled' : ''}>↑</button><button data-down="${i}" ${i === d.rooms.length - 1 ? 'disabled' : ''}>↓</button><span style="flex:1"></span><button data-del="rooms" data-i="${i}">Šalinti kambarį</button></div>
 <div class="field" style="margin-top:12px"><span>Šviesos (bakstelėjus įjungia/išjungia). Kelios vieno šviestuvo išvestys – įvesk per kablelį, jos bus valdomos kartu.</span>${list(`rooms.${i}.lights`, ['light', 'switch'])}</div>
 <div class="field" style="margin-top:12px"><span>Galios sensoriai (sumuojami, W)</span>${list(`rooms.${i}.power`, ['sensor'])}</div>
 <div class="field" style="margin-top:12px"><span>Jungikliai (bakstelėjus įjungia/išjungia, pvz. grindinis šildymas)</span>${list(`rooms.${i}.switches`, ['light', 'switch'])}</div>
 <div class="grid2">${field(`rooms.${i}.group`, 'Kambario šviesų grupė (ryškumo slankikliui)', ['light'])}${field(`rooms.${i}.temperature`, 'Temperatūra', ['sensor'])}${field(`rooms.${i}.humidity`, 'Drėgmė', ['sensor'])}${field(`rooms.${i}.motion`, 'Judesio daviklis', ['binary_sensor'])}</div>
 <div class="field" style="margin-top:12px"><span>Kiti įrenginiai (bakstelėjus atsidaro informacija)</span>${list(`rooms.${i}.extras`, ['any'])}</div>
</div>`).join('');
    const tiles = (d.tiles || []).map((t, i) => `<div class="tilerow"><input data-path="tiles.${i}.label" value="${esc(t.label)}" placeholder="Pavadinimas"><input data-path="tiles.${i}.entity" list="dl-any" value="${esc(t.entity)}"><select data-path="tiles.${i}.color">${Object.keys(COLORS).map((c) => `<option ${t.color === c ? 'selected' : ''}>${c}</option>`).join('')}</select><button data-del="tiles" data-i="${i}">Šalinti</button></div>`).join('');
    return `
${this._datalists()}
<div class="form">
<article class="card"><div class="eyebrow">BENDRA</div><h2>Antraštė</h2><div class="fields">
 <label class="field"><span>Pavadinimas</span><input data-path="title" value="${esc(d.title)}"></label>
 <label class="field"><span>Paantraštė</span><input data-path="subtitle" value="${esc(d.subtitle)}"></label></div></article>
${sections}
<article class="card" data-field="rooms"><div class="eyebrow">KAMBARIAI</div><h2>Kas kuriame kambaryje</h2>
 <p style="font-size:13px">Gali sugeneruoti kambarius iš Home Assistant zonų (Areas) – šviesos, temperatūra, drėgmė ir judesys bus priskirti automatiškai. Esami kambariai bus pakeisti.</p>
 <div class="actions"><button id="fromAreas">↻ Sugeneruoti iš HA zonų</button><button data-new="rooms">+ Naujas kambarys</button></div>
 ${rooms}</article>
<article class="card" data-field="tiles"><div class="eyebrow">PAPILDOMOS PLYTELĖS</div><h2>Bet kas, ką nori matyti apžvalgoje</h2>
 ${tiles}<button data-new="tiles" style="margin-top:12px;font-size:11px">+ Plytelė</button></article>
<article class="card" data-field="alerts"><div class="eyebrow">PRANEŠIMAI</div><h2>Kada rodyti pranešimą</h2>
 <p style="font-size:13px">Pranešimas rodomas, kai objekto būsena atitinka sąlygą. Antrinėje eilutėje galima naudoti {state}, {sensor.x}, {time:sensor.x}.</p>
 ${(d.alerts || []).map((a, i) => `<div class="tilerow alertrow"><input data-path="alerts.${i}.entity" list="dl-any" value="${esc(a.entity)}" placeholder="objektas"><select data-path="alerts.${i}.op">${[['=', 'lygu'], ['!=', 'nelygu'], ['>', 'daugiau nei'], ['<', 'mažiau nei']].map(([v, l]) => `<option value="${v}" ${a.op === v ? 'selected' : ''}>${l}</option>`).join('')}</select><input data-path="alerts.${i}.value" value="${esc(a.value)}" placeholder="reikšmė"><input data-path="alerts.${i}.title" value="${esc(a.title)}" placeholder="Pavadinimas"><input data-path="alerts.${i}.sub" value="${esc(a.sub || '')}" placeholder="Antrinė eilutė"><select data-path="alerts.${i}.level">${[['info', 'informacija'], ['warn', 'dėmesio'], ['bad', 'svarbu']].map(([v, l]) => `<option value="${v}" ${(a.level || 'info') === v ? 'selected' : ''}>${l}</option>`).join('')}</select><button data-del="alerts" data-i="${i}">Šalinti</button></div>`).join('')}
 <div class="actions" style="margin-top:12px"><button data-new="alerts">+ Pranešimas</button><label class="chip" style="cursor:pointer"><input type="checkbox" id="builtinAlerts" ${d.alerts_builtin !== false ? 'checked' : ''} style="width:auto"> Automatiniai (signalizacija, žmogus kameroje, atnaujinimai, atsarginės kopijos)</label></div></article>
<article class="card" data-field="actions"><div class="eyebrow">GREITI VEIKSMAI</div><h2>Mygtukai apžvalgoje</h2>
 ${(d.actions || []).map((a, i) => `<div class="tilerow"><input data-path="actions.${i}.label" value="${esc(a.label)}" placeholder="Pavadinimas"><input data-path="actions.${i}.entity" list="dl-any" value="${esc(a.entity)}" placeholder="objektas"><input data-path="actions.${i}.icon" value="${esc(a.icon || '')}" placeholder="mdi:…"><button data-del="actions" data-i="${i}">Šalinti</button></div>`).join('')}
 <button data-new="actions" style="margin-top:12px;font-size:11px">+ Veiksmas</button></article>
<article class="card"><div class="eyebrow">ATSARGINĖ KOPIJA</div><h2>Eksportas ir atkūrimas</h2>
 <div class="actions"><button id="exportBtn">Eksportuoti JSON</button><label class="button" style="font-size:11px;padding:7px 10px">Importuoti JSON<input type="file" id="importBtn" accept=".json" hidden></label><button id="resetBtn">Atkurti numatytuosius</button></div></article>
</div>
<div class="savebar"><span class="msg" id="saveMsg">Pakeitimai neišsaugoti, kol nepaspausi „Išsaugoti“.</span><div class="actions"><button id="cancelBtn">Atšaukti</button><button class="primary" id="saveBtn">Išsaugoti</button></div></div>`;
  },

  _datalists() {
    const by = {};
    for (const [id, s] of Object.entries(this._hass.states)) {
      const dom = id.split('.')[0];
      (by[dom] ||= []).push([id, s.attributes.friendly_name || id]);
    }
    const combos = new Set(['any']);
    Object.values(SLOTS).forEach((s) => s.fields.forEach((f) => combos.add(f[2].join('-'))));
    ['sensor', 'binary_sensor', 'light-switch'].forEach((c) => combos.add(c));
    return [...combos].map((c) => {
      const doms = c === 'any' ? Object.keys(by) : c.split('-');
      const opts = doms.flatMap((dm) => by[dm] || []).sort((a, b) => a[0].localeCompare(b[0]));
      return `<datalist id="dl-${c}">${opts.map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join('')}</datalist>`;
    }).join('');
  },

  _wireSettings() {
    const root = this.shadowRoot;
    const d = this._draft;
    const msg = (t) => { root.getElementById('saveMsg').textContent = t; };
    const rerender = () => { const sy = window.scrollY; this._render(); window.scrollTo(0, sy); };
    const preview = (path) => {
      const el = root.querySelector(`[data-prev="${path}"]`);
      if (!el) return;
      const id = getPath(d, path);
      if (!id) { el.textContent = ''; el.className = ''; return; }
      const st = this._st(id);
      if (!st) { el.textContent = 'nerastas – patikrink entity_id'; el.className = 'bad'; return; }
      const n = parseFloat(st.state);
      el.className = '';
      el.textContent = 'dabar: ' + (Number.isFinite(n) ? (() => { const f = fmtVal(n, this._unit(id)); return f.n + ' ' + f.u; })() : this._text(id)) + ' · ' + (st.attributes.friendly_name || '');
    };
    root.querySelectorAll('[data-path]').forEach((inp) => {
      const p = inp.dataset.path;
      preview(p);
      inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { setPath(d, p, inp.value.trim()); preview(p); msg('Yra neišsaugotų pakeitimų.'); });
    });
    const add = (path, value) => {
      if (!value) return;
      const parts = value.split(',').map((x) => x.trim()).filter(Boolean);
      const v = parts.length > 1 ? parts : parts[0];
      const arr = getPath(d, path);
      if (!arr.some((x) => ents(x).join(',') === ents(v).join(','))) arr.push(v);
      rerender();
    };
    root.querySelectorAll('[data-add]').forEach((b) => b.onclick = () => { const inp = root.querySelector(`[data-addinput="${b.dataset.add}"]`); add(b.dataset.add, inp.value.trim()); });
    root.querySelectorAll('[data-addinput]').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(inp.dataset.addinput, inp.value.trim()); }));
    root.querySelectorAll('[data-addinput]').forEach((inp) => inp.addEventListener('change', () => { const v = inp.value.trim(); if (!v.includes(',') && this._st(v)) add(inp.dataset.addinput, v); }));
    root.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { getPath(d, b.dataset.rm).splice(+b.dataset.i, 1); rerender(); });
    root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { d[b.dataset.del].splice(+b.dataset.i, 1); rerender(); });
    root.querySelectorAll('[data-new]').forEach((b) => b.onclick = () => {
      const k = b.dataset.new;
      d[k] ||= [];
      d[k].push(k === 'rooms' ? { name: 'Naujas kambarys', group: '', lights: [], switches: [], power: [], temperature: '', humidity: '', motion: '', extras: [] } : k === 'pv' ? { label: 'Styga', entity: '' } : k === 'alerts' ? { entity: '', op: '=', value: 'on', title: '', icon: 'mdi:bell-outline', level: 'info' } : k === 'actions' ? { label: '', entity: '', icon: 'mdi:gesture-tap' } : { label: '', entity: '', color: 'sage' });
      rerender();
    });
    root.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; [d.rooms[i - 1], d.rooms[i]] = [d.rooms[i], d.rooms[i - 1]]; rerender(); });
    root.querySelectorAll('[data-down]').forEach((b) => b.onclick = () => { const i = +b.dataset.down; [d.rooms[i + 1], d.rooms[i]] = [d.rooms[i], d.rooms[i + 1]]; rerender(); });
    root.getElementById('fromAreas').onclick = () => {
      const rooms = this._roomsFromAreas();
      if (!rooms.length) { msg('Nepavyko nuskaityti zonų (reikia naujesnės HA versijos).'); return; }
      d.rooms = rooms; rerender();
    };
    const bi = root.getElementById('builtinAlerts');
    if (bi) bi.onchange = () => { d.alerts_builtin = bi.checked; msg('Yra neišsaugotų pakeitimų.'); };
    root.getElementById('cancelBtn').onclick = () => { this._draft = null; this._go('overview'); };
    root.getElementById('resetBtn').onclick = () => { this._draft = clone(DEFAULTS); rerender(); };
    root.getElementById('exportBtn').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
      a.download = 'observatorija.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    root.getElementById('importBtn').onchange = async (e) => {
      try { const j = JSON.parse(await e.target.files[0].text()); this._draft = mergeDefaults(j); rerender(); }
      catch (err) { msg('Netinkamas JSON: ' + err.message); }
    };
    root.getElementById('saveBtn').onclick = async () => {
      try {
        await this._hass.callWS({ type: `${WS}/config/save`, config: d });
        this.config = mergeDefaults(clone(d)); this._draft = null; this._histCache.clear();
        this._editing = false; this._go('overview');
      } catch (err) { msg('Nepavyko išsaugoti: ' + (err.message || err.code || err)); }
    };
    if (this._focusField) {
      const f = this._focusField; this._focusField = null;
      const el = root.querySelector(`[data-field="${f}"]`);
      if (el) { el.classList.add('hl'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.querySelector('input')?.focus({ preventScroll: true }); }
    }
  },
};

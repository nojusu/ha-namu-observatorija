/* Namų observatorija – Settings (Nustatymai): slot pickers, rooms, actions, alerts, import/export.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { WS, SLOTS, DEFAULTS, COLORS } = await import(`../const.js${Q}`);
const { ents, esc, clone, getPath, setPath, fmtVal, pl, mergeDefaults, mergeDraft, ltD, relT } = await import(`../util.js${Q}`);
const T = await import(`../transfer.js${Q}`);
const VERSION = new URL(import.meta.url).searchParams.get('v') || 'dev';

export default {
  /* ----------------------------------------------------------- settings */
  _v_settings() {
    if (!this._draft) { this._draft = clone(this.config); this._draftBase = clone(this.config); this._setMsg = null; }
    const d = this._draft;
    const field = (path, label, doms, hint) => {
      const val = getPath(d, path) || '';
      return `<label class="field" data-field="${esc(path)}"><span>${esc(label)}${hint ? `<em>${esc(hint)}</em>` : ''}</span><input data-path="${esc(path)}" list="dl-${doms.join('-')}" value="${esc(val)}" placeholder="pasirink arba įvesk entity_id" autocomplete="off"><small data-prev="${esc(path)}"></small></label>`;
    };
    const list = (path, doms) => {
      const arr = getPath(d, path) || [];
      return `<div class="elist" data-list="${esc(path)}">${arr.map((e, i) => `<span class="chip ${ents(e).every((x) => this._st(x)) ? '' : 'na'}" title="${esc(ents(e).join(' + '))}"><span>${esc(ents(e).map((x) => this._name(x)).join(' + '))}</span>${ents(e).length > 1 ? '<small style="color:var(--gold)">grupė</small>' : ''}<button data-rm="${esc(path)}" data-i="${i}" aria-label="Pašalinti">×</button></span>`).join('')}
        <span class="adder"><input list="dl-${doms.join('-')}" placeholder="Pridėti objektą" data-addinput="${esc(path)}"><button data-add="${esc(path)}">+</button></span></div>`;
    };
    const sect = (key, title, note, html, attrs = '') => `
<details class="card sect" data-sect="${key}" ${attrs} ${this._setOpen?.has(key) ? 'open' : ''}><summary><h2>${title}</h2><small>${note}</small></summary><div class="sectbody">${html}</div></details>`;
    const count = (n, one, few, many) => (n ? `${n} ${pl(n, one, few, many)}` : 'nėra');
    const sections = Object.entries(SLOTS).map(([k, sec]) => sect(k, sec.title, `${sec.fields.filter(([key]) => d.slots[key]).length} iš ${sec.fields.length}`, `
 <div class="fields">${sec.fields.map(([key, label, doms, hint]) => field('slots.' + key, label, doms, hint)).join('')}</div>
 ${k === 'energy' ? `<h3>Saulės stygos</h3>${(d.pv || []).map((p, i) => `<div class="tilerow" style="grid-template-columns:1fr 2fr auto"><input data-path="pv.${i}.label" value="${esc(p.label)}" placeholder="Pavadinimas"><input data-path="pv.${i}.entity" list="dl-sensor" value="${esc(p.entity)}"><button data-del="pv" data-i="${i}">Šalinti</button></div>`).join('')}<button data-new="pv" style="margin-top:10px">+ Styga</button>` : ''}`)).join('');
    const rooms = d.rooms.map((r, i) => `
<details class="roomedit" data-field="rooms.${i}" data-room="${i}" ${this._setRooms?.has(r) ? 'open' : ''}><summary><b>${esc(r.name)}</b><small>${count((r.lights || []).length, 'šviesa', 'šviesos', 'šviesų')}</small></summary><div class="roombody">
 <div class="top"><input data-path="rooms.${i}.name" value="${esc(r.name)}"><button data-up="${i}" ${i === 0 ? 'disabled' : ''}>↑</button><button data-down="${i}" ${i === d.rooms.length - 1 ? 'disabled' : ''}>↓</button><span style="flex:1"></span><button data-del="rooms" data-i="${i}">Šalinti kambarį</button></div>
 <div class="field" style="margin-top:12px"><span>Šviesos. Jei šviestuvas turi kelias išvestis, įvesk jas per kablelį ir jos jungsis kartu.</span>${list(`rooms.${i}.lights`, ['light', 'switch'])}</div>
 <div class="field" style="margin-top:12px"><span>Galios sensoriai (W), rodoma jų suma</span>${list(`rooms.${i}.power`, ['sensor'])}</div>
 <div class="field" style="margin-top:12px"><span>Jungikliai, pvz. grindinis šildymas</span>${list(`rooms.${i}.switches`, ['light', 'switch'])}</div>
 <div class="grid2">${field(`rooms.${i}.group`, 'Kambario šviesų grupė (ryškumo slankikliui)', ['light'])}${field(`rooms.${i}.temperature`, 'Temperatūra', ['sensor'])}${field(`rooms.${i}.humidity`, 'Drėgmė', ['sensor'])}${field(`rooms.${i}.motion`, 'Judesio daviklis', ['binary_sensor'])}</div>
 <div class="field" style="margin-top:12px"><span>Kiti įrenginiai. Bakstelėjus atsidaro jų informacija</span>${list(`rooms.${i}.extras`, ['any'])}</div>
</div></details>`).join('');
    const tiles = (d.tiles || []).map((t, i) => `<div class="tilerow"><input data-path="tiles.${i}.label" value="${esc(t.label)}" placeholder="Pavadinimas"><input data-path="tiles.${i}.entity" list="dl-any" value="${esc(t.entity)}"><select data-path="tiles.${i}.color">${Object.keys(COLORS).map((c) => `<option ${t.color === c ? 'selected' : ''}>${c}</option>`).join('')}</select><button data-del="tiles" data-i="${i}">Šalinti</button></div>`).join('');
    return `
${this._datalists()}
<div class="form">
${sect('general', 'Pavadinimas', esc(d.title), `<div class="fields">
 <label class="field"><span>Pavadinimas</span><input data-path="title" value="${esc(d.title)}"></label>
 <label class="field"><span>Paantraštė</span><input data-path="subtitle" value="${esc(d.subtitle)}"></label></div>`)}
${sections}
${sect('rooms', 'Kambariai', count(d.rooms.length, 'kambarys', 'kambariai', 'kambarių'), `
 <p>Kambarius galima sukurti iš Home Assistant zonų. Šviesos, temperatūra, drėgmė ir judesys tada priskiriami patys, o čia esantys kambariai pakeičiami.</p>
 <div class="actions"><button id="fromAreas">Sukurti iš HA zonų</button><button data-new="rooms">+ Naujas kambarys</button></div>
 ${rooms}`, 'data-field="rooms"')}
${sect('tiles', 'Apžvalgos plytelės', count((d.tiles || []).length, 'plytelė', 'plytelės', 'plytelių'), `
 ${tiles}<button data-new="tiles" style="margin-top:12px">+ Plytelė</button>`, 'data-field="tiles"')}
${sect('alerts', 'Pranešimai', count((d.alerts || []).length, 'sąlyga', 'sąlygos', 'sąlygų'), `
 <p>Pranešimas rodomas, kol objekto būsena atitinka sąlygą. Antroje eilutėje veikia {state}, {sensor.x} ir {time:sensor.x}.</p>
 ${(d.alerts || []).map((a, i) => `<div class="tilerow alertrow"><input data-path="alerts.${i}.entity" list="dl-any" value="${esc(a.entity)}" placeholder="objektas"><select data-path="alerts.${i}.op">${[['=', 'lygu'], ['!=', 'nelygu'], ['>', 'daugiau nei'], ['<', 'mažiau nei']].map(([v, l]) => `<option value="${v}" ${a.op === v ? 'selected' : ''}>${l}</option>`).join('')}</select><input data-path="alerts.${i}.value" value="${esc(a.value)}" placeholder="reikšmė"><input data-path="alerts.${i}.title" value="${esc(a.title)}" placeholder="Pavadinimas"><input data-path="alerts.${i}.sub" value="${esc(a.sub || '')}" placeholder="Antrinė eilutė"><select data-path="alerts.${i}.level">${[['info', 'informacija'], ['warn', 'dėmesio'], ['bad', 'svarbu']].map(([v, l]) => `<option value="${v}" ${(a.level || 'info') === v ? 'selected' : ''}>${l}</option>`).join('')}</select><button data-del="alerts" data-i="${i}">Šalinti</button></div>`).join('')}
 <div class="actions" style="margin-top:12px"><button data-new="alerts">+ Pranešimas</button><label class="chip" style="cursor:pointer"><input type="checkbox" id="builtinAlerts" ${d.alerts_builtin !== false ? 'checked' : ''}> Automatiniai (signalizacija, žmogus kameroje, atnaujinimai, atsarginės kopijos)</label></div>
 ${this._healthFields(d)}`, 'data-field="alerts"')}
${sect('actions', 'Greiti veiksmai', count((d.actions || []).length, 'mygtukas', 'mygtukai', 'mygtukų'), `
 ${(d.actions || []).map((a, i) => `<div class="tilerow"><input data-path="actions.${i}.label" value="${esc(a.label)}" placeholder="Pavadinimas"><input data-path="actions.${i}.entity" list="dl-any" value="${esc(a.entity)}" placeholder="objektas"><input data-path="actions.${i}.icon" value="${esc(a.icon || '')}" placeholder="mdi:…"><button data-del="actions" data-i="${i}">Šalinti</button></div>`).join('')}
 <button data-new="actions" style="margin-top:12px">+ Veiksmas</button>`, 'data-field="actions"')}
${sect('transfer', 'Atsarginės kopijos ir perkėlimas', '', this._transferCard(d), 'data-field="transfer"')}
</div>
<div class="savebar"><span class="msg" id="saveMsg">${esc(this._setMsg || (JSON.stringify(d) === JSON.stringify(this._draftBase) ? 'Pakeitimų nėra.' : 'Yra neišsaugotų pakeitimų.'))}</span><div class="actions"><button id="cancelBtn">Atšaukti</button><button class="primary" id="saveBtn">Išsaugoti</button></div></div>`;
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
    // which sections and rooms are open survives the re-render after every edit (rooms by object, they can be reordered)
    this._setOpen ||= new Set(); this._setRooms ||= new WeakSet();
    const keep = (set, k, el) => { if (el.open) set.add(k); else set.delete(k); };
    root.querySelectorAll('[data-sect]').forEach((el) => el.addEventListener('toggle', () => keep(this._setOpen, el.dataset.sect, el)));
    root.querySelectorAll('[data-room]').forEach((el) => { const r = d.rooms[+el.dataset.room]; el.addEventListener('toggle', () => keep(this._setRooms, r, el)); });
    // kept on the element so it survives re-renders (e.g. the backup list loading right after an import)
    const msg = (t) => { this._setMsg = t; root.getElementById('saveMsg').textContent = t; };
    const rerender = () => { const sy = window.scrollY; this._render(); window.scrollTo(0, sy); };
    const preview = (path) => {
      const el = root.querySelector(`[data-prev="${path}"]`);
      if (!el) return;
      const id = getPath(d, path);
      if (!id) { el.textContent = ''; el.className = ''; return; }
      const st = this._st(id);
      if (!st) { el.textContent = 'tokio objekto nėra'; el.className = 'bad'; return; }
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
      const n = d[k].length;
      d[k].push(k === 'rooms' ? { name: 'Naujas kambarys', group: '', lights: [], switches: [], power: [], temperature: '', humidity: '', motion: '', extras: [] } : k === 'pv' ? { label: 'Styga', entity: '' } : k === 'alerts' ? { entity: '', op: '=', value: 'on', title: '', icon: 'mdi:bell-outline', level: 'info' } : k === 'actions' ? { label: '', entity: '', icon: 'mdi:gesture-tap' } : { label: '', entity: '', color: 'sage' });
      if (k === 'rooms') this._setRooms.add(d.rooms[n]);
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
    root.getElementById('cancelBtn').onclick = () => { this._draft = null; this._setMsg = null; this._import = null; this._go('overview'); };
    root.getElementById('resetBtn').onclick = () => { this._draft = clone(DEFAULTS); rerender(); };
    this._wireTransfer(msg, rerender);
    this._wireHealthFields(msg, rerender);
    root.getElementById('saveBtn').onclick = async () => {
      try {
        const base = this._draftBase;
        await this._saveLayout((latest) => mergeDraft(latest, base, d));
        this._draft = null; this._setMsg = null; this._histCache.clear();
        this._editing = false; this._go('overview');
      } catch (err) { msg('Nepavyko išsaugoti: ' + (err.message || err.code || err)); }
    };
    if (this._focusField) {
      const f = this._focusField; this._focusField = null;
      const el = root.querySelector(`[data-field="${f}"]`);
      if (el) { for (let p = el; p; p = p.parentElement) if (p.tagName === 'DETAILS') { p.classList.add('now'); p.open = true; } el.classList.add('hl'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.querySelector('input')?.focus({ preventScroll: true }); }
    }
  },

  /* ------------------------------------------------------- system health */
  _healthFields(d) {
    const h = d.health || {};
    const disks = this._diskUsages(), cams = this._cameras ? this._cameras() : [];
    const chk = (k, label) => `<label class="chip" style="cursor:pointer"><input type="checkbox" data-hcheck="${k}" ${h[k] !== false ? 'checked' : ''}> ${label}</label>`;
    const numIn = (k, ph) => `<input data-path="health.${k}" value="${esc(h[k] ?? '')}" placeholder="${ph}" inputmode="decimal" style="width:64px;font-size:12px;padding:7px 9px">`;
    return `<h3>Sistemos būklė</h3>
 <p>Randama automatiškai: Proxmox VE ir System Monitor diskai (dabar ${disks.length}), kameros ir Frigate kadrų dažnis (dabar ${cams.length}).</p>
 <div class="actions" style="align-items:center">${chk('disk', 'Diskas pildosi')}<span style="font-size:13px">dėmesio nuo</span>${numIn('disk_warn', '85')}<span style="font-size:13px">%, svarbu nuo</span>${numIn('disk_bad', '95')}<span style="font-size:13px">%</span></div>
 <div class="actions" style="align-items:center;margin-top:8px">${chk('cameras', 'Kamera neprisijungusi')}<span style="font-size:13px">ilgiau nei</span>${numIn('camera_minutes', '5')}<span style="font-size:13px">min.</span></div>
 <h3>Seniai nėra duomenų</h3>
 <p>Praneša, kai objektas nepasiekiamas arba per nurodytą valandų skaičių neatsinaujino. Tinka nuolat atsinaujinantiems sensoriams, pvz. lauko temperatūrai ar skaitikliui.</p>
 ${(h.stale || []).map((x, i) => `<div class="tilerow stalerow"><input data-path="health.stale.${i}.entity" list="dl-any" value="${esc(x.entity)}" placeholder="objektas"><input data-path="health.stale.${i}.name" value="${esc(x.name || '')}" placeholder="Pavadinimas (nebūtina)"><input data-path="health.stale.${i}.hours" value="${esc(x.hours ?? '')}" placeholder="val." inputmode="decimal"><button data-hdel="${i}">Šalinti</button></div>`).join('')}
 <button id="hNew" style="margin-top:12px">+ Objektas</button>`;
  },

  _wireHealthFields(msg, rerender) {
    const root = this.shadowRoot, d = this._draft;
    d.health ||= {};
    root.querySelectorAll('[data-hcheck]').forEach((c) => c.onchange = () => { d.health[c.dataset.hcheck] = c.checked; msg('Yra neišsaugotų pakeitimų.'); });
    root.querySelectorAll('[data-hdel]').forEach((b) => b.onclick = () => { d.health.stale.splice(+b.dataset.hdel, 1); rerender(); });
    const nb = root.getElementById('hNew');
    if (nb) nb.onclick = () => { (d.health.stale ||= []).push({ entity: '', name: '', hours: 6 }); rerender(); };
  },

  /* ------------------------------------------------- export / import / backups */
  _transferCard(d) {
    const imp = this._import;
    let preview = '';
    if (imp) {
      const sum = T.summarize(imp.config), have = T.sectionsIn(imp.config);
      const pick = imp.pick || (imp.pick = new Set(have));
      const cnt = { general: sum.general, slots: sum.slots ? `${sum.slots} sens.` : '', rooms: sum.rooms || '', overview: sum.overview || '', alerts: sum.alerts || '', security: sum.security ? `${sum.security} kam.` : '', floorplan: sum.floorplan ? 'yra' : '' };
      const missing = T.entitiesIn(Object.fromEntries(Object.entries(imp.config).filter(([k]) => T.SECTIONS.some(([s, , keys]) => pick.has(s) && keys.includes(k))))).filter((e) => !this._st(e));
      const dirty = JSON.stringify(d) !== JSON.stringify(this.config);
      const from = [imp.name, imp.meta.version && `v${imp.meta.version}`, imp.meta.exported_at && Number.isFinite(Date.parse(imp.meta.exported_at)) && ltD(Date.parse(imp.meta.exported_at), 'dt')].filter(Boolean).join(' · ');
      preview = `<div class="impprev" style="margin-top:16px;padding-top:16px;border-top:1px solid #414659">
 <h3>Ką importuoti</h3><p style="font-size:13px;margin:4px 0 12px">${esc(from)}</p>
 <div class="actions">${T.SECTIONS.filter(([k]) => have.includes(k)).map(([k, l]) => `<label class="chip" style="cursor:pointer"><input type="checkbox" data-imppick="${k}" ${pick.has(k) ? 'checked' : ''}> ${esc(l)}${cnt[k] ? ` <small>${esc(String(cnt[k]))}</small>` : ''}</label>`).join('')}</div>
 ${missing.length ? `<p style="font-size:13px;margin:14px 0 8px">Šiame Home Assistant nerasta ${missing.length} ${missing.length === 1 ? 'objektas' : 'objektų'}. Kol jų nepakeisi, vietoj reikšmės bus brūkšnys:</p><div class="elist">${missing.slice(0, 40).map((e) => `<span class="chip na"><span>${esc(e)}</span></span>`).join('')}${missing.length > 40 ? `<span class="chip"><span>+${missing.length - 40}</span></span>` : ''}</div>` : '<p style="font-size:13px;margin:14px 0 0">Visi objektai šiame Home Assistant rasti.</p>'}
 <p style="font-size:13px;margin:14px 0 12px">Dabartinis išdėstymas prieš importą liks atsarginėse kopijose, jį galėsi atkurti žemiau.${dirty ? ' <b style="color:var(--orange)">Neišsaugoti pakeitimai šiame puslapyje bus prarasti.</b>' : ''}</p>
 <div class="actions"><button id="impDo" ${pick.size ? '' : 'disabled'}>Importuoti</button><button id="impCancel">Atšaukti</button></div></div>`;
    }
    return `<p>Visas išdėstymas telpa į vieną JSON failą. Juo gali persikelti į kitą Home Assistant arba pasidalinti.</p>
 <div class="actions"><button id="exportBtn">Eksportuoti į failą</button><label class="chip" style="cursor:pointer"><input type="checkbox" id="exportPlan" ${d.floorplan ? 'checked' : 'disabled'}> su grindų planu</label><label class="button">Importuoti iš failo<input type="file" id="importBtn" accept=".json,application/json" hidden></label><button id="resetBtn">Atkurti numatytuosius</button></div>
 ${preview}
 <h3>Ankstesnės versijos</h3>
 <p>Saugoma 10 paskutinių versijų. Prieš atkuriant išsaugoma ir dabartinė.</p>
 <div id="backupList">${this._backupRows()}</div>`;
  },

  _backupRows() {
    const bk = this._backups;
    return !bk ? '<p style="font-size:13px;margin:0">Kraunama…</p>'
      : bk.error ? `<p style="font-size:13px;margin:0">Nepavyko nuskaityti (${esc(bk.error)}).</p>`
        : !bk.items.length ? '<p style="font-size:13px;margin:0">Kol kas nėra. Kopija atsiranda pakeitus išdėstymą.</p>'
          : bk.items.map((b) => { const t = Date.parse(b.saved_at); return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px"><span style="font-size:13px">${esc(ltD(t, 'dt'))} <small style="color:var(--muted)">· ${esc(relT(t))}${b.has_floorplan ? ' · su grindų planu' : ''}</small></span><span class="actions"><button data-restore="${b.index}">Atkurti</button></span></div>`; }).join('');
  },

  async _loadBackups(msg, rerender) {
    try { this._backups = { items: await this._hass.callWS({ type: `${WS}/config/backups` }) }; } catch (e) { this._backups = { error: e.message || e.code || String(e), items: [] }; }
    // only the list: a full render would drop the focused field and what is being typed
    const box = this._view === 'settings' && this.shadowRoot.getElementById('backupList');
    if (box) { box.innerHTML = this._backupRows(); this._wireBackups(msg, rerender); }
  },

  /** After an import or a restore: drop unsaved edits and cached data. */
  _layoutReplaced() {
    this._draft = null; this._setMsg = null; this._histCache.clear(); this._pCache?.clear();
    this._import = null; this._backups = null;
  },

  _wireTransfer(msg, rerender) {
    const root = this.shadowRoot, d = this._draft;
    if (!this._backups && !this._backupsBusy) { this._backupsBusy = true; this._loadBackups(msg, rerender).finally(() => { this._backupsBusy = false; }); }
    root.getElementById('exportBtn').onclick = () => {
      const data = T.buildExport(d, { version: VERSION, floorplan: root.getElementById('exportPlan')?.checked });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = T.exportName(); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    root.getElementById('importBtn').onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        if (f.size > 5e6) throw new Error('failas per didelis (daugiau nei 5 MB)');
        const { config, meta } = T.parseImport(await f.text());
        this._import = { config, meta, name: f.name };
        rerender();
        root.querySelector('.impprev')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch (err) { this._import = null; rerender(); msg('Netinkamas failas: ' + err.message); }
    };
    root.querySelectorAll('[data-imppick]').forEach((c) => c.onchange = () => { const p = this._import.pick; if (c.checked) p.add(c.dataset.imppick); else p.delete(c.dataset.imppick); rerender(); });
    const cancel = root.getElementById('impCancel');
    if (cancel) cancel.onclick = () => { this._import = null; rerender(); };
    const doBtn = root.getElementById('impDo');
    if (doBtn) doBtn.onclick = async () => {
      const imp = this._import;
      doBtn.disabled = true; doBtn.textContent = '…';
      try {
        await this._saveLayout((latest) => {
          const cfg = T.mergeSections(latest, imp.config, [...imp.pick]);
          const errs = T.checkShape(cfg);
          if (errs.length) throw new Error(errs.join('; '));
          return cfg;
        });
        this._layoutReplaced(); rerender(); msg('Importuota ir išsaugota. Ankstesnis išdėstymas liko atsarginėse kopijose.');
      }
      catch (err) { doBtn.disabled = false; doBtn.textContent = 'Importuoti'; msg('Nepavyko importuoti: ' + (err.message || err.code || err)); }
    };
    this._wireBackups(msg, rerender);
  },

  _wireBackups(msg, rerender) {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-restore]').forEach((b) => b.onclick = () => this._confirm(b, async () => {
      b.disabled = true;
      try {
        await this._hass.callWS({ type: `${WS}/config/restore`, index: +b.dataset.restore });
        this._setConfig(mergeDefaults(await this._fetchLayout()));
        this._layoutReplaced();
      } catch (err) { b.disabled = false; msg('Nepavyko atkurti: ' + (err.message || err.code || err)); return; }
      rerender(); msg('Atkurta ankstesnė versija.');
    }, 'Tikrai atkurti?'));
  },
};

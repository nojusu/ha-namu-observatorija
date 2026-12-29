/*
 * Namų observatorija – Home Assistant panel
 * Visual language inspired by PRMGR Observatory Starter (MIT, © PRMGR project).
 * Not affiliated with or endorsed by PRMGR.
 */
// Version comes from manifest.json: Python loads this file as observatorija-panel.js?v=<version>.
// floorplan.js is imported (by panel/ modules) with the same ?v= so it is the same module HA already loaded as an extra JS URL.
const VERSION = new URL(import.meta.url).searchParams.get('v') || 'dev';
// The panel is split into modules under panel/. Every one is loaded with the same ?v=,
// so after an update the browser never mixes new and cached files.
//
// This file must not use top-level await (nor import anything statically that does).
// HA loads it with <script type="module"> and creates <namu-observatorija-panel> as soon as
// the script's load event fires. With top-level await that event fires before the module has
// finished, so the element was not defined yet, HA's hass was stored as a plain property and
// the panel stayed empty until the next open. So the element is defined right away below and
// the modules are awaited in _boot() instead.
let WS, VIEWS, MDI, TITLES, CSS, ensureDocAssets, ents, esc, fmtVal, hhmm, ltD, swipeAway;
const READY = (async () => {
  ({ WS, VIEWS, MDI, TITLES } = await import(`./panel/const.js?v=${VERSION}`));
  ({ CSS, ensureDocAssets } = await import(`./panel/styles.js?v=${VERSION}`));
  ({ ents, esc, fmtVal, hhmm, ltD } = await import(`./panel/util.js?v=${VERSION}`));
  ({ swipeAway } = await import(`./panel/gestures.js?v=${VERSION}`));
  const mixins = await Promise.all([
    'views/overview',
    'views/energy',
    'views/rooms',
    'views/security',
    'views/plan',
    'views/heating',
    'views/ventilation',
    'views/labs',
    'views/history',
    'views/settings',
    'store',
    'update',
    'period',
    'notes',
    'health',
    'proxmox',
    'controls',
    'charts',
  ].map((m) => import(`./panel/${m}.js?v=${VERSION}`).then((x) => x.default)));
  // View and feature methods live in panel/*.js; copy them onto the class like class methods (non-enumerable).
  for (const mix of mixins) {
    for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(mix))) {
      if (k in NamuObservatorijaPanel.prototype) throw new Error(`Observatorija: method ${k} defined twice`);
      Object.defineProperty(NamuObservatorijaPanel.prototype, k, { ...d, enumerable: false });
    }
  }
})();

// When the panel is registered again (after an update), HA throws the element away and creates a new one.
// Unsaved edits move over to it; they also keep the page from reloading, see panel/update.js.
const UNSAVED = ['_editing', '_draft', '_draftBase', '_planDraft', '_import', '_touched'];
let left = null;

class NamuObservatorijaPanel extends HTMLElement {
  constructor() {
    super();
    this._view = (location.hash || '').slice(1) || 'overview';
    this._histCache = new Map();
    this._pCache = new Map();
    this._editing = false;
    this._reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const t of ['pointerdown', 'keydown']) this.addEventListener(t, () => { this._touched = Date.now(); }, { passive: true });
    // If the element was created before it was defined, properties HA set on it then are own
    // properties that hide the setters below; take them and set them again through the setters.
    for (const k of ['panel', 'narrow', 'route', 'hass']) {
      if (Object.prototype.hasOwnProperty.call(this, k)) { const v = this[k]; delete this[k]; this[k] = v; }
    }
  }

  set hass(h) {
    const first = !this._hass;
    this._real = h;
    this._hass = this._withWanted(h);
    if (first) this._boot();
    else this._schedule();
  }
  get hass() { return this._hass; }
  set narrow(n) { this._narrow = n; }
  set panel(p) { this._panel = p; }
  set route(r) { this._route = r; }

  async _boot() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    try { await READY; } catch (e) {
      console.error('Observatorija: could not load the panel modules', e);
      this.shadowRoot.innerHTML = `<div style="padding:24px">Nepavyko įkelti Observatorijos (${String(e?.message || e).replace(/[<>&]/g, '')}). Perkrauk puslapį.</div>`;
      return;
    }
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="empty" style="height:100vh;border:0">Kraunama…</div>`;
    await this._loadLayout();
    this._render();
    this._start();
  }

  /**
   * Before v0.10.0 the defaults were one particular house. If this HA is that house and the
   * stored layout has not been migrated yet, fill it from those old defaults and save it once.
   */
  async _migrateLegacy(stored) {
    if (stored?.layout_migrated) return stored;
    let legacy;
    try { legacy = await import(`./legacy-defaults.js?v=${VERSION}`); } catch { return stored; }
    if (!legacy.looksLikeLegacyHouse(this._hass.states)) return stored;
    const migrated = { ...legacy.legacyMerge(stored), layout_migrated: true };
    if (this._hass.user?.is_admin) {
      try { await this._hass.callWS({ type: `${WS}/config/save`, config: migrated }); } catch (e) { console.warn('Observatorija: could not save the migrated layout', e); }
    }
    return migrated;
  }

  _start() {
    if (this._timer) return;
    this._timer = setInterval(() => { if (!document.hidden) { this._clock(); this._checkVersion(); } }, 1000);
    this._chartTimer = setInterval(() => { if (!document.hidden) this._drawCharts(true); }, 300000);
    window.addEventListener('hashchange', this._onHash = () => {
      const v = location.hash.slice(1);
      if (VIEWS.some(([k]) => k === v) && v !== this._view) { this._view = v; this._render(); }
    });
  }

  disconnectedCallback() {
    left = { at: Date.now(), state: Object.fromEntries(UNSAVED.map((k) => [k, this[k]])) };
    clearInterval(this._timer); clearInterval(this._chartTimer); clearTimeout(this._retryTimer); this._timer = null;
    if (this._onHash) window.removeEventListener('hashchange', this._onHash);
  }
  connectedCallback() {
    // Only a replacement: coming back to the panel later starts clean, as before.
    if (left && !this.config && Date.now() - left.at < 2000) Object.assign(this, left.state);
    left = null;
    READY.then(() => ensureDocAssets(), () => {});
    if (this.config) { this._start(); this._render(); if (this._loadError) this._retryLoad(); }
  }

  /* --------------------------------------------------------- state utils */
  _st(id) { return id ? this._hass.states[id] : undefined; }
  _num(id) { const s = this._st(id); if (!s) return NaN; const v = parseFloat(s.state); return Number.isFinite(v) ? v : NaN; }
  _unit(id) { return this._st(id)?.attributes?.unit_of_measurement || ''; }
  _name(id) { return this._st(id)?.attributes?.friendly_name || id; }
  _slot(k) { return this.config.slots[k] || ''; }
  _on(id) { return this._st(id)?.state === 'on'; }
  _text(id) {
    const s = this._st(id);
    if (!s) return '—';
    const st = s.state;
    if (st === 'unavailable') return 'nepasiekiama';
    if (st === 'unknown') return '—';
    const dc = s.attributes.device_class;
    if (id.startsWith('binary_sensor.')) {
      if (dc === 'running') return st === 'on' ? 'veikia' : 'stovi';
      if (dc === 'motion' || dc === 'occupancy') return st === 'on' ? 'judesys' : 'ramu';
      if (dc === 'door' || dc === 'window' || dc === 'opening') return st === 'on' ? 'atidaryta' : 'uždaryta';
      return st === 'on' ? 'įjungta' : 'išjungta';
    }
    const map = { on: 'įjungta', off: 'išjungta', docked: 'stotelėje', cleaning: 'valo', returning: 'grįžta', idle: 'laukia', playing: 'groja', paused: 'pristabdyta', standby: 'budi', heat: 'šildymas', heating: 'šildo', cool: 'vėsinimas', auto: 'automatinis', ready: 'pasiruošęs', inactive: 'neaktyvi', recording: 'įrašo', streaming: 'transliuoja', closed: 'uždaryta', open: 'atidaryta', running: 'veikia', stopped: 'sustabdyta', online: 'prisijungęs', offline: 'neprisijungęs', efficient: 'taupus', efficient_with_min_comfort: 'taupus su min. komfortu', comfort: 'komfortas', eco: 'ekonomiškas', home: 'namie', not_home: 'išvykęs' };
    return map[st] ?? st;
  }
  /** Power-ish values: entity value converted to W. */
  _watts(id) { const v = this._num(id); const u = this._unit(id); return u === 'kW' ? v * 1000 : v; }
  _calc() {
    const c = {};
    const sp = this._watts(this._slot('solar_power'));
    const gp = this._watts(this._slot('grid_power'));
    let hp = this._watts(this._slot('home_power'));
    if (!this._slot('home_power') && Number.isFinite(gp)) hp = (Number.isFinite(sp) ? sp : 0) + gp;
    c.solar = sp; c.grid = gp; c.home = hp;
    let lightsOn = 0, lightsTotal = 0, lightW = 0;
    c.roomOn = this.config.rooms.map((r) => {
      let on = 0;
      for (const l of r.lights || []) { const ids = ents(l).filter((e) => this._st(e)); if (ids.length) { lightsTotal++; if (ids.some((e) => this._on(e))) { on++; lightsOn++; } } }
      for (const p of r.power || []) { const w = this._watts(p); if (Number.isFinite(w)) lightW += w; }
      return on;
    });
    c.lightsOn = lightsOn; c.lightsTotal = lightsTotal; c.lightW = lightW;
    return c;
  }

  /* -------------------------------------------------------------- render */
  _schedule() {
    if (this._pending) return;
    this._pending = setTimeout(() => { this._pending = null; this._refresh(); }, 400);
  }

  _render() {
    const v = this._view;
    const admin = this._hass.user?.is_admin;
    const title = v === 'overview' ? this.config.title : TITLES[v];
    const sub = v === 'overview' ? this.config.subtitle : { heating: 'Temperatūros, kompresorius ir efektyvumas vienoje laiko juostoje.', ventilation: 'Rekuperatorius: kiek oro įeina, kiek išeina ir kokios temperatūros.', rooms: 'Šviesos, galia ir klimatas pagal kambarį. Bakstelėk – įjungsi, palaikyk – daugiau.', plan: 'Bakstelėk šviestuvą – įjungsi, palaikyk – spalva ir ryškumas. Redaguoti – baldai, šviesos, sensoriai.', history: 'Bet kurio sensoriaus istorija.', settings: 'Pasirink, kurie sensoriai kur rodomi. Pakeitimai saugomi Home Assistant.' }[v];
    this.shadowRoot.innerHTML = `<style>${CSS}</style>
<div class="wrap ${this._editing ? 'editing' : ''}">
 <aside>
  <div class="brand"><i class="pulse" id="conn"></i>Observatorija</div>
  <nav aria-label="Skydelis">${VIEWS.map(([k, ic, l]) => (k === 'settings' && !admin) ? '' : `${k === 'labs' ? '<i class="navgap" aria-hidden="true"></i>' : ''}<button data-view="${k}" ${k === v ? 'aria-current="page"' : ''}>${customElements.get('ha-icon') ? `<ha-icon icon="${MDI[k]}"></ha-icon>` : `<b class="ic">${ic}</b>`}<span>${l}</span></button>`).join('')}</nav>
 </aside>
 <main>
  <header><div class="ht"><button class="menu" id="menu" aria-label="Meniu">${this._ic('mdi:menu', '☰')}</button><h1>${esc(title)}</h1></div>
   <div class="mode"><span id="clock"></span><button id="bell" class="icon-btn bell" title="Pranešimai" aria-label="Pranešimai">${this._ic('mdi:bell-outline', '◔')}<i id="bellN" hidden></i></button>${admin && v !== 'settings' ? `<button id="editBtn" class="icon-btn ${this._editing ? 'on' : ''}" title="${this._editing ? 'Baigti redaguoti' : 'Redaguoti'}" aria-label="Redaguoti">${this._editIc()}</button>` : ''}</div></header>
  ${this._loadError ? `<div class="card" style="border-color:#ffb38a;margin-bottom:20px">Nepavyko nuskaityti išsaugotos konfigūracijos (${esc(this._loadError)}). Bandoma iš naujo. Tavo išdėstymas nepakeistas.</div>` : ''}
  <section id="view">${this['_v_' + v] ? this['_v_' + v]() : ''}</section>
  <footer><span id="footTime"></span><span>v${VERSION}</span></footer>
 </main>
 <aside class="notes ${this._notesOpen ? 'open' : ''}" id="notes" aria-label="Pranešimai"><div class="nh"><h2>Pranešimai</h2><span id="notesCount"></span><button class="icon-btn nclose" id="notesClose" aria-label="Uždaryti">${this._ic('mdi:close', '✕')}</button></div><div id="notesList"></div></aside>
 <div class="nscrim" id="nscrim"></div>
</div>
<nav class="bnav" aria-label="Skydelis">${['overview', 'energy', 'rooms', 'security', 'plan'].map((k) => { const x = VIEWS.find((q) => q[0] === k); return `<button data-view="${k}" ${k === v ? 'aria-current="page"' : ''}><i class="bi">${customElements.get('ha-icon') ? `<ha-icon icon="${MDI[k]}"></ha-icon>` : `<b class="ic">${x[1]}</b>`}</i><span>${x[2]}</span></button>`; }).join('')}<button id="bmore" class="${['overview', 'energy', 'rooms', 'security', 'plan'].includes(v) ? '' : 'cur'}"><i class="bi">${customElements.get('ha-icon') ? '<ha-icon icon="mdi:dots-grid"></ha-icon>' : '<b class="ic">⋯</b>'}</i><span>Daugiau</span></button></nav>
<div class="bsheet" id="bsheet" hidden><div class="bscrim" id="bscrim"></div><div class="bpanel"><i class="grab"></i>${VIEWS.filter(([k]) => !['overview', 'energy', 'rooms', 'security', 'plan'].includes(k) && (k !== 'settings' || admin)).map(([k, ic, l]) => `<button data-view="${k}" ${k === v ? 'aria-current="page"' : ''}><i class="bi">${customElements.get('ha-icon') ? `<ha-icon icon="${MDI[k]}"></ha-icon>` : `<b class="ic">${ic}</b>`}</i><span>${l}</span></button>`).join('')}</div></div>
<div class="toasts" id="toasts"></div>
<div class="sky" id="sky" aria-hidden="true"><i class="glow"></i><i class="stars s1"></i><i class="stars s2"></i></div>`;
    this._wire();
    this._clock();
    this._refresh(true);
    this._drawCharts(false);
    this._fillPeriod();
  }

  _swapView() {
    const root = this.shadowRoot, v = this._view;
    const h1 = root.querySelector('header h1');
    if (h1) h1.textContent = v === 'overview' ? this.config.title : TITLES[v];
    root.querySelectorAll('[data-view]').forEach((b) => { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    root.getElementById('bmore')?.classList.toggle('cur', !['overview', 'energy', 'rooms', 'security', 'plan'].includes(v));
    this._openSheet(false);
    const sec = root.getElementById('view');
    sec.innerHTML = this['_v_' + v] ? this['_v_' + v]() : '';
    this._wireView(sec);
    this._refresh(true);
    this._drawCharts(false);
    this._fillPeriod();
  }

  /** Wiring of everything inside #view (used after swapping only the content). */
  _wireView(sec) {
    sec.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => this._go(b.dataset.go));
    sec.querySelectorAll('[data-edit]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); this._focusField = b.dataset.edit; this._go('settings'); });
    sec.querySelectorAll('[data-more]').forEach((el) => el.addEventListener('click', () => this._more(el.dataset.more)));
    sec.querySelectorAll('[data-toggle]').forEach((el) => this._press(el, () => this._toggle(el.dataset.toggle), () => this._more(el.dataset.toggle.split(',')[0])));
    sec.querySelectorAll('[data-roomoff]').forEach((b) => b.onclick = () => {
      const r = this.config.rooms[+b.dataset.roomoff];
      const ids = (r.lights || []).flatMap(ents).filter((l) => this._on(l));
      this._switch(ids, false);
    });
    sec.querySelectorAll('select[data-range]').forEach((x) => x.onchange = () => this._drawCharts(false));
    if (this._view === 'plan') this._mountPlan();
    if (this._view === 'history') this._wireHistory();
    if (this._view === 'labs') this._wireLabs();
    if (this._view === 'security') this._wireSecurity();
    this._wirePeriod();
    this._wireControls();
  }

  _wire() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => { this._go(b.dataset.view); });
    const sheet = root.getElementById('bsheet');
    const scrim = root.getElementById('bscrim');
    this._sheetReset = swipeAway(sheet.querySelector('.bpanel'), {
      area: sheet,
      isOpen: () => sheet.classList.contains('open'),
      onProgress: (p) => { scrim.style.transition = p === undefined ? '' : 'none'; scrim.style.opacity = p === undefined ? '' : 1 - p; },
      onGrab: () => clearTimeout(this._sheetTimer),
      onStay: () => sheet.classList.add('open'),
      onClose: () => { sheet.classList.remove('open'); sheet.hidden = true; },
    });
    root.getElementById('bmore')?.addEventListener('click', () => this._openSheet(!sheet.classList.contains('open')));
    scrim.addEventListener('click', () => this._openSheet(false));
    root.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => this._go(b.dataset.go));
    const menu = root.getElementById('menu');
    if (menu) menu.onclick = () => this.dispatchEvent(new Event('hass-toggle-menu', { bubbles: true, composed: true }));
    const eb = root.getElementById('editBtn');
    if (eb) eb.onclick = () => {
      const on = this._editing = !this._editing;
      root.querySelector('.wrap').classList.toggle('editing', on);
      eb.classList.toggle('on', on); eb.title = on ? 'Baigti redaguoti' : 'Redaguoti'; eb.innerHTML = this._editIc();
      // the pencils are always there, hidden by CSS; only the floor plan is built differently for editing
      if (this._view === 'plan') { root.getElementById('view').classList.add('vswap'); this._swapView(); }
    };
    root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); this._focusField = b.dataset.edit; this._go('settings'); });
    root.querySelectorAll('[data-more]').forEach((el) => el.addEventListener('click', () => this._more(el.dataset.more)));
    root.querySelectorAll('[data-toggle]').forEach((el) => this._press(el, () => this._toggle(el.dataset.toggle), () => this._more(el.dataset.toggle.split(',')[0])));
    root.querySelectorAll('[data-roomoff]').forEach((b) => b.onclick = () => {
      const r = this.config.rooms[+b.dataset.roomoff];
      const ids = (r.lights || []).flatMap(ents).filter((l) => this._on(l));
      this._switch(ids, false);
    });
    root.querySelectorAll('select[data-range]').forEach((s) => s.onchange = () => this._drawCharts(false));
    if (this._view === 'settings') this._wireSettings();
    if (this._view === 'plan') this._mountPlan();
    if (this._view === 'history') this._wireHistory();
    if (this._view === 'labs') this._wireLabs();
    if (this._view === 'security') this._wireSecurity();
    this._wirePeriod();
    this._wireNotes();
    this._wireControls();
  }

  /** Open or close the phone's "Daugiau" sheet; it can turn back halfway. */
  _openSheet(on) {
    const sheet = this.shadowRoot.getElementById('bsheet');
    if (!sheet || (!on && sheet.hidden)) return;
    clearTimeout(this._sheetTimer);
    sheet.hidden = false;
    void sheet.offsetWidth; // start from the closed position, not from display:none
    this._sheetReset?.();
    sheet.classList.toggle('open', on);
    if (!on) this._sheetTimer = setTimeout(() => { sheet.hidden = true; }, 350);
  }

  _go(v) {
    if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
    const order = VIEWS.map((x) => x[0]), dir = order.indexOf(v) >= order.indexOf(this._view) ? 1 : -1;
    // Only the content slides in. A document-level view transition snapshots the whole HA window, and on phones the
    // browser bar resizing between the two snapshots made the entire dashboard jump up and down.
    const same = this._view === v, prev = this._view;
    this._toTop();
    this._view = v;
    // keep the shell (styles, sky, menus, icons) and swap only the content – rebuilding it all made the whole UI blink
    if (!same && this.shadowRoot.getElementById('view') && prev !== 'settings' && v !== 'settings') this._swapView(); else this._render();
    const sec = this.shadowRoot.getElementById('view');
    if (sec && !same) sec.classList.add('vswap');
    if (sec && !same && !matchMedia('(prefers-reduced-motion: reduce)').matches) { sec.style.setProperty('--dir', dir); sec.classList.add('enter'); sec.addEventListener('animationend', () => sec.classList.remove('enter'), { once: true }); }
  }
  _more(id) { if (!id) return; this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true })); }
  _toggle(idList) {
    const ids = String(idList).split(',').filter((e) => this._st(e));
    if (!ids.length) return;
    // a group goes to one state: any on → all off, otherwise all on
    const anyOn = ids.some((e) => this._on(e));
    this._switch(ids, !anyOn);
  }
  /** Turn entities on or off, and show it right away instead of waiting for Home Assistant to confirm. */
  _switch(ids, on) {
    if (!ids.length) return;
    const state = on ? 'on' : 'off', want = { state, until: Date.now() + 4000 };
    this._wanted ||= new Map();
    for (const id of ids) {
      const base = this._real.states[id];
      if (['on', 'off'].includes(base?.state)) this._wanted.set(id, { want, base });
    }
    const show = () => { this._hass = this._withWanted(this._real); this._refresh(); };
    const undo = () => { for (const id of ids) if (this._wanted.get(id)?.want === want) this._wanted.delete(id); show(); };
    const lights = ids.filter((e) => e.startsWith('light.')), other = ids.filter((e) => !e.startsWith('light.'));
    const call = (domain, list) => { if (list.length) Promise.resolve(this._hass.callService(domain, on ? 'turn_on' : 'turn_off', { entity_id: list })).catch(undo); };
    call('light', lights); call('homeassistant', other);
    show();
    // never confirmed: go back to what Home Assistant says
    setTimeout(undo, 4000);
  }
  /** hass with the states the user has just asked for on top, until Home Assistant reports them itself. */
  _withWanted(h) {
    if (!this._wanted?.size) return h;
    const states = { ...h.states };
    for (const [id, { want, base }] of this._wanted) {
      const real = h.states[id];
      if (!real || Date.now() >= want.until || (real !== base && real.state === want.state)) this._wanted.delete(id);
      else states[id] = { ...real, state: want.state };
    }
    return { ...h, states };
  }
  /** Tap = action, long press (500 ms) = more-info. */
  _press(el, tap, hold) {
    let t, held = false;
    const start = () => { held = false; t = setTimeout(() => { held = true; hold(); }, 500); };
    const end = () => clearTimeout(t);
    el.addEventListener('pointerdown', start); el.addEventListener('pointerup', end); el.addEventListener('pointerleave', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', (e) => { e.preventDefault(); if (!held) tap(); });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); });
  }
  _clock() {
    const c = this.shadowRoot?.getElementById('clock');
    if (c) { const t = `${ltD(Date.now(), 'wday')} · ${hhmm(new Date())}`; if (c.textContent !== t) c.textContent = t; }
    const conn = this.shadowRoot?.getElementById('conn');
    if (conn) conn.classList.toggle('bad', this._hass.connected === false);
    this._tickNotes();
    this._sky();
    if (this._view === 'security' && !document.hidden) { this._camTick = (this._camTick || 0) + 1; if (this._camTick % 3 === 0) this._camImages(); }
  }

  /* ------------------------------------------------- reusable fragments */
  _edit(key) { return `<button class="edit" data-edit="${esc(key)}" title="Keisti sensorių">${this._ic('mdi:pencil-outline', '✎')}</button>`; }
  _editIc() { return this._editing ? this._ic('mdi:check', '✓') : this._ic('mdi:pencil-outline', '✎'); }
  _bind(id, cls = 'reading') { return `<div class="${cls}" data-ent="${esc(id)}"><b>—</b><small></small></div>`; }
  _stat(label, slotKey, color = 'sage', note = '', d = '') {
    const id = this._slot(slotKey);
    return `<article class="card c-${color} ${d}" ${id ? `data-more="${esc(id)}" style="cursor:pointer"` : ''}>${this._edit('slots.' + slotKey)}<div class="label">${esc(label)}</div>${id ? this._bind(id) : '<div class="reading" style="color:var(--muted)">—</div>'}<p class="note" style="margin:0;font-size:10px">${note || (id ? '' : 'Sensorius nepasirinktas')}</p></article>`;
  }

  /** A card telling a fresh install what to set up, shown while none of the view's slots are picked. */
  _setupHint(re, text) {
    if (Object.entries(this.config.slots || {}).some(([k, v]) => re.test(k) && v)) return '';
    return `<article class="card setup-hint" style="padding:16px 20px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><span style="font-size:14px;color:var(--text)">${esc(text)}</span><button class="primary" data-go="settings">Atidaryti nustatymus</button></article>`;
  }

  /* --------------------------------------------------- live value update */
  _refresh(initial = false) {
    const root = this.shadowRoot;
    if (!root || !this.config) return;
    const c = this._calc();
    const fpEl = root.querySelector('observatorija-floorplan');
    if (fpEl && !initial) fpEl.hass = this._hass;
    // entity-bound values
    root.querySelectorAll('[data-ent]').forEach((el) => {
      const id = el.dataset.ent;
      const v = this._num(id);
      if (Number.isFinite(v)) this._tween(el, v, this._unit(id), !!el.dataset.plain);
      else this._setText(el, id ? this._text(id) : '—', !!el.dataset.plain);
    });
    const calcs = { solar: [c.solar, 'W'], home: [c.home, 'W'], gridAbs: [Math.abs(c.grid), 'W'], lightW: [c.lightW, 'W'] };
    root.querySelectorAll('[data-calc]').forEach((el) => { if (el.dataset.fb) return; const [v, u] = calcs[el.dataset.calc] || [NaN, '']; if (Number.isFinite(v)) this._tween(el, v, u, false); else this._setText(el, '—', false); });
    const set = (id, t) => { const el = root.getElementById(id); if (el) el.textContent = t; };
    const fv = (v, u) => { const f = fmtVal(v, u); return f.n + (f.u ? ' ' + f.u : ''); };

    if (this._view === 'overview') this._refreshOverview(c, set, fv);
    if (this._view === 'heating') this._refreshHeating(set);
    if (this._view === 'ventilation') this._refreshVent(set);
    if (this._view === 'labs') this._refreshLabs();
    if (this._view === 'security') this._refreshSecurity();
    this._refreshControls();
    this._renderNotes();
    // rooms + chips (any view that has them)
    root.querySelectorAll('[data-light]').forEach((el) => {
      const sts = el.dataset.light.split(',').map((e) => this._st(e)).filter(Boolean);
      const s = sts.find((x) => x.state === 'on') || sts[0];
      const on = s?.state === 'on';
      el.classList.toggle('on', on);
      el.classList.toggle('na', !s || sts.every((x) => x.state === 'unavailable'));
      const rgb = s?.attributes?.rgb_color;
      el.style.setProperty('--lc', rgb ? `rgb(${rgb.join(',')})` : '#e2b877');
      el.querySelector('i').style.opacity = on ? 0.45 + 0.55 * ((s.attributes.brightness ?? 255) / 255) : 1;
    });
    root.querySelectorAll('[data-xs]').forEach((el) => { el.textContent = this._text(el.dataset.xs); el.parentElement.classList.toggle('na', !this._st(el.dataset.xs) || this._st(el.dataset.xs).state === 'unavailable'); });
    this._refreshScenes(root);
    root.querySelectorAll('[data-roomcount]').forEach((el) => { const r = this.config.rooms[+el.dataset.roomcount]; el.textContent = `${c.roomOn[+el.dataset.roomcount]}/${(r.lights || []).length}`; });
    root.querySelectorAll('[data-roompower]').forEach((el) => {
      const r = this.config.rooms[+el.dataset.roompower];
      const ws = (r.power || []).map((p) => this._watts(p)).filter(Number.isFinite);
      el.textContent = ws.length ? fv(ws.reduce((a, b) => a + b, 0), 'W') : '—';
    });
    root.querySelectorAll('[data-motion]').forEach((el) => { const on = this._on(el.dataset.motion); el.classList.toggle('motion', on); el.querySelector('b').textContent = on ? 'aptiktas' : 'nėra'; });
    const boost = root.getElementById('boostChip');
    if (boost) { const on = this._on(this._slot('hrv_boost')); boost.classList.toggle('on', on); boost.querySelector('span').textContent = on ? 'įjungtas' : 'išjungtas'; }
    set('footTime', 'Atnaujinta ' + new Date().toLocaleTimeString('lt-LT'));
  }

  _setText(el, t, plain) {
    el._v = undefined;
    if (plain) { el.textContent = t; return; }
    let b = el.querySelector(':scope > b'), s = el.querySelector(':scope > small');
    if (!b) { el.innerHTML = '<b></b><small></small>'; b = el.firstChild; s = el.lastChild; }
    b.textContent = t; s.textContent = '';
  }

  /** Animate a number from its previous value to the new one. */
  _tween(el, to, unit, plain) {
    const paint = (v) => {
      const f = fmtVal(v, unit);
      if (plain) { el.textContent = f.n + (f.u ? ' ' + f.u : ''); return; }
      let b = el.querySelector(':scope > b'), s = el.querySelector(':scope > small');
      if (!b) { el.innerHTML = '<b></b><small></small>'; b = el.firstChild; s = el.lastChild; }
      b.textContent = f.n; s.textContent = f.u;
    };
    const from = el._v;
    el._v = to;
    if (from === undefined || this._reduced || from === to) { paint(to); return; }
    cancelAnimationFrame(el._raf);
    const t0 = performance.now(), dur = 500;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); paint(from + (to - from) * e); if (k < 1) el._raf = requestAnimationFrame(step); };
    el._raf = requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------- periods */
  get _period() {
    if (!this.__period) { try { this.__period = localStorage.getItem('observatorija-period') || 'today'; } catch { this.__period = 'today'; } }
    return this.__period;
  }
  set _period(v) { this.__period = v; try { localStorage.setItem('observatorija-period', v); } catch { /* private mode */ } }

  /** Scroll back to the top on page change – the panel, HA's scroller or the window, whichever scrolls. */
  _toTop() {
    let n = this;
    while (n) { if (n.scrollTop > 0) n.scrollTop = 0; n = n.parentNode || n.host; if (n === document) break; }
    if (window.scrollY) window.scrollTo({ top: 0 });
  }

  /* -------------------------------------------------------------- icons */
  _ic(mdi, fb = '•') { return customElements.get('ha-icon') ? `<ha-icon icon="${esc(mdi)}"></ha-icon>` : `<span class="gl">${esc(fb)}</span>`; }

  /** Call "domain.service" (or the domain's default) for an entity. */
  _call(svc, entity, data = {}) {
    const [d, sv] = svc.includes('.') ? svc.split('.') : [entity.split('.')[0], svc];
    return this._hass.callService(d, sv, { entity_id: entity, ...data });
  }
  /** Default action for an entity: press buttons, run scripts, toggle switches, start/dock vacuums. */
  _act(entity) {
    const st = this._st(entity); if (!st) return;
    const dom = entity.split('.')[0];
    if (dom === 'input_button' || dom === 'button') return this._call('press', entity);
    if (dom === 'script' || dom === 'scene') return this._call('turn_on', entity);
    if (dom === 'vacuum') return this._call(['cleaning', 'returning'].includes(st.state) ? 'return_to_base' : 'start', entity);
    if (dom === 'cover') return this._call('toggle', entity);
    if (dom === 'lock') return this._call(st.state === 'locked' ? 'unlock' : 'lock', entity);
    if (['switch', 'light', 'input_boolean', 'fan', 'automation'].includes(dom)) return this._call('toggle', entity);
    this._more(entity);
  }
  /** Two-step confirm on a button: first tap arms ("Tikrai?"), second runs. */
  _confirm(btn, run, label) {
    if (!btn.classList.contains('armed')) {
      btn.classList.add('armed');
      const t = btn.querySelector('.cl') || btn; btn._old = t.textContent; t.textContent = label || 'Tikrai?'; this._blurSwap(t);
      clearTimeout(btn._t); btn._t = setTimeout(() => { btn.classList.remove('armed'); t.textContent = btn._old; this._blurSwap(t); }, 3500);
      return;
    }
    clearTimeout(btn._t); btn.classList.remove('armed'); const t = btn.querySelector('.cl') || btn; t.textContent = btn._old; run();
  }

  /** Text swap bridged with a short blur so it reads as one label changing, not two swapping. */
  _blurSwap(el) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate?.([{ filter: 'blur(2px)', opacity: 0.6 }, { filter: 'blur(0)', opacity: 1 }], { duration: 150, easing: 'ease' });
  }
}

if (!customElements.get('namu-observatorija-panel')) customElements.define('namu-observatorija-panel', NamuObservatorijaPanel);

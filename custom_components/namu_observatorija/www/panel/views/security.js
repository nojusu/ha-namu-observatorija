/* Namų observatorija – Security (Apsauga): alarm, garage, cameras and detections.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { esc, pl, relT } = await import(`../util.js${Q}`);

export default {
  /* ------------------------------------------------------------- security */
  _cameras() {
    const S = this._hass.states;
    const list = (this.config.security?.cameras || []).length ? this.config.security.cameras.map((c) => (typeof c === 'string' ? { entity: c } : c)) : Object.keys(S).filter((k) => k.startsWith('camera.')).sort().map((entity) => ({ entity }));
    return list.filter((c) => S[c.entity]).map((c) => {
      const o = c.entity.slice(7);
      const has = (x) => (S[x] ? x : '');
      return { ...c, name: c.name || this._name(c.entity), obj: o, person: has(`binary_sensor.${o}_person_occupancy`), car: has(`binary_sensor.${o}_car_occupancy`), dog: has(`binary_sensor.${o}_dog_occupancy`), detect: has(`switch.${o}_detect`), rec: has(`switch.${o}_recordings`), count: has(`sensor.${o}_all_active_count`) };
    });
  },

  _v_security() {
    const s = (k) => this._slot(k), al = this._st(s('sec_alarm'));
    const cams = this._cameras();
    this._cams = cams;
    const feat = al?.attributes?.supported_features || 0;
    const arm = [['arm_away', 'Išvykstu', 'mdi:shield-lock', 2], ['arm_home', 'Namie', 'mdi:shield-home', 1], ['arm_night', 'Naktis', 'mdi:shield-moon', 4]].filter((a) => feat & a[3]);
    const tile = (id, label, icon, confirm) => (this._st(id) ? `<button class="sectile" data-sectile="${esc(id)}" ${confirm ? `data-confirm="${confirm === 'more' ? 'more' : '1'}"` : ''}><span class="qi">${this._ic(icon, '●')}</span><span class="ql"><b class="cl">${esc(label)}</b><small data-xs="${esc(id)}"></small></span></button>` : '');
    return `
<div class="secgrid">
 ${al ? `<article class="card alarm d1" id="alarmCard" data-state="${esc(al.state)}">${this._edit('slots.sec_alarm')}
  <div class="ashield"><svg viewBox="0 0 140 140"><circle class="aring a1" cx="70" cy="70" r="60"/><circle class="aring a2" cx="70" cy="70" r="60"/><path class="ash" d="M70 26 L104 40 V66 C104 90 89 106 70 114 C51 106 36 90 36 66 V40Z"/><path class="alock" d="M58 68 h24 v18 h-24z M62 68 v-6 a8 8 0 0 1 16 0 v6" /></svg><svg class="ashf" viewBox="0 0 140 140" aria-hidden="true"><path d="M70 26 L104 40 V66 C104 90 89 106 70 114 C51 106 36 90 36 66 V40Z"/></svg></div>
  <div class="ainfo"><div class="label">Signalizacija</div><h2 id="aState">—</h2><small id="aSince"></small>
   <div class="aact">${arm.map(([svc, l, ic]) => `<button data-arm="${svc}">${this._ic(ic, '◆')}<span>${l}</span></button>`).join('')}<button data-arm="disarm" class="dis">${this._ic('mdi:shield-off-outline', '◇')}<span>Išjungti</span></button></div>
   <div class="keypad" id="keypad" hidden><div class="kpd"><span id="kpTitle">Įvesk kodą</span><b id="kpDots"></b></div><div class="kpg">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="x" class="kx" aria-label="Trinti">${this._ic('mdi:backspace-outline', '⌫')}</button><button data-k="0">0</button><button data-k="ok" class="kok">OK</button></div></div>
  </div></article>` : `<article class="card alarm"><div class="empty">Signalizacija nepasirinkta. Ją nurodysi Nustatymai → Apsauga.</div></article>`}
 <div class="sectiles">
  ${tile(s('sec_garage'), 'Garažo vartai', 'mdi:garage-variant', 'more')}
  ${(this.config.security?.power || []).map((id) => tile(id, this._name(id), 'mdi:power-socket-eu', true)).join('')}
 </div>
</div>
<div class="sumhead"><h2>Kameros</h2><span id="camSum"></span></div>
<div class="cams">${cams.map((c, i) => `<article class="card cam d${(i % 6) + 1}" data-camcard="${i}">
 <div class="camimg" data-more="${esc(c.entity)}"><img data-camimg="${esc(c.entity)}" alt="${esc(c.name)}"><span class="live" data-camlive="${i}"><i></i>Gyvai</span><div class="camtags" data-camtags="${i}"></div><div class="camname">${esc(c.name)}</div></div>
 <div class="camfoot">${c.detect ? `<button class="chip mini-chip" data-toggle="${esc(c.detect)}" data-light="${esc(c.detect)}"><i></i><span>Aptikimas</span></button>` : ''}${c.rec ? `<button class="chip mini-chip" data-toggle="${esc(c.rec)}" data-light="${esc(c.rec)}"><i></i><span>Įrašymas</span></button>` : ''}<span class="camlast" data-camlast="${i}"></span></div></article>`).join('') || '<div class="empty">Kamerų nerasta.</div>'}</div>
<div class="sumhead"><h2>Paskutiniai aptikimai</h2><span id="snapSum"></span></div>
<div class="snaps" id="snaps"></div>`;
  },

  _wireSecurity() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-sectile]').forEach((b) => b.onclick = () => { const id = b.dataset.sectile; if (b.dataset.confirm === 'more') this._more(id); else if (b.dataset.confirm) this._confirm(b, () => this._act(id)); else this._act(id); });
    const al = this._slot('sec_alarm'), kp = root.getElementById('keypad');
    let pending = null, code = '';
    const dots = () => { root.getElementById('kpDots').textContent = '•'.repeat(code.length) || ' '; };
    const run = (svc, c) => this._hass.callService('alarm_control_panel', svc, { entity_id: al, ...(c ? { code: c } : {}) });
    const fail = (e) => { root.getElementById('aSince').textContent = 'Nepavyko: ' + (e.message || e.code); };
    const unsel = () => root.querySelectorAll('[data-arm]').forEach((x) => x.classList.remove('sel'));
    const hideKp = () => { kp.classList.add('out'); setTimeout(() => { kp.hidden = true; kp.classList.remove('out'); }, 150); };
    // wrong code: the dots shake like an iOS passcode field, then clear for a new try
    const shake = () => {
      const d = root.getElementById('kpDots'); d.classList.add('bad');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.77,0,.175,1)' });
      setTimeout(() => d.classList.remove('bad'), 600);
    };
    root.querySelectorAll('[data-arm]').forEach((b) => b.onclick = () => {
      const st = this._st(al), svc = b.dataset.arm, a = st?.attributes || {};
      const needs = a.code_format && (svc === 'disarm' || a.code_arm_required !== false);
      if (!needs) { run(svc).catch(fail); return; }
      pending = svc; code = ''; dots(); kp.classList.remove('out'); kp.hidden = false;
      root.getElementById('kpTitle').textContent = svc === 'disarm' ? 'Kodas išjungimui' : 'Kodas įjungimui';
      root.querySelectorAll('[data-arm]').forEach((x) => x.classList.toggle('sel', x === b));
    });
    kp?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k === 'x') { if (code) code = code.slice(0, -1); else { hideKp(); pending = null; unsel(); } }
      else if (k === 'ok') {
        if (pending && code) {
          const svc = pending, c = code;
          run(svc, c).then(() => { hideKp(); pending = null; unsel(); }).catch((e) => { fail(e); shake(); });
          code = '';
        }
      }
      else if (code.length < 12) code += k;
      dots();
    });
    this._camImages();
  },

  _camImages() {
    const root = this.shadowRoot;
    root.querySelectorAll('img[data-camimg]').forEach((img) => {
      const st = this._st(img.dataset.camimg); const pic = st?.attributes?.entity_picture;
      if (!pic || img._loading) return;
      img._loading = true;
      const pre = new Image();
      pre.onload = () => { img.src = pre.src; img._loading = false; img.classList.add('ok'); };
      pre.onerror = () => { img._loading = false; img.classList.remove('ok'); };
      pre.src = pic + (pic.includes('?') ? '&' : '?') + '_=' + Date.now();
    });
  },

  _refreshSecurity() {
    const root = this.shadowRoot, S = this._hass.states;
    const al = this._st(this._slot('sec_alarm'));
    const card = root.getElementById('alarmCard');
    if (al && card) {
      const L = { disarmed: 'Išjungta', armed_away: 'Saugoma', armed_home: 'Saugoma', armed_night: 'Saugoma', armed_vacation: 'Saugoma', armed_custom_bypass: 'Saugoma', arming: 'Įjungiama…', disarming: 'Išjungiama…', pending: 'Laukia kodo…', triggered: 'SUVEIKĖ!', unavailable: 'Nepasiekiama' };
      card.dataset.state = al.state;
      root.getElementById('aState').textContent = L[al.state] || al.state;
      root.getElementById('aSince').textContent = (al.state.startsWith('armed') ? 'įjungta ' : al.state === 'disarmed' ? 'išjungta ' : '') + relT(Date.parse(al.last_changed));
      root.querySelectorAll('[data-arm]').forEach((b) => b.classList.toggle('cur', b.dataset.arm.replace('arm_', 'armed_') === al.state || (b.dataset.arm === 'disarm' && al.state === 'disarmed')));
    }
    root.querySelectorAll('[data-sectile]').forEach((b) => { const st = S[b.dataset.sectile]; b.classList.toggle('on', !!st && ['on', 'open', 'opening'].includes(st.state)); });
    let people = 0;
    (this._cams || []).forEach((c, i) => {
      const st = S[c.entity];
      const lv = root.querySelector(`[data-camlive="${i}"]`);
      if (lv) { lv.classList.toggle('rec', st?.state === 'recording'); lv.lastChild.textContent = st?.state === 'recording' ? 'Įrašo' : st?.state === 'unavailable' ? 'Nepasiekiama' : 'Gyvai'; }
      const tags = [];
      // Frigate flips detections on and off every few seconds (a parked car): hold each one 90 s
      this._tagHold ||= {};
      let hot = false;
      for (const [k, l, ic] of [['person', 'žmogus', 'mdi:walk'], ['car', 'automobilis', 'mdi:car'], ['dog', 'šuo', 'mdi:dog']]) {
        const b = S[c[k]], hk = i + k;
        if (b?.state === 'on') this._tagHold[hk] = Date.now();
        if (this._tagHold[hk] && Date.now() - this._tagHold[hk] < 90e3) {
          tags.push(`<span class="ctag ${k}">${this._ic(ic, '•')}${l}</span>`);
          if (k === 'person') { people++; hot = true; }
        }
      }
      // rebuild only when the set of tags changes – rebuilding on every state update replayed the pop and reloaded the icon
      const tg = root.querySelector(`[data-camtags="${i}"]`), sig = tags.join('');
      if (tg && tg._sig !== sig) { tg._sig = sig; tg.innerHTML = sig; }
      // only people light the camera card up; a car in the driveway is information, not an alert
      root.querySelector(`[data-camcard="${i}"]`)?.classList.toggle('alert', hot);
      const last = [c.person, c.car, c.dog].map((x) => S[x]).filter(Boolean).map((b) => Date.parse(b.last_changed)).filter(Number.isFinite);
      const lc = root.querySelector(`[data-camlast="${i}"]`); if (lc) lc.textContent = last.length ? 'judesys ' + relT(Math.max(...last)) : '';
    });
    const cs = root.getElementById('camSum');
    if (cs) cs.textContent = (this._cams || []).length ? `${this._cams.length} ${pl(this._cams.length, 'kamera', 'kameros', 'kamerų')}${people ? ` · ${people} su žmonėmis` : ''}` : '';
    // recent detections (Frigate image entities)
    const snaps = root.getElementById('snaps');
    if (snaps) {
      const objs = new Set((this._cams || []).map((c) => c.obj));
      const lbl = { person: 'žmogus', car: 'automobilis', dog: 'šuo', cat: 'katė', bicycle: 'dviratis', motorcycle: 'motociklas' };
      const imgs = Object.keys(S).filter((k) => k.startsWith('image.') && [...objs].some((o) => k.startsWith(`image.${o}_`))).map((k) => {
        const o = [...objs].find((x) => k.startsWith(`image.${x}_`)); const what = k.slice(`image.${o}_`.length);
        return { id: k, t: Date.parse(S[k].state), pic: S[k].attributes.entity_picture, cam: (this._cams.find((c) => c.obj === o) || {}).name, what: lbl[what] || what };
      }).filter((x) => Number.isFinite(x.t) && x.pic).sort((a, b) => b.t - a.t).slice(0, 6);
      const sig = imgs.map((x) => x.id + x.t).join();
      if (snaps._sig !== sig) {
        snaps._sig = sig;
        snaps.innerHTML = imgs.length ? imgs.map((x, i) => `<button class="snap d${(i % 6) + 1}" data-more="${esc(x.id)}"><img src="${esc(x.pic)}" alt="" loading="lazy"><span><b>${esc(x.what)}</b><small>${esc(x.cam || '')} · ${esc(relT(x.t))}</small></span></button>`).join('') : '<div class="empty">Aptikimų dar nėra.</div>';
        snaps.querySelectorAll('[data-more]').forEach((el) => el.onclick = () => this._more(el.dataset.more));
      }
      const ss = root.getElementById('snapSum'); if (ss) ss.textContent = imgs.length ? 'naujausias ' + relT(imgs[0].t) : '';
    }
  },
};

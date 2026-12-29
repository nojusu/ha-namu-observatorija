/* Namų observatorija – Segmented controls and steppers for heating and ventilation.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { esc, nf, relT } = await import(`./util.js${Q}`);

// Cloud devices (ViCare) are polled about once a minute: how long a choice may wait to be confirmed.
const CONFIRM_MS = 70e3;

export default {
  /* ------------------------------------------------------------- controls */
  _seg(key, entity, opts, label) {
    if (!entity || !this._st(entity)) return '';
    return `<div class="crow"><span>${esc(label)}</span><div class="seg" data-segk="${esc(key)}" data-segent="${esc(entity)}">${opts.map(([v, l]) => `<button data-v="${esc(v)}">${esc(l)}</button>`).join('')}<i class="segpill"></i></div></div>`;
  },

  _wireControls() {
    this._wireTabs();
    const mb = this.shadowRoot.getElementById('copMenuBtn'), menu = this.shadowRoot.getElementById('copMenu');
    if (mb && menu) {
      const close = () => { menu.hidden = true; mb.setAttribute('aria-expanded', 'false'); };
      mb.onclick = (e) => { e.stopPropagation(); const open = menu.hidden; menu.hidden = !open; mb.setAttribute('aria-expanded', String(open)); };
      menu.onclick = (e) => e.stopPropagation();
      if (!this._menuDoc) { this._menuDoc = true; this.shadowRoot.addEventListener('click', () => { const m = this.shadowRoot.getElementById('copMenu'); if (m && !m.hidden) { m.hidden = true; this.shadowRoot.getElementById('copMenuBtn')?.setAttribute('aria-expanded', 'false'); } }); }
      menu.onkeydown = mb.onkeydown = (e) => { if (e.key === 'Escape') { close(); mb.focus(); } };
    }
    this.shadowRoot.querySelectorAll('[data-tool]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); if (b.dataset.confirm) this._confirm(b, () => this._tool(b.dataset.tool, b)); else this._tool(b.dataset.tool, b); });
    this.shadowRoot.querySelectorAll('[data-scene]').forEach((b) => b.onclick = () => {
      this._hass.callService('scene', 'turn_on', { entity_id: b.dataset.scene });
      // both rooms showing this scene light up right away
      this.shadowRoot.querySelectorAll('[data-scenes]').forEach((row) => row.querySelectorAll('[data-scene]').forEach((x) => { if (row.dataset.scenes.split(',').includes(b.dataset.scene)) x.classList.toggle('on', x.dataset.scene === b.dataset.scene); }));
    });
    const root = this.shadowRoot;
    root.querySelectorAll('[data-segk]').forEach((seg) => seg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      const ent = seg.dataset.segent, k = seg.dataset.segk, v = b.dataset.v;
      seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); this._placePill(seg);
      // keep the choice until HA confirms it; other sensors updating meanwhile must not flip it back
      const id = k + '|' + ent, want = { v, base: this._segState(seg), t: Date.now() };
      (this._segWant ||= new Map()).set(id, want);
      let p;
      if (k === 'hvac') p = this._call('climate.set_hvac_mode', ent, { hvac_mode: v });
      else if (k === 'preset') p = this._call('climate.set_preset_mode', ent, { preset_mode: v });
      else if (k === 'hrvmode' && b.dataset.script && this._st(b.dataset.script)) p = this._call('script.turn_on', b.dataset.script);
      else p = this._call('select.select_option', ent, { option: v });
      const drop = () => { if (this._segWant.get(id) === want) { this._segWant.delete(id); this._refreshControls(); } };
      Promise.resolve(p).catch(drop);
      setTimeout(drop, CONFIRM_MS);
    }));
    root.querySelectorAll('[data-step]').forEach((st) => st.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-dd]'); if (!b) return;
      const ent = st.dataset.stepent, a = this._st(ent)?.attributes || {};
      const cur = st._v ?? a.temperature;
      const nv = Math.max(a.min_temp ?? -50, Math.min(a.max_temp ?? 100, Math.round((cur + (+b.dataset.dd) * (+st.dataset.d)) * 10) / 10));
      st._v = nv; st.querySelector('b').textContent = nf(nv, st.dataset.d < 1 ? 1 : 0) + ' °C'; st.classList.add('dirty');
      clearTimeout(st._t);
      st._t = setTimeout(() => {
        const drop = () => { if (st._v === nv && !st.classList.contains('dirty')) { st._v = undefined; this._refreshControls(); } };
        st.classList.remove('dirty');
        Promise.resolve(this._call(st.dataset.step === 'water' ? 'water_heater.set_temperature' : 'climate.set_temperature', ent, { temperature: nv })).catch(drop);
        st._t = setTimeout(drop, CONFIRM_MS);
      }, 900);
    }));
    root.querySelectorAll('[data-range-ent]').forEach((r) => {
      const out = root.querySelector(`[data-rngv="${r.dataset.rangeEnt}"]`);
      r.addEventListener('input', () => { out.textContent = r.value; r._busy = true; });
      r.addEventListener('change', () => { this._call('set_value', r.dataset.rangeEnt, { value: +r.value }); setTimeout(() => { r._busy = false; }, 3000); });
    });
    root.querySelectorAll('[data-press]').forEach((b) => b.onclick = () => { this._act(b.dataset.press); b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1200); });
    root.querySelectorAll('[data-confirm-act]').forEach((b) => b.onclick = () => this._confirm(b, () => { const id = b.dataset.confirmAct; this._call(/^(input_)?button\./.test(id) ? 'press' : 'turn_on', id); }));
    const stop = root.getElementById('boostStop');
    if (stop) stop.onclick = () => this._call('timer.finish', this._slot('hrv_timer'));
    root.querySelectorAll('[data-qa]').forEach((b) => b.onclick = () => {
      const a = this.config.actions[+b.dataset.qa];
      if (a.more) this._more(a.entity);
      else if (a.confirm) this._confirm(b, () => this._act(a.entity), 'Tikrai?'); else { this._act(a.entity); b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1200); }
    });
    root.querySelectorAll('[data-rslider]').forEach((el) => {
      const ent = el.dataset.rslider;
      const setV = (x) => { const r = el.getBoundingClientRect(); const pct = Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * 100); el._pct = pct; el.style.setProperty('--p', pct + '%'); el.querySelector('b').textContent = pct ? pct + ' %' : 'išjungta'; };
      let down = false, moved = false, x0 = 0;
      el.addEventListener('pointerdown', (e) => { down = true; moved = false; x0 = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add('drag'); });
      el.addEventListener('pointermove', (e) => { if (!down) return; if (Math.abs(e.clientX - x0) > 4) moved = true; if (moved) setV(e.clientX); });
      el.addEventListener('pointerup', (e) => {
        if (!down) return; down = false; el.classList.remove('drag');
        if (!moved) setV(e.clientX);
        el._hold = Date.now();
        if (el._pct > 0) this._hass.callService('light', 'turn_on', { entity_id: ent, brightness_pct: el._pct }); else this._hass.callService('light', 'turn_off', { entity_id: ent });
      });
      // the finger went up or down: the page scrolls and the light stays as it was
      el.addEventListener('pointercancel', () => { down = false; el._hold = 0; el.classList.remove('drag'); this._refreshControls(); });
      el.addEventListener('keydown', (e) => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); const cur = el._pct ?? 0; const nv = Math.max(0, Math.min(100, cur + (e.key === 'ArrowRight' ? 10 : -10))); el._pct = nv; el.style.setProperty('--p', nv + '%'); el._hold = Date.now(); this._hass.callService('light', nv ? 'turn_on' : 'turn_off', nv ? { entity_id: ent, brightness_pct: nv } : { entity_id: ent }); });
    });
    requestAnimationFrame(() => root.querySelectorAll('[data-segk]').forEach((sg) => { sg.classList.add('noanim'); this._placePill(sg); requestAnimationFrame(() => sg.classList.remove('noanim')); }));
  },

  _placePill(seg) {
    const b = seg.querySelector('button.on'), p = seg.querySelector('.segpill');
    if (!p) return;
    if (!b) { p.style.opacity = 0; return; }
    p.style.opacity = 1; p.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; p.style.width = b.offsetWidth + 'px'; p.style.height = b.offsetHeight + 'px';
  },

  _segState(seg) {
    const st = this._st(seg.dataset.segent);
    return seg.dataset.segk === 'preset' ? st?.attributes.preset_mode : st?.state;
  },

  /** What a segmented control shows: the user's choice while it waits for HA, otherwise the real state. */
  _segShown(seg) {
    const cur = this._segState(seg), id = seg.dataset.segk + '|' + seg.dataset.segent, w = this._segWant?.get(id);
    if (!w) return cur;
    // confirmed, or HA settled on something else
    if (cur === w.v || (cur !== w.base && Date.now() - w.t > 3000)) { this._segWant.delete(id); return cur; }
    return w.v;
  },

  _refreshControls() {
    const root = this.shadowRoot; if (!root) return;
    root.querySelectorAll('[data-segk]').forEach((seg) => {
      if (!this._st(seg.dataset.segent)) return;
      const cur = this._segShown(seg);
      let changed = false;
      seg.querySelectorAll('button[data-v]').forEach((b) => { const on = b.dataset.v === cur; if (b.classList.contains('on') !== on) changed = true; b.classList.toggle('on', on); });
      if (changed) this._placePill(seg);
    });
    root.querySelectorAll('[data-step]').forEach((st) => {
      const a = this._st(st.dataset.stepent)?.attributes || {};
      if (st._v !== undefined) { if (st.classList.contains('dirty') || a.temperature !== st._v) return; st._v = undefined; }
      st.querySelector('b').textContent = a.temperature != null ? nf(+a.temperature, st.dataset.d < 1 ? 1 : 0) + ' °C' : '—';
    });
    root.querySelectorAll('[data-range-ent]').forEach((r) => { if (r._busy) return; const st = this._st(r.dataset.rangeEnt); if (st && r.value !== st.state) { r.value = st.state; const o = root.querySelector(`[data-rngv="${r.dataset.rangeEnt}"]`); if (o) o.textContent = nf(+st.state, 0); } });
    const br = root.getElementById('boostRow');
    if (br) { const t = this._st(this._slot('hrv_timer')); const on = t && t.state !== 'idle'; br.hidden = !on; const bl = root.getElementById('boostLeft'); if (bl) bl.innerHTML = on ? `· liko <span data-tleft="${esc(this._slot('hrv_timer'))}">${this._timerLeft(this._slot('hrv_timer'))}</span>` : ''; }
    root.querySelectorAll('[data-qa]').forEach((b) => {
      const a = this.config.actions[+b.dataset.qa]; const st = this._st(a.entity);
      const sm = b.querySelector('[data-qas]');
      if (!st) { if (sm) sm.textContent = 'nerasta'; return; }
      const dom = a.entity.split('.')[0];
      const on = ['on', 'open', 'opening', 'cleaning', 'returning', 'unlocked'].includes(st.state);
      b.classList.toggle('on', on);
      if (sm && !b.classList.contains('armed')) sm.textContent = ['input_button', 'button'].includes(dom) ? (Date.parse(st.state) ? 'paspausta ' + relT(Date.parse(st.state)) : '') : this._text(a.entity);
    });
    root.querySelectorAll('[data-rslider]').forEach((el) => {
      if (el.classList.contains('drag') || Date.now() - (el._hold || 0) < 2500) return;
      const st = this._st(el.dataset.rslider); if (!st) return;
      const pct = st.state === 'on' ? Math.max(1, Math.round(((st.attributes.brightness ?? 255) / 255) * 100)) : 0;
      el._pct = pct; el.style.setProperty('--p', pct + '%'); el.classList.toggle('on', pct > 0);
      el.querySelector('b').textContent = pct ? pct + ' %' : 'išjungta';
    });
  },
};

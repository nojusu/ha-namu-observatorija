/* Namų observatorija – Notifications: built-in and user alert rules, the side rail and toasts.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { esc, nf, pl, relT, hhmm, ltD, fmtS } = await import(`./util.js${Q}`);
const { swipeAway } = await import(`./gestures.js${Q}`);

export default {
  /* ---------------------------------------------------------- notifications */
  _fmtTpl(tpl, ent) {
    const S = this._hass.states;
    // the result is used as HTML: escape the text around the placeholders (it can come from an imported file)
    return esc(tpl).replace(/\{(time:|rel:)?(timer|state|[a-z_]+\.[a-z0-9_]+)\}/g, (m, kind, id) => {
      if (id === 'timer') return `<span data-tleft="${esc(ent)}">${esc(this._timerLeft(ent))}</span>`;
      const eid = id === 'state' ? ent : id, st = S[eid];
      if (!st) return '—';
      const t = Date.parse(st.state);
      if (kind === 'time:') return Number.isFinite(t) ? hhmm(new Date(t)) : '—';
      if (kind === 'rel:') return Number.isFinite(t) ? relT(t) : '—';
      const v = parseFloat(st.state);
      return esc(Number.isFinite(v) && !/^\d{4}-\d\d-/.test(st.state) ? fmtS(v, st.attributes.unit_of_measurement || '') : this._text(eid));
    });
  },

  _timerLeft(id) {
    const st = this._st(id); if (!st) return '';
    let ms;
    if (st.state === 'active' && st.attributes.finishes_at) ms = Date.parse(st.attributes.finishes_at) - Date.now();
    else { const [h, m, sec] = String(st.attributes.remaining || '0:0:0').split(':').map(Number); ms = ((h * 60 + m) * 60 + sec) * 1000; }
    if (!Number.isFinite(ms)) return '';
    const t = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  },

  _timerFrac(id) {
    const st = this._st(id); if (!st || st.state !== 'active') return NaN;
    const [h, m, sec] = String(st.attributes.duration || '0:0:0').split(':').map(Number);
    const dur = ((h * 60 + m) * 60 + sec) * 1000, left = Date.parse(st.attributes.finishes_at) - Date.now();
    return dur > 0 ? Math.max(0, Math.min(1, 1 - left / dur)) : NaN;
  },

  _alerts() {
    const S = this._hass.states, out = [];
    (this.config.alerts || []).forEach((a, i) => {
      const st = a.entity && S[a.entity];
      if (!st || ['unavailable', 'unknown'].includes(st.state)) return;
      const v = st.state, n = parseFloat(v), nx = parseFloat(a.value);
      const hit = a.op === '!=' ? v !== String(a.value) : a.op === '>' ? n > nx : a.op === '<' ? n < nx : v === String(a.value);
      if (!hit) return;
      out.push({ id: 'u' + i, title: a.title || this._name(a.entity), sub: a.sub ? this._fmtTpl(a.sub, a.entity) : '', icon: a.icon || 'mdi:bell-outline', level: a.level || 'info', anim: a.anim || '', action: a.action, entity: a.entity, more: a.entity, timer: a.entity.startsWith('timer.') ? a.entity : '', progress: a.progress || '', since: Date.parse(st.last_changed) });
    });
    if (this.config.alerts_builtin !== false) {
      const al = S[this._slot('sec_alarm')];
      if (al && al.state.startsWith('armed')) out.push({ id: 'alarmon', title: 'Saugoma', sub: 'signalizacija įjungta nuo ' + (Date.now() - Date.parse(al.last_changed) > 864e5 ? ltD(Date.parse(al.last_changed), 'dt') : hhmm(new Date(al.last_changed))), icon: 'mdi:shield-lock', level: 'info', go: 'security', since: Date.parse(al.last_changed) });
      if (al && al.state === 'unavailable') out.push({ id: 'alarmna', title: 'Signalizacija nepasiekiama', sub: 'patikrink Protegus ryšį', icon: 'mdi:shield-alert-outline', level: 'warn', go: 'security', since: Date.parse(al.last_changed) });
      if (al && ['triggered', 'pending', 'arming'].includes(al.state)) out.push({ id: 'alarm', title: al.state === 'triggered' ? 'Suveikė signalizacija!' : al.state === 'arming' ? 'Signalizacija įjungiama' : 'Signalizacija laukia kodo', sub: '<span data-rel="' + Date.parse(al.last_changed) + '">' + relT(Date.parse(al.last_changed)) + '</span>', icon: 'mdi:alarm-light', level: al.state === 'triggered' ? 'bad' : 'warn', anim: 'pulse', go: 'security', since: Date.parse(al.last_changed) });
      for (const c of this._cameras()) {
        for (const [k, l] of [['person', 'žmogus'], ['car', 'automobilis']]) {
          const b = S[c[k]], id = k + c.entity;
          // Frigate flips a detection on/off every few seconds (e.g. a parked car) – keep it for 90 s so the card does not blink
          this._detHold ||= {};
          if (b?.state === 'on') this._detHold[id] = this._detHold[id] && Date.now() - this._detHold[id].last < 90e3 ? { ...this._detHold[id], last: Date.now() } : { since: Date.parse(b.last_changed), last: Date.now() };
          const h = this._detHold[id];
          if (h && Date.now() - h.last < 90e3) out.push({ id, title: `${c.name}: ${l}`, sub: 'aptikta ' + '<span data-rel="' + h.since + '">' + relT(h.since) + '</span>', icon: k === 'person' ? 'mdi:walk' : 'mdi:car', level: k === 'person' ? 'warn' : 'info', anim: k === 'person' ? 'pulse' : '', go: 'security', since: h.since });
        }
      }
      const g = S[this._slot('sec_garage')];
      if (g && ['on', 'open', 'opening'].includes(g.state)) out.push({ id: 'garage', title: 'Garažo vartai atidaryti', sub: '<span data-rel="' + Date.parse(g.last_changed) + '">' + relT(Date.parse(g.last_changed)) + '</span>', icon: 'mdi:garage-open-variant', level: 'warn', more: g.entity_id, since: Date.parse(g.last_changed) });
      const up = Object.keys(S).filter((k) => k.startsWith('update.') && S[k].state === 'on');
      if (up.length) out.push({ id: 'upd', title: `${up.length} ${pl(up.length, 'naujas atnaujinimas', 'nauji atnaujinimai', 'naujų atnaujinimų')}`, sub: up.slice(0, 2).map((k) => esc((S[k].attributes.friendly_name || k).replace(/\s*(Atnaujinimas|Programinė-techninė įranga)$/, ''))).join(', ') + (up.length > 2 ? '…' : ''), icon: 'mdi:package-up', level: 'info', go: 'labs', since: Math.max(...up.map((k) => Date.parse(S[k].last_changed) || 0)) });
      const b = S['sensor.backup_last_successful_automatic_backup'];
      if (b) { const t = Date.parse(b.state); if (Number.isFinite(t) && Date.now() - t > 3 * 864e5) out.push({ id: 'bak', title: 'Seniai daryta atsarginė kopija', sub: 'paskutinė ' + relT(t), icon: 'mdi:backup-restore', level: 'warn', go: 'labs', since: t }); }
      const px = this._proxmox(), memName = new Map(px.guests.map((g) => [g.mem, g.name]));
      for (const k of Object.keys(S)) {
        if (!memName.has(k) && (px.ids.has(k) || !/^sensor\..+_memory_usage_percentage$/.test(k))) continue;
        const v = parseFloat(S[k].state);
        if (v >= 92) out.push({ id: 'mem' + k, title: `${memName.get(k) || (S[k].attributes.friendly_name || k).replace(/\s*Atminties naudojimo procentas$/i, '')}: RAM ${v >= 100 ? 'pilna' : 'beveik pilna'}`, sub: `užimta ${nf(v, 0)} %`, icon: 'mdi:memory', level: 'warn', go: 'labs', since: Date.parse(S[k].last_changed) });
      }
    }
    out.push(...this._healthAlerts());
    // group (same device together), then most important first, newest first – inside groups and between them
    const rank = { bad: 0, warn: 1, info: 2 };
    const groupOf = (a) => {
      const k = `${a.id} ${a.entity || ''} ${a.more || ''} ${a.go || ''}`.toLowerCase();
      if (/rekup|rekuperator|modbus/.test(k)) return 'Rekuperatorius';
      // before 'Apsauga': an appliance's error sensor can be called ..._alarm_code
      if (/skalb|washer|indaplov|dukofki|vacuum|robot/.test(k)) return 'Buitis';
      if (/alarm|security|garage|camera|person|car/.test(k)) return 'Apsauga';
      if (/vitocal|heating|šildym|sildym|dhw/.test(k)) return 'Šildymas';
      if (/upd|bak|mem|disk|labs/.test(k)) return 'Sistema';
      return 'Kita';
    };
    out.forEach((a) => { a.group = groupOf(a); a.since = Number.isFinite(a.since) ? a.since : 0; });
    const cmp = (a, b) => (rank[a.level] - rank[b.level]) || (b.since - a.since);
    const groups = new Map();
    for (const a of out) (groups.get(a.group) || groups.set(a.group, []).get(a.group)).push(a);
    // security is always on top, the rest by importance and time
    const sorted = [...groups.values()].map((g) => g.sort(cmp)).sort((g1, g2) => ((g2[0].group === 'Apsauga') - (g1[0].group === 'Apsauga')) || cmp(g1[0], g2[0]));
    return sorted.flat();
  },

  _noteHtml(a, toast = false) {
    return `<div class="note-card lvl-${esc(a.level)} ${a.anim ? 'a-' + esc(a.anim) : ''} ${a.level !== 'info' ? 'hot' : ''} ${toast ? 'toast' : ''}" data-nid="${esc(a.id)}">
 <div class="ni">${this._ic(a.icon, a.level === 'bad' ? '!' : '●')}</div>
 <div class="nb"><b>${esc(a.title)}</b>${a.sub ? `<small>${a.sub}</small>` : ''}${a.timer || a.progress ? `<div class="nprog"><i data-ntimer="${esc(a.timer)}" data-nprog="${esc(a.progress)}"></i></div>` : ''}</div>
 ${a.action && !toast ? `<button class="mini" data-nact="${esc(a.id)}">${esc(a.action.label || 'Vykdyti')}</button>` : ''}${toast ? `<button class="nx" aria-label="Uždaryti">${this._ic('mdi:close', '✕')}</button>` : ''}</div>`;
  },

  _renderNotes() {
    const root = this.shadowRoot, list = root?.getElementById('notesList');
    if (!list) return;
    const al = this._alerts();
    this._alertList = al;
    const sig = JSON.stringify(al.map((a) => [a.id, a.group, a.level, a.title, a.sub.replace(/(data-tleft|data-rel)="[^"]*">[^<]*/g, '')]));
    const bn = root.getElementById('bellN'), nc = root.getElementById('notesCount');
    if (bn) { bn.hidden = !al.length; bn.textContent = al.length; bn.className = al.some((a) => a.level === 'bad') ? 'bad' : al.some((a) => a.level === 'warn') ? 'warn' : ''; }
    if (nc) nc.textContent = al.length ? String(al.length) : '';
    if (list._sig !== sig) {
      list._sig = sig;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, shown = list.offsetParent !== null;
      const before = new Map([...list.querySelectorAll('.note-card[data-nid]')].map((el) => [el.dataset.nid, el.getBoundingClientRect().top]));
      const next = new Set(al.map((a) => a.id));
      const leaving = shown && !reduce ? [...list.querySelectorAll('.note-card[data-nid]')].filter((el) => !next.has(el.dataset.nid) && !el._gone) : [];
      if (leaving.length && !list._leaving) {
        // let the cards that are going leave first (same edge the drawer uses), then rebuild
        list._leaving = true; list._sig = null;
        Promise.all(leaving.map((el) => (el._gone = true) && el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(16px)' }], { duration: 200, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'forwards' }).finished))
          .finally(() => { list._leaving = false; this._renderNotes(); });
        return;
      }
      if (list._leaving) { list._sig = null; return; }
      list.innerHTML = al.length ? al.map((a, i) => (i === 0 || al[i - 1].group !== a.group ? `<div class="ngroup"><span>${esc(a.group)}</span><i>${al.filter((x) => x.group === a.group).length}</i></div>` : '') + this._noteHtml(a)).join('') : `<div class="calm"><span>${this._ic('mdi:check', '✓')}</span><b>Viskas ramu</b><small>Naujų pranešimų nėra.</small></div>`;
      if (before.size || list._painted) {
        list.querySelectorAll('.note-card[data-nid]').forEach((el) => {
          const top = before.get(el.dataset.nid);
          if (top === undefined) { el.classList.add('enter'); return; }
          const dy = top - el.getBoundingClientRect().top;
          if (dy && shown && !reduce) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 250, easing: 'cubic-bezier(.23,1,.32,1)' });
        });
      }
      list._painted = true;
      // toasts for new alerts when the rail is not visible
      const seen = this._seenAlerts;
      this._seenAlerts = new Set(al.map((a) => a.id));
      if (seen && !matchMedia('(min-width: 1500px)').matches && !this._notesOpen) {
        const tw = root.getElementById('toasts');
        for (const a of al) {
          if (seen.has(a.id) || !tw) continue;
          const d = document.createElement('div'); d.innerHTML = this._noteHtml(a, true); const el = d.firstElementChild;
          tw.append(el);
          el.querySelector('.nx').onclick = (e) => { e.stopPropagation(); clearTimeout(timer); el.classList.add('out'); timer = setTimeout(() => el.remove(), 200); };
          el.onclick = () => { el.remove(); this._openAlert(a); };
          let timer;
          const leave = () => { timer = setTimeout(() => { el.classList.add('out'); timer = setTimeout(() => el.remove(), 400); }, 7000); };
          leave();
          swipeAway(el, {
            axis: 'x', both: true, distance: 0.25,
            onProgress: (p) => { el.style.opacity = p === undefined ? '' : 1 - p; },
            onGrab: () => { clearTimeout(timer); el.classList.remove('out'); },
            onStay: leave,
            onClose: () => el.remove(),
          });
        }
      }
    }
    this._tickNotes();
  },

  _tickNotes() {
    const root = this.shadowRoot; if (!root) return;
    root.querySelectorAll('[data-tleft]').forEach((el) => { el.textContent = this._timerLeft(el.dataset.tleft); });
    root.querySelectorAll('[data-rel]').forEach((el) => { const t = relT(+el.dataset.rel); if (el.textContent !== t) el.textContent = t; });
    root.querySelectorAll('[data-ntimer],[data-nprog]').forEach((el) => {
      let f = NaN;
      if (el.dataset.ntimer) f = this._timerFrac(el.dataset.ntimer);
      else if (el.dataset.nprog) f = this._num(el.dataset.nprog) / 100;
      el.style.setProperty('--v', (Number.isFinite(f) ? Math.max(2, Math.min(100, f * 100)) : 0) + '%');
    });
  },

  _openAlert(a) { if (a.go) this._go(a.go); else if (a.more) this._more(a.more); },

  _wireNotes() {
    const root = this.shadowRoot;
    const notes = root.getElementById('notes'), scrim = root.getElementById('nscrim');
    const show = (v) => { this._notesOpen = v; notes.classList.toggle('open', v); scrim.classList.toggle('on', v); };
    const reset = swipeAway(notes, {
      axis: 'x',
      enabled: () => !matchMedia('(min-width: 1500px)').matches, // there it is a fixed column
      isOpen: () => this._notesOpen,
      onProgress: (p) => { scrim.style.transition = p === undefined ? '' : 'none'; scrim.style.opacity = p === undefined ? '' : 1 - p; },
      onStay: () => show(true),
      onClose: () => show(false),
    });
    const open = (v) => { reset(); show(v); };
    const bell = root.getElementById('bell');
    if (bell) bell.onclick = () => { if (matchMedia('(min-width: 1500px)').matches) root.getElementById('notes')?.scrollIntoView({ behavior: 'smooth' }); else open(!this._notesOpen); };
    root.getElementById('notesClose')?.addEventListener('click', () => open(false));
    root.getElementById('nscrim')?.addEventListener('click', () => open(false));
    root.getElementById('notesList')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-nact]');
      const card = e.target.closest('[data-nid]');
      const a = (this._alertList || []).find((x) => x.id === (b?.dataset.nact || card?.dataset.nid));
      if (!a) return;
      if (b) { e.stopPropagation(); const ac = a.action; this._call(ac.service, ac.entity || a.entity, ac.data || {}); b.disabled = true; b.textContent = '…'; return; }
      open(false); this._openAlert(a);
    });
  },
};

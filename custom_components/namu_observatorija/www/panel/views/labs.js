/* Namų observatorija – Labs: server (Proxmox), updates, backups and tools.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { esc, nf, pl, relT, durT, hhmm, fmtS } = await import(`../util.js${Q}`);

export default {
  /* ----------------------------------------------------------------- labs */
  _labsData() {
    const S = this._hass.states, ids = Object.keys(S);
    const rx = (p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const find = (re) => ids.find((i) => re.test(i));
    const px = this._proxmox();
    const guests = [...px.guests];
    // No Proxmox VE entities in the registry (e.g. an old custom integration): guess by entity id.
    for (const id of guests.length ? [] : ids) {
      const m = id.match(/^sensor\.(.+)_cpu_usage$/);
      if (!m) continue;
      const p = m[1];
      if (!S[`sensor.${p}_memory_usage_percentage`] && !S[`sensor.${p}_memory_usage`]) continue;
      const g = {
        p, cpu: id, mem: `sensor.${p}_memory_usage_percentage`, memU: `sensor.${p}_memory_usage`, memM: `sensor.${p}_max_memory_usage`,
        disk: `sensor.${p}_disk_usage`, diskM: `sensor.${p}_max_disk_usage`, cores: `sensor.${p}_max_cpu`,
        netIn: `sensor.${p}_network_input`, netOut: `sensor.${p}_network_output`,
        status: find(new RegExp(`^sensor\\.${rx(p)}_status(_\\d+)?$`)) || find(new RegExp(`^binary_sensor\\.${rx(p)}_status(_\\d+)?$`)),
        uptime: find(new RegExp(`^sensor\\.${rx(p)}_uptime(_\\d+)?$`)),
        node: !!(S[`sensor.${p}_last_backup`] || S[`binary_sensor.${p}_backup_status`]),
        lastBackup: S[`sensor.${p}_last_backup`] ? `sensor.${p}_last_backup` : '', backupDur: S[`sensor.${p}_backup_duration`] ? `sensor.${p}_backup_duration` : '', backupOk: S[`binary_sensor.${p}_backup_status`] ? `binary_sensor.${p}_backup_status` : '',
      };
      const fn = (g.status && S[g.status]?.attributes?.friendly_name) || S[id].attributes.friendly_name || p;
      g.name = fn.replace(/\s*(Būsena|Status|CPU naudojimas|CPU usage)$/i, '').trim() || p;
      guests.push(g);
    }
    guests.sort((a, b) => (b.node - a.node) || a.name.localeCompare(b.name));
    const storage = px.storage.concat(ids.filter((i) => /^sensor\.storage_.+_storage_usage_percentage$/.test(i) && !px.ids.has(i)).map((i) => {
      const p = i.slice('sensor.storage_'.length, -'_storage_usage_percentage'.length);
      const fn = S[i].attributes.friendly_name || p;
      return { pct: i, used: `sensor.storage_${p}_used_storage`, total: `sensor.storage_${p}_total_storage`, name: (fn.match(/\(([^)]+)\)/) || [0, p])[1] };
    }));
    for (const i of ids.filter((x) => /^sensor\..+_used_storage$/.test(x) && !x.startsWith('sensor.storage_') && !px.ids.has(x))) {
      const base = i.slice(0, -'_used_storage'.length);
      const tot = S[base + '_total_available_storage'] ? base + '_total_available_storage' : S[base + '_total_storage'] ? base + '_total_storage' : '';
      if (tot) storage.push({ pct: '', used: i, total: tot, name: (S[i].attributes.friendly_name || i).replace(/\s*(Naudota saugykla|Used storage)$/i, '') });
    }
    const ent = this._hass.entities || {};
    const updates = ids.filter((i) => i.startsWith('update.')).map((i) => {
      const st = S[i], a = st.attributes, fn = a.friendly_name || i, plat = ent[i]?.platform;
      const cat = /home_assistant_(core|supervisor|operating_system)_update$/.test(i) ? 'Home Assistant'
        : /_firmware$/.test(i) || /Programinė-techninė įranga$|Firmware$/i.test(fn) ? 'Įrenginių programinė įranga'
          : plat === 'hassio' || /\sAtnaujinimas$/.test(fn) ? 'Papildiniai'
            : 'HACS ir integracijos';
      return { id: i, cat, on: st.state === 'on', name: fn.replace(/\s*(Atnaujinimas|Programinė-techninė įranga|Firmware|Update)$/i, '').trim(), inst: a.installed_version, latest: a.latest_version, busy: !!a.in_progress, canInstall: !!((a.supported_features || 0) & 1), na: st.state === 'unavailable' };
    }).sort((a, b) => (b.on - a.on) || a.name.localeCompare(b.name));
    const backup = {
      last: find(/^sensor\.backup_last_successful_automatic_backup$/), next: find(/^sensor\.backup_next_scheduled_automatic_backup$/),
      size: find(/^sensor\.backup_.*(dydis|size)$/), state: find(/^sensor\.backup_backup_manager_state$/),
    };
    return { guests, storage, updates, backup };
  },

  _v_labs() {
    const L = this._labsData();
    const node = L.guests.find((g) => g.node) || null;
    const vms = L.guests.filter((g) => g !== node);
    this._labs = { L, node, vms };
    const ring = (k, l) => `<div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="rtrack"/><circle cx="60" cy="60" r="50" class="rarc" id="ring-${k}" pathLength="100" transform="rotate(-90 60 60)"/><text x="60" y="62" text-anchor="middle" class="rt" id="ringv-${k}">—</text><text x="60" y="82" text-anchor="middle" class="rl">${l}</text></svg><small id="rings-${k}"></small></div>`;
    const top = (k, l, color, d, more = '') => `<article class="card kpi c-${color} ${d}" id="lt-${k}" ${more ? `data-more="${esc(more)}"` : ''}><div class="label">${l}</div><div class="kv"><b>—</b><small></small></div><div class="ks"></div></article>`;
    const mbar = (k, i, l) => `<div class="mbar"><span>${l}</span><div class="bar"><i data-gbar="${k}" data-g="${i}"></i></div><b data-gv="${k}" data-g="${i}">—</b></div>`;
    const LT = ['srv', 'upd', 'tools'], sec = (k, h) => this._sec('labs', k, LT, h);
    return `${this._tabs('labs', [['srv', 'Serveris'], ['upd', 'Atnaujinimai'], ['tools', 'Įrankiai']])}
<section data-tab="srv" ${this._subTab('labs', LT) === 'srv' ? '' : 'hidden'}>
<div class="labs-top">
 ${top('node', 'Proxmox', 'sage', 'd1', node?.status)}
 ${top('guests', 'Virtualios mašinos', 'blue', 'd2')}
 ${top('upd', 'Atnaujinimai', 'gold', 'd3')}
 ${top('bak', 'Atsarginė kopija', 'orange', 'd4', L.backup.last)}
</div>
${node ? `<article class="card nodecard d2" data-more="${esc(node.cpu)}"><div class="heading"><h2>Mazgas · ${esc(node.name)}</h2><span class="unit" id="nodeUp"></span></div>
 <div class="node"><div class="rings">${ring('cpu', 'CPU')}${ring('mem', 'RAM')}${ring('disk', 'Diskas')}</div>
  <div class="nodespark"><div class="label">CPU · 24 val.</div><div class="spark big" data-spark-id="${esc(node.cpu)}" data-hours="24" data-color="#5dd5fb"></div>
  <div class="label">RAM · 24 val.</div><div class="spark big" data-spark-id="${esc(node.mem)}" data-hours="24" data-color="#b5c4ff"></div></div></div></article>` : `<article class="card"><div class="empty">Proxmox integracija nerasta. Įdiek „Proxmox VE“ integraciją (HACS) – mazgas, VM ir saugyklos atsiras čia automatiškai.</div></article>`}
${vms.length ? `<div class="sumhead"><h2>Virtualios mašinos ir konteineriai</h2><span id="gCount"></span></div>
<div class="guests">${vms.map((g, i) => `<article class="card guest d${(i % 6) + 1}" data-more="${esc(g.status || g.cpu)}">
 <div class="gh"><i class="dot" data-gdot="${i}"></i><h2>${esc(g.name)}</h2><span class="gup" data-gup="${i}"></span></div>
 ${mbar('cpu', i, 'CPU')}${mbar('mem', i, 'RAM')}${mbar('disk', i, 'Diskas')}
 <div class="gnet" data-gnet="${i}"></div></article>`).join('')}</div>` : ''}
<div class="lower-grid">
  <article class="card"><h2>Saugyklos</h2><div id="storList">${L.storage.length ? '' : '<div class="empty">Saugyklų sensorių nerasta.</div>'}</div></article>
  <article class="card"><h2>Atsarginės kopijos</h2><div id="bakList"></div></article>
</div>
</section>
${sec('upd', '<article class="card wide"><div class="heading"><h2>Atnaujinimai</h2><span class="unit" id="updCount"></span></div><div id="updList"></div></article>')}
${sec('tools', this._v_tools())}`;
  },

  /** Restart-type buttons of devices (Shelly, ESPHome, UniFi, Proxmox …). */
  _restartButtons() {
    const S = this._hass.states, dev = this._hass.devices || {}, ent = this._hass.entities || {}, areas = this._hass.areas || {};
    return Object.keys(S).filter((i) => i.startsWith('button.') && (S[i].attributes.device_class === 'restart' || /_(restart|reboot|perkrauti|perkrovimas)(_\d+)?$/.test(i)))
      .map((i) => {
        const e = ent[i], d = e?.device_id && dev[e.device_id], area = (e?.area_id && areas[e.area_id]?.name) || (d?.area_id && areas[d.area_id]?.name) || '';
        const name = (d && (d.name_by_user || d.name)) || (S[i].attributes.friendly_name || i).replace(/\s*(Restart|Reboot|Perkrauti|Perkrovimas)$/i, '');
        return { id: i, name, sub: [area, e?.platform].filter(Boolean).join(' · '), na: S[i].state === 'unavailable' };
      })
      .sort((x, y) => x.name.localeCompare(y.name, 'lt'));
  },

  _v_tools() {
    const s = (k) => this._slot(k);
    const copIds = Object.keys(this.config.slots || {}).filter((k) => /^hp_(cop|scop)_/.test(k)).map(s).filter((i) => this._st(i));
    const hasMeters = !!(this._st('sensor.vitocal_el_heating_month') && this._st('sensor.e3_vitocal_heating_electricity_consumption_this_month'));
    const btns = this._restartButtons();
    const row = (title, sub, btn) => `<div class="upd tool"><div class="un"><b>${title}</b><small>${sub}</small></div>${btn}</div>`;
    void copIds; void hasMeters;
    return `<div class="lower-grid tools">
 <div class="stack">
  <article class="card"><h2>Home Assistant</h2>
   ${row('Tikrinti konfigūraciją', 'Patikrina YAML prieš perkraunant', '<button class="mini" data-tool="check">Tikrinti</button>')}
   ${row('Perkrauti YAML', 'Šablonai, automatizacijos, skriptai – be pilno perkrovimo', '<button class="mini" data-tool="reload" data-confirm="1">Perkrauti</button>')}
   ${row('Perkrauti Home Assistant', 'Pilnas perkrovimas, apie minutę nepasiekiama', '<button class="mini" data-tool="restart" data-confirm="1">Perkrauti</button>')}
   <p class="hint" id="haMsg" hidden></p></article>
 </div>
 <article class="card"><div class="heading"><h2>Įrenginių perkrovimas</h2><span class="unit">${btns.length || ''}</span></div>
  <div id="rbList">${btns.length ? btns.map((b, i) => `<div class="upd ${i >= 10 ? 'more' : ''}" data-uinfo="${esc(b.id)}" ${i >= 10 ? 'hidden' : ''}><i class="dot ${b.na ? 'warn' : 'ok'}"></i><div class="un"><b>${esc(b.name)}</b><small>${esc(b.sub)}</small></div><button class="mini" data-press="${esc(b.id)}" ${b.na ? 'disabled' : ''}>Perkrauti</button></div>`).join('') + (btns.length > 10 ? `<button class="mini ghost" id="rbMore">Rodyti visus (${btns.length})</button>` : '') : '<div class="empty">Įrenginių su perkrovimo mygtuku nerasta.</div>'}</div></article>
</div>`;
  },

  async _tool(kind, btn) {
    const s = (k) => this._slot(k), msg = (id, t, bad) => { const el = this.shadowRoot.getElementById(id); if (el) { el.hidden = !t; el.textContent = t; el.classList.toggle('bad', !!bad); } };
    const done = (t) => { btn.disabled = false; btn.textContent = t; setTimeout(() => { btn.innerHTML = btn._label; }, 2500); };
    btn._label = btn._label || btn.innerHTML; btn.disabled = true; btn.textContent = '…';
    try {
      if (kind === 'cop') {
        const ids = Object.keys(this.config.slots || {}).filter((k) => /^hp_(cop|scop)_/.test(k)).map(s).filter((i) => this._st(i));
        if (ids.length) await this._hass.callService('homeassistant', 'update_entity', { entity_id: ids });
        this._copStat = null; this._pCache.clear();
        await this._loadCop(); this._refresh();
        msg('toolMsg', 'COP perskaičiuotas ' + hhmm(new Date()) + '.');
        done('Atlikta');
      } else if (kind === 'vicare') {
        const ids = ['hp_today', 'hp_heating_today', 'hp_dhw_today', 'hp_el_heating_total', 'hp_el_dhw_total', 'hp_supply', 'hp_return', 'hp_outdoor'].map(s).filter((i) => this._st(i));
        await this._hass.callService('homeassistant', 'update_entity', { entity_id: ids });
        msg('toolMsg', 'ViCare duomenų užklausa išsiųsta. Viessmann kartais atsako po kelių minučių.');
        done('Išsiųsta');
      } else if (kind === 'calib') {
        // Heating heat was calibrated from the 1st of the month, so the heating electricity month meter must start there too.
        // The package was installed this month, so its year meters equal the month ones.
        // Hot water heat is only counted since the package was installed – its electricity meters are left as they are.
        const vEl = this._num('sensor.e3_vitocal_heating_electricity_consumption_this_month'), vHeat = this._num('sensor.vitocal_heat_heating_month');
        const sets = [['sensor.vitocal_el_heating_month', vEl], ['sensor.vitocal_el_heating_year', vEl], ['sensor.vitocal_heat_heating_year', vHeat]];
        const out = [];
        for (const [m, v] of sets) {
          if (!this._st(m) || !Number.isFinite(v)) continue;
          await this._hass.callService('utility_meter', 'calibrate', { value: String(v) }, { entity_id: m });
          out.push(`${this._name(m)}: ${nf(v, 1)} kWh`);
        }
        msg('toolMsg', out.length ? 'Sulyginta – ' + out.join(', ') + '. Karšto vandens skaitikliai nekeisti (šiluma skaičiuojama tik nuo paketo įdiegimo).' : 'Nėra ką sulyginti.');
        this._copStat = null; setTimeout(() => this._tool('cop', btn), 3000);
        done('Atlikta');
      } else if (kind === 'check') {
        const r = await this._hass.callApi('POST', 'config/core/check_config');
        const ok = r?.result === 'valid';
        msg('haMsg', ok ? 'Konfigūracija tvarkinga – galima perkrauti.' : 'Klaidos: ' + (r?.errors || 'nežinoma klaida'), !ok);
        done(ok ? 'Tvarkinga' : 'Klaidos');
      } else if (kind === 'reload') {
        await this._hass.callService('homeassistant', 'reload_all', {});
        msg('haMsg', 'YAML perkrautas ' + hhmm(new Date()) + '.');
        done('Atlikta');
      } else if (kind === 'restart') {
        const r = await this._hass.callApi('POST', 'config/core/check_config').catch(() => null);
        if (r && r.result !== 'valid') { msg('haMsg', 'Neperkraunu – konfigūracijoje klaidos: ' + (r.errors || ''), true); done('Klaidos'); return; }
        msg('haMsg', 'Home Assistant perkraunamas…');
        await this._hass.callService('homeassistant', 'restart', {});
      }
    } catch (e) {
      msg(kind === 'cop' || kind === 'vicare' || kind === 'calib' ? 'toolMsg' : 'haMsg', 'Nepavyko: ' + (e?.message || e), true);
      done('Klaida');
    }
  },

  _wireLabs() {
    const list = this.shadowRoot.getElementById('updList');
    if (!list) return;
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-install]');
      if (!b) return;
      e.stopPropagation();
      if (!b.classList.contains('armed')) {
        b.classList.add('armed'); b.textContent = 'Tikrai?';
        clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Atnaujinti'; }, 4000);
        return;
      }
      clearTimeout(b._t); b.disabled = true; b.textContent = 'Diegiama…';
      this._hass.callService('update', 'install', { entity_id: b.dataset.install });
    });
    list.addEventListener('click', (e) => { const r = e.target.closest('[data-uinfo]'); if (r && !e.target.closest('button')) this._more(r.dataset.uinfo); });
    const root = this.shadowRoot;
    const rb = root.getElementById('rbList');
    rb?.addEventListener('click', (e) => {
      const p = e.target.closest('[data-press]');
      if (p) { e.stopPropagation(); this._confirm(p, () => { this._hass.callService('button', 'press', {}, { entity_id: p.dataset.press }); p.textContent = 'Perkraunama'; p.disabled = true; setTimeout(() => { p.disabled = false; p.textContent = 'Perkrauti'; }, 8000); }); return; }
      if (e.target.id === 'rbMore') { rb.querySelectorAll('.upd.more').forEach((r) => { r.hidden = false; }); e.target.remove(); return; }
      const r = e.target.closest('[data-uinfo]'); if (r) this._more(r.dataset.uinfo);
    });
  },

  _refreshLabs() {
    if (!this._labs) return;
    const root = this.shadowRoot, S = this._hass.states, { L, node, vms } = this._labs;
    const n = (id) => this._num(id);
    const top = (k, v, unit, sub, cls = '') => {
      const el = root.getElementById('lt-' + k);
      if (!el) return;
      const kv = el.querySelector('.kv');
      if (typeof v === 'number') { if (Number.isFinite(v)) this._tween(kv, v, unit, false); else this._setText(kv, '—', false); } else this._setText(kv, v, false);
      el.querySelector('.ks').innerHTML = sub;
      el.dataset.state = cls;
    };
    const running = (g) => { const st = g.status && S[g.status]; if (!st) return null; return ['running', 'online', 'on'].includes(st.state); };
    const upt = (g) => { const t = g.uptime && Date.parse(S[g.uptime]?.state); return Number.isFinite(t) && t < Date.now() ? durT(Date.now() - t) : ''; };
    if (node) {
      const ok = running(node);
      top('node', ok === null ? '—' : ok ? 'Veikia' : 'Neprisijungęs', '', node.uptime ? `<span>veikia ${esc(upt(node))}</span>` : '', ok === false ? 'bad' : 'ok');
      const ring = (k, pct, sub) => {
        const a = root.getElementById('ring-' + k), t = root.getElementById('ringv-' + k), sm = root.getElementById('rings-' + k);
        if (!a) return;
        a.style.strokeDashoffset = String(100 - (Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0));
        a.style.stroke = pct > 90 ? 'var(--orange)' : pct > 75 ? 'var(--gold)' : 'var(--primary)';
        t.textContent = Number.isFinite(pct) ? nf(pct, 0) + ' %' : '—';
        sm.textContent = sub;
      };
      const gb = (v) => (Number.isFinite(v) ? nf(v, v < 100 ? 1 : 0) : '—');
      ring('cpu', n(node.cpu), Number.isFinite(n(node.cores)) ? `${nf(n(node.cores), 0)} ${pl(n(node.cores), 'branduolys', 'branduoliai', 'branduolių')}` : '');
      const memPct = Number.isFinite(n(node.mem)) ? n(node.mem) : (n(node.memU) / n(node.memM)) * 100;
      ring('mem', memPct, `${gb(n(node.memU))} iš ${gb(n(node.memM))} GiB`);
      ring('disk', (n(node.disk) / n(node.diskM)) * 100, `${gb(n(node.disk))} iš ${gb(n(node.diskM))} GiB`);
      const up = root.getElementById('nodeUp');
      if (up) up.textContent = node.uptime ? 'veikia ' + upt(node) : '';
    }
    let on = 0;
    vms.forEach((g, i) => {
      const ok = running(g);
      if (ok) on++;
      const dot = root.querySelector(`[data-gdot="${i}"]`);
      if (dot) { dot.className = 'dot ' + (ok === null ? '' : ok ? 'ok' : 'off'); dot.closest('.guest')?.classList.toggle('stopped', ok === false); }
      const u = root.querySelector(`[data-gup="${i}"]`);
      if (u) u.textContent = ok === false ? 'išjungta' : upt(g);
      const memPct = Number.isFinite(n(g.mem)) ? n(g.mem) : (n(g.memU) / n(g.memM)) * 100;
      const vals = { cpu: n(g.cpu), mem: memPct, disk: this._diskPct(g) };
      for (const k of ['cpu', 'mem', 'disk']) {
        const bar = root.querySelector(`[data-gbar="${k}"][data-g="${i}"]`), v = root.querySelector(`[data-gv="${k}"][data-g="${i}"]`);
        const x = ok === false ? NaN : vals[k];
        if (bar) { bar.style.width = (Number.isFinite(x) ? Math.max(1.5, Math.min(100, x)) : 0) + '%'; bar.style.setProperty('--c', x > 90 ? 'var(--orange)' : x > 75 ? 'var(--gold)' : 'var(--primary)'); }
        if (v) v.textContent = Number.isFinite(x) ? nf(x, 0) + ' %' : '—';
      }
      const net = root.querySelector(`[data-gnet="${i}"]`);
      if (net) net.textContent = ok !== false && Number.isFinite(n(g.netIn)) ? `↓ ${nf(n(g.netIn), 1)} GiB · ↑ ${nf(n(g.netOut), 1)} GiB` : '';
    });
    if (vms.length) {
      top('guests', `${on}/${vms.length}`, '', '<span>veikia</span>');
      const gc = root.getElementById('gCount');
      if (gc) gc.textContent = `${on} iš ${vms.length} veikia`;
    } else top('guests', '—', '', '');
    // updates
    const ups = L.updates.map((u) => ({ ...u, on: S[u.id]?.state === 'on', busy: !!S[u.id]?.attributes?.in_progress, inst: S[u.id]?.attributes?.installed_version, latest: S[u.id]?.attributes?.latest_version }));
    const pend = ups.filter((u) => u.on);
    top('upd', pend.length ? `${pend.length}` : 'Viskas', '', pend.length ? `<span>${pl(pend.length, 'laukia įdiegimo', 'laukia įdiegimo', 'laukia įdiegimo')}</span>` : `<span>atnaujinta · ${ups.length} ${pl(ups.length, 'komponentas', 'komponentai', 'komponentų')}</span>`, pend.length ? 'warn' : 'ok');
    const sig = JSON.stringify(ups.map((u) => [u.id, u.on, u.busy, u.inst, u.latest]));
    const list = root.getElementById('updList');
    if (list && list._sig !== sig) {
      list._sig = sig;
      const openCats = new Set([...list.querySelectorAll('details[open]')].map((d) => d.dataset.cat));
      const row = (u) => `<div class="upd ${u.on ? 'pending' : ''}" data-uinfo="${esc(u.id)}"><i class="dot ${u.on ? 'warn' : 'ok'}"></i><div class="un"><b>${esc(u.name)}</b><small>${esc(u.cat)}</small></div><span class="ver">${u.on ? `${esc(u.inst || '?')} → <b>${esc(u.latest || '?')}</b>` : esc(u.inst || '')}</span>${u.on && u.canInstall ? (u.busy ? '<button class="mini" disabled>Diegiama…</button>' : `<button class="mini" data-install="${esc(u.id)}">Atnaujinti</button>`) : ''}</div>`;
      const cats = [...new Set(ups.filter((u) => !u.on).map((u) => u.cat))];
      list.innerHTML = (pend.length ? pend.map(row).join('') : '<div class="allgood"><span>✓</span>Viskas atnaujinta</div>')
        + cats.map((c) => { const xs = ups.filter((u) => !u.on && u.cat === c); return `<details class="grp" data-cat="${esc(c)}" ${openCats.has(c) ? 'open' : ''}><summary><span>${esc(c)}</span><small>${xs.length} · naujausia versija</small></summary>${xs.map(row).join('')}</details>`; }).join('');
      const uc = root.getElementById('updCount');
      if (uc) uc.textContent = pend.length ? `${pend.length} ${pl(pend.length, 'laukia', 'laukia', 'laukia')}` : `${ups.length} ${pl(ups.length, 'komponentas', 'komponentai', 'komponentų')}`;
    }
    // storage
    const sl = root.getElementById('storList');
    if (sl && L.storage.length) {
      const html = L.storage.map((x) => {
        const used = n(x.used), tot = n(x.total), pct = Number.isFinite(n(x.pct)) ? n(x.pct) : (used / tot) * 100;
        const c = pct > 90 ? 'var(--orange)' : pct > 75 ? 'var(--gold)' : 'var(--primary)';
        return `<div class="row" style="display:block" data-more="${esc(x.pct || x.used)}"><div style="display:flex;justify-content:space-between;gap:10px"><span>${esc(x.name)}</span><span class="ver">${Number.isFinite(used) ? nf(used, used < 100 ? 1 : 0) : '—'} / ${Number.isFinite(tot) ? nf(tot, tot < 100 ? 1 : 0) : '—'} GiB · <b style="color:${c}">${Number.isFinite(pct) ? nf(pct, 0) + ' %' : '—'}</b></span></div><div class="bar" style="--c:${c}"><i style="width:${Number.isFinite(pct) ? Math.min(100, pct) : 0}%"></i></div></div>`;
      }).join('');
      // rebuild only when something changed: every state update in the house ends up here
      if (sl._html !== html) { sl._html = html; sl.innerHTML = html; sl.querySelectorAll('[data-more]').forEach((el) => el.onclick = () => this._more(el.dataset.more)); }
    }
    // backups
    const bl = root.getElementById('bakList');
    if (bl) {
      const ts = (id) => { const t = id && Date.parse(S[id]?.state); return Number.isFinite(t) ? t : NaN; };
      const rows = [];
      const last = ts(L.backup.last), next = ts(L.backup.next);
      if (L.backup.last) rows.push(['Home Assistant', Number.isFinite(last) ? relT(last) : '—', [Number.isFinite(n(L.backup.size)) ? fmtS(n(L.backup.size), 'MiB') : '', Number.isFinite(next) ? 'kita ' + relT(next) : ''].filter(Boolean).join(' · '), Date.now() - last > 2 * 864e5 ? 'warn' : 'ok', L.backup.last]);
      // Backup status is a "problem" sensor: on = the last backup failed.
      if (node?.lastBackup) { const t = ts(node.lastBackup), bakBad = S[node.backupOk]?.state === 'on'; rows.push(['Proxmox', Number.isFinite(t) ? relT(t) : '—', [Number.isFinite(n(node.backupDur)) ? 'truko ' + durT(n(node.backupDur) * 60000) : '', node.backupOk ? (bakBad ? 'nepavyko' : S[node.backupOk]?.state === 'off' ? 'pavyko' : '') : ''].filter(Boolean).join(' · '), bakBad ? 'bad' : Date.now() - t > 8 * 864e5 ? 'warn' : 'ok', node.lastBackup]); }
      const html = rows.length ? rows.map(([a, b, c, st, id]) => `<div class="upd" data-more="${esc(id)}"><i class="dot ${st}"></i><div class="un"><b>${esc(a)}</b><small>${esc(c)}</small></div><span class="ver"><b>${esc(b)}</b></span></div>`).join('') : '<div class="empty">Atsarginių kopijų sensorių nerasta.</div>';
      if (bl._html !== html) { bl._html = html; bl.innerHTML = html; bl.querySelectorAll('[data-more]').forEach((el) => el.onclick = () => this._more(el.dataset.more)); }
      if (Number.isFinite(last)) top('bak', relT(last), '', `<span>Home Assistant${Number.isFinite(next) ? ' · kita ' + relT(next) : ''}</span>`, Date.now() - last > 2 * 864e5 ? 'warn' : 'ok');
      else top('bak', '—', '', '');
    }
  },
};

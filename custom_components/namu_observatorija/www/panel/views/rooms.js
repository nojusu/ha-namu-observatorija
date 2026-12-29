/* Namų observatorija – Rooms (Kambariai): room cards, lights, scenes; rooms from HA areas.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { ents, esc } = await import(`../util.js${Q}`);

export default {
  _v_rooms() {
    const rooms = this.config.rooms.map((r, i) => {
      const chips = (r.lights || []).map((l) => `<button class="chip" data-toggle="${esc(ents(l).join(','))}" data-light="${esc(ents(l).join(','))}"><i></i><span>${esc(this._lightName(l, r.name))}</span>${ents(l).length > 1 ? `<small style="color:var(--muted)">×${ents(l).length}</small>` : ''}</button>`).join('');
      const sws = (r.switches || []).map((x) => `<button class="chip sw" data-toggle="${esc(x)}" data-light="${esc(x)}"><i></i><span>${esc(this._short(x, r.name))}</span></button>`).join('');
      const extras = (r.extras || []).filter((x) => !(r.switches || []).includes(x)).map((x) => `<button class="chip extra" data-more="${esc(x)}" data-extra="${esc(x)}"><span>${esc(this._short(x, r.name))}</span><small style="color:var(--muted)" data-xs="${esc(x)}"></small></button>`).join('');
      return `<article class="card room d${(i % 6) + 1}">${this._edit('rooms')}<div class="roomhead"><h2>${esc(r.name)}</h2>${(r.lights || []).length ? `<button class="icon-btn" data-roomoff="${i}" title="Išjungti visas šviesas" aria-label="${esc(r.name)}: išjungti visas šviesas">${this._ic('mdi:power', '⏻')}</button>` : ''}</div>
 <div class="meta"><span>Šviesos <b data-roomcount="${i}">—</b></span><span>Galia <b data-roompower="${i}">—</b></span>${r.temperature ? `<span>Temp. <b data-ent="${esc(r.temperature)}" class="val"><b>—</b><small></small></b></span>` : ''}${r.humidity ? `<span>Drėgmė <b data-ent="${esc(r.humidity)}" class="val"><b>—</b><small></small></b></span>` : ''}${r.motion ? `<span data-motion="${esc(r.motion)}">Judesys <b>—</b></span>` : ''}</div>
 ${r.group && this._st(r.group) ? `<div class="rslider" data-rslider="${esc(r.group)}" role="slider" aria-label="${esc(r.name)} ryškumas" tabindex="0"><i class="rfill"></i><span>${this._ic('mdi:brightness-6', '☼')} Ryškumas</span><b>—</b></div>` : ''}
 ${this._sceneRow(r)}
 <div class="chips">${chips || '<span class="note" style="margin:0">Šviesų nepriskirta.</span>'}${sws}${extras}</div></article>`;
    }).join('');
    return `<div class="rooms">${rooms}</div>`;
  },

  /**
   * Scenes for a room: room.scenes if set, otherwise scenes in the room's area (or named after it).
   * Living room and kitchen share their scenes – most "Svetainė" scenes switch both rooms.
   */
  _roomScenes(r) {
    const S = this._hass.states;
    if (Array.isArray(r.scenes) && r.scenes.length) return r.scenes.filter((id) => S[id]);
    const names = [r.name, ...(r.scenes_link || (/virtuv/i.test(r.name) ? ['Svetainė'] : /svetain/i.test(r.name) ? ['Virtuvė'] : []))].map((n) => n.toLowerCase());
    const ent = this._hass.entities || {}, dev = this._hass.devices || {}, areas = this._hass.areas || {};
    return Object.keys(S).filter((id) => {
      if (!id.startsWith('scene.') || /away/i.test(id)) return false;
      const e = ent[id], aid = e?.area_id || (e?.device_id && dev[e.device_id]?.area_id);
      const an = (aid && areas[aid]?.name || '').toLowerCase(), fn = (S[id].attributes.friendly_name || '').toLowerCase();
      return names.some((n) => an === n || fn.startsWith(n) || fn.includes('/' + n));
    });
  },

  _sceneLabel(id, room = '') {
    let n = this._hass.states[id]?.attributes.friendly_name || id;
    if (room && n.length > room.length && n.toLowerCase().startsWith(room.toLowerCase() + ' ') && !/^ [-–] /.test(n.slice(room.length))) n = n.slice(room.length + 1);
    return n.includes(' - ') || n.includes(' – ') ? n.split(/ [-–] /).slice(1).join(' – ') : n;
  },

  _sceneRow(r) {
    const sc = this._roomScenes(r);
    if (!sc.length) return '';
    return `<div class="scenes" data-scenes="${esc(sc.join(','))}">${sc.map((id) => `<button class="scn" data-scene="${esc(id)}">${esc(this._sceneLabel(id, r.name))}</button>`).join('')}</div>`;
  },

  /** The scene of a group that was activated last (and within 12 h) is shown as current. */
  _refreshScenes(root) {
    root.querySelectorAll('[data-scenes]').forEach((row) => {
      let best = null, bt = 0;
      for (const id of row.dataset.scenes.split(',')) { const t = Date.parse(this._hass.states[id]?.state); if (t > bt) { bt = t; best = id; } }
      if (Date.now() - bt > 12 * 3600e3) best = null;
      row.querySelectorAll('[data-scene]').forEach((b) => b.classList.toggle('on', b.dataset.scene === best));
    });
  },

  /** Display name for a light or a light group (common prefix: "Didelis kvadratas 1/2" → "Didelis kvadratas"). */
  _lightName(l, roomName) {
    const ids = ents(l);
    if (ids.length < 2) return this._short(ids[0], roomName);
    const names = ids.map((e) => this._short(e, roomName));
    let pre = names[0];
    for (const n of names) while (pre && !n.startsWith(pre)) pre = pre.slice(0, -1);
    pre = pre.replace(/[\s·\-]+(Light)?\s*\d*$/i, '').trim();
    return pre.length >= 3 ? pre : names.join(' + ');
  },

  _short(id, roomName) {
    let n = this._name(id);
    const stem = (roomName || '').toLowerCase().slice(0, 5);
    if (stem.length >= 4) {
      const parts = n.split(' ');
      if (parts.length > 2 && parts.slice(0, 3).join(' ').toLowerCase().includes(stem.slice(0, 4))) {
        const rest = n.replace(/^\S+\s+\S*(miegam|kambar|vonio|virtuv|svetain|korido|tambūr)\S*\s*/i, '');
        if (rest && rest !== n) n = rest.charAt(0).toUpperCase() + rest.slice(1);
      }
    }
    return n.replace(/ Light (\d)$/, ' · $1');
  },

  _roomsFromAreas() {
    const h = this._hass;
    if (!h.areas || !h.entities) return [];
    const devArea = (dev) => h.devices?.[dev]?.area_id;
    const areaOf = (eid) => { const e = h.entities[eid]; return e ? (e.area_id || devArea(e.device_id)) : undefined; };
    return Object.values(h.areas).map((a) => {
      const ents = Object.keys(h.states).filter((e) => areaOf(e) === a.area_id && !h.entities[e]?.hidden);
      const dc = (e) => h.states[e].attributes.device_class;
      const lights = ents.filter((e) => e.startsWith('light.') && !h.states[e].attributes.entity_id); // skip light groups
      return {
        name: a.name,
        lights,
        power: ents.filter((e) => e.startsWith('sensor.') && dc(e) === 'power'),
        temperature: ents.find((e) => e.startsWith('sensor.') && dc(e) === 'temperature' && !/device|įrenginio|_device_temperature/.test(e)) || '',
        humidity: ents.find((e) => e.startsWith('sensor.') && dc(e) === 'humidity') || '',
        motion: ents.find((e) => e.startsWith('binary_sensor.') && ['motion', 'occupancy'].includes(dc(e))) || '',
        extras: ents.filter((e) => /^(media_player|vacuum|camera|climate|cover|lock)\./.test(e)),
      };
    }).filter((r) => r.lights.length || r.temperature || r.extras.length);
  },
};

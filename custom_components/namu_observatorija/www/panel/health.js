/* Namų observatorija – System health alerts: disks filling up, cameras offline, entities with stale data.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. Every check is found
 * automatically from entity ids (Proxmox VE, System Monitor, Frigate) and tuned in Settings → Pranešimai. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { esc, nf, relT, durT } = await import(`./util.js${Q}`);

const num = (s) => { const v = parseFloat(s?.state); return Number.isFinite(v) ? v : NaN; };
const lc = (s) => Date.parse(s?.last_changed);
const lu = (s) => Date.parse(s?.last_updated || s?.last_changed);
const relSpan = (t) => `<span data-rel="${t}">${relT(t)}</span>`;

export default {
  /** Health settings with defaults filled in (numbers may be stored as text by the settings form). */
  _health() {
    const h = this.config.health || {};
    const n = (v, d) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };
    return {
      disk: h.disk !== false, diskWarn: n(h.disk_warn, 85), diskBad: n(h.disk_bad, 95),
      cameras: h.cameras !== false, camMin: n(h.camera_minutes, 5),
      stale: (h.stale || []).filter((x) => x && x.entity).map((x) => ({ entity: x.entity, hours: n(x.hours, 6), name: x.name || '' })),
    };
  },

  /** Disk-like usages in %: Proxmox storages and guest disks, System Monitor disks, any *_disk_usage_percentage. */
  _diskUsages() {
    const S = this._hass.states, out = [], px = this._proxmox();
    for (const x of px.storage) if (x.pct) out.push({ id: x.pct, pct: num(S[x.pct]), name: x.name, src: 'Proxmox' });
    for (const g of px.guests) if (g.disk) out.push({ id: g.disk, pct: this._diskPct(g), name: g.name, src: 'Proxmox' });
    for (const [id, s] of Object.entries(S)) {
      if (!id.startsWith('sensor.') || px.ids.has(id)) continue;
      const fn = s.attributes.friendly_name || id;
      if (/^sensor\.storage_.+_storage_usage_percentage$/.test(id)) {
        out.push({ id, pct: num(s), name: (fn.match(/\(([^)]+)\)/) || [0, id.slice(15, -25)])[1], src: 'Proxmox' });
      } else if (/_disk_usage$/.test(id) && S[id.replace(/_disk_usage$/, '_max_disk_usage')]) {
        // Proxmox VE guest/node: used and size of the root disk
        const max = num(S[id.replace(/_disk_usage$/, '_max_disk_usage')]), used = num(s);
        if (max > 0) out.push({ id, pct: (used / max) * 100, name: (fn === id ? '' : fn.replace(/\s*(Disko naudojimas|Disk usage)$/i, '').trim()) || id.slice(7, -11), src: 'Proxmox' });
      } else if ((/disk_use_percent|disk_usage_percent|_disk_usage_percentage$/.test(id)) && s.attributes.unit_of_measurement === '%') {
        out.push({ id, pct: num(s), name: fn.replace(/\s*(Disk usage|Disk use|Disko naudojimas)\s*/i, ' ').trim(), src: 'Diskas' });
      }
    }
    return out.filter((d) => Number.isFinite(d.pct));
  },

  _healthAlerts() {
    const S = this._hass.states, H = this._health(), out = [], now = Date.now();
    if (H.disk) {
      for (const d of this._diskUsages()) {
        if (d.pct < H.diskWarn) continue;
        out.push({ id: 'disk' + d.id, title: `${d.name}: diskas ${d.pct >= 99.5 ? 'pilnas' : 'pildosi'}`, sub: `užimta ${nf(d.pct, 0)} %`, icon: 'mdi:harddisk', level: d.pct >= H.diskBad ? 'bad' : 'warn', more: d.id, go: 'labs', since: lc(S[d.id]) });
      }
    }
    if (H.cameras && this._cameras) {
      for (const c of this._cameras()) {
        const st = S[c.entity], fps = S[`sensor.${c.obj}_camera_fps`];
        let since = NaN, why = '';
        if (st && st.state === 'unavailable') { since = lc(st); why = 'nepasiekiama'; }
        else if (fps && (fps.state === 'unavailable' || num(fps) === 0)) { since = lc(fps); why = 'Frigate negauna vaizdo (0 kadrų/s)'; }
        if (!why || !(now - since >= H.camMin * 60e3)) continue;
        out.push({ id: 'camoff' + c.entity, title: `${c.name}: kamera neprisijungusi`, sub: `${why} · ${relSpan(since)}`, icon: 'mdi:cctv-off', level: 'warn', go: 'security', since });
      }
    }
    for (const x of H.stale) {
      const st = S[x.entity];
      const name = x.name || this._name(x.entity);
      if (!st) { out.push({ id: 'stale' + x.entity, title: `${name}: nerastas`, sub: esc(x.entity), icon: 'mdi:help-circle-outline', level: 'warn', since: 0 }); continue; }
      const bad = ['unavailable', 'unknown'].includes(st.state);
      const t = bad ? lc(st) : lu(st), age = now - t;
      if (!(age >= x.hours * 36e5)) continue;
      out.push({ id: 'stale' + x.entity, title: `${name}: ${bad ? 'nėra duomenų' : 'seni duomenys'}`, sub: `${bad ? 'nepasiekiamas' : 'paskutinė reikšmė ' + this._fmtTpl('{state}', x.entity)} · ${esc(durT(age))}`, icon: 'mdi:timer-sand', level: 'warn', more: x.entity, since: t });
    }
    return out;
  },
};

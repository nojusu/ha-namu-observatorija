/* Namų observatorija – Finds Proxmox VE nodes, guests and storages.
 * Methods of the panel element; mixed into its class in observatorija-panel.js.
 *
 * Entity ids depend on the HA language at the time an entity was created (sensor.x_cpu_usage or
 * sensor.x_procesoriaus_naudojimas), so entities of the Proxmox VE integration are recognised by the
 * entity registry: device + translation key. Views fall back to entity ids when this finds nothing. */

export default {
  /**
   * { guests, storage, ids }: nodes, VMs and containers; storages; every entity id of the integration.
   * Guest and storage fields hold entity ids, '' when the entity does not exist or is disabled.
   */
  _proxmox() {
    const S = this._hass.states, dev = this._hass.devices || {}, byDev = new Map(), ids = new Set();
    for (const [id, e] of Object.entries(this._hass.entities || {})) {
      if (e?.platform !== 'proxmoxve' || !S[id]) continue;
      ids.add(id);
      if (!e.device_id) continue;
      const dc = S[id].attributes.device_class;
      // The uptime sensor has no translation key: its name comes from the device class.
      const key = e.translation_key || (['uptime', 'timestamp'].includes(dc) ? 'uptime' : '');
      if (!key) continue;
      if (!byDev.has(e.device_id)) byDev.set(e.device_id, {});
      byDev.get(e.device_id)[(id.startsWith('binary_sensor.') ? 'b:' : '') + key] = id;
    }
    const guests = [], storage = [];
    for (const [d, k] of byDev) {
      const name = dev[d]?.name_by_user || dev[d]?.name || '';
      if (k.storage_used || k.storage_used_percentage) {
        const pct = k.storage_used_percentage || '', used = k.storage_used || '';
        storage.push({ pct, used, total: k.storage_total || '', name: (name.match(/^Storage \((.+)\)$/) || [0, name || pct || used])[1] });
        continue;
      }
      const kind = ['node', 'vm', 'container'].find((t) => k[`${t}_cpu`]);
      if (!kind) continue;
      const g = (x) => k[`${kind}_${x}`] || '';
      guests.push({
        kind, node: kind === 'node', name: name || g('cpu'),
        cpu: g('cpu'), cores: g('max_cpu'), mem: g('memory_percentage'), memU: g('memory'), memM: g('max_memory'),
        disk: g('disk'), diskM: g('max_disk'), netIn: g('netin'), netOut: g('netout'),
        status: g('status') || k['b:status'] || '', uptime: k.uptime || '',
        lastBackup: g('backup_last_backup'), backupDur: g('backup_duration'), backupOk: k['b:node_backup_status'] || '',
      });
    }
    storage.sort((a, b) => a.name.localeCompare(b.name));
    return { guests, storage, ids };
  },

  /** Used part of a guest's root disk in %. Proxmox reports 0 used for VMs (it cannot see inside), so that is unknown. */
  _diskPct(g) {
    const used = this._num(g.disk);
    return used > 0 ? (used / this._num(g.diskM)) * 100 : NaN;
  },
};

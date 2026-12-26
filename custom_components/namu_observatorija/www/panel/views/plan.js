/* Namų observatorija – Floor plan (Planas): mounts the floorplan editor from floorplan.js.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */

export default {
  _v_plan() {
    const has = !!this.config.floorplan;
    const dirty = !!this._planDraft;
    return `
${(this._editing || dirty) ? `<div class="card" style="padding:14px 18px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
 <span class="msg" id="planMsg">${dirty ? 'Plane yra neišsaugotų pakeitimų.' : 'Redagavimo režimas: pridėk baldus, šviesas ir sensorius.'}</span>
 <div class="actions">${dirty ? '<button id="planCancel">Atšaukti</button>' : ''}<label class="button" style="font-size:11px;padding:7px 10px">Importuoti planą<input type="file" id="planImport" accept=".json" hidden></label>${has || dirty ? '<button id="planExport">Eksportuoti planą</button>' : ''}<button class="primary" id="planSave" ${dirty ? '' : 'disabled'} style="${dirty ? 'background:#414659;border-color:#8b90a5' : ''}">Išsaugoti planą</button></div></div>` : ''}
<div id="fpHost"></div>
`;
  },

  _mountPlan() {
    const host = this.shadowRoot.getElementById('fpHost');
    if (!host) return;
    const fp = document.createElement('observatorija-floorplan');
    const admin = this._hass.user?.is_admin;
    fp.height = this._narrow || innerWidth < 870 ? '70vh' : 'calc(100vh - 330px)';
    fp.rooms = this.config.rooms;
    fp.editable = !!admin && (this._editing || !this.config.floorplan);
    fp.plan = this._planDraft || this.config.floorplan || null;
    host.append(fp);
    fp.hass = this._hass;
    fp.addEventListener('plan-toggle', (e) => { e.preventDefault(); this._toggle(e.detail.ids.join(',')); });
    fp.addEventListener('plan-changed', (e) => {
      this._planDraft = e.detail.plan;
      const m = this.shadowRoot.getElementById('planMsg'), sv = this.shadowRoot.getElementById('planSave');
      if (!m || !sv) { this._render(); return; }
      m.textContent = 'Plane yra neišsaugotų pakeitimų.';
      sv.disabled = false; sv.style.background = '#414659'; sv.style.borderColor = '#8b90a5';
    });
    const save = this.shadowRoot.getElementById('planSave');
    if (save) save.onclick = async () => {
      try {
        const plan = this._planDraft;
        await this._saveLayout((latest) => ({ ...latest, floorplan: plan }));
        this._planDraft = null; this._render();
      } catch (err) { const m = this.shadowRoot.getElementById('planMsg'); if (m) m.textContent = 'Nepavyko išsaugoti: ' + (err.message || err.code || err); }
    };
    const cancel = this.shadowRoot.getElementById('planCancel');
    if (cancel) cancel.onclick = () => { this._planDraft = null; this._render(); };
    const imp = this.shadowRoot.getElementById('planImport');
    if (imp) imp.onchange = async (e) => {
      try {
        const j = JSON.parse(await e.target.files[0].text());
        if (!j.walls || !j.rooms) throw new Error('trūksta walls/rooms');
        j.items ||= []; this._planDraft = j; this._render();
      } catch (err) { const m = this.shadowRoot.getElementById('planMsg'); if (m) m.textContent = 'Netinkamas failas: ' + err.message; }
    };
    const exp = this.shadowRoot.getElementById('planExport');
    if (exp) exp.onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(this._planDraft || this.config.floorplan, null, 1)], { type: 'application/json' }));
      a.download = 'observatorija-planas.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
  },
};

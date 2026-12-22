/* Namų observatorija – Loading and saving the layout (config/get, config/save).
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { WS } = await import(`./const.js${Q}`);
const { clone, mergeDefaults, mergeDraft } = await import(`./util.js${Q}`);

const isEmpty = (o) => !o || !Object.keys(o).length;

export default {
  /** The layout stored on the server right now ({} on a fresh install). Throws when it cannot be read. */
  async _fetchLayout() {
    return this._migrateLegacy(await this._hass.callWS({ type: `${WS}/config/get` }));
  },

  /** Read the layout into this.config. On failure (e.g. HA still starting) show defaults and keep retrying. */
  async _loadLayout() {
    try {
      const stored = await this._fetchLayout();
      const cfg = mergeDefaults(stored);
      // First run: suggest rooms from HA areas (kept only if the user saves).
      if (isEmpty(stored) && !cfg.rooms.length) cfg.rooms = this._roomsFromAreas();
      this._setConfig(cfg);
      return true;
    } catch (e) {
      this._loadError = e?.message || e?.code || String(e);
      this.config ||= mergeDefaults({});
      this._retryLoad();
      return false;
    }
  },

  _retryLoad() {
    if (!this.isConnected) return; // connectedCallback starts it again
    clearTimeout(this._retryTimer);
    this._retryDelay = Math.min((this._retryDelay || 2000) * 1.5, 30000);
    this._retryTimer = setTimeout(async () => {
      if (this._loadError && await this._loadLayout()) this._render();
    }, this._retryDelay);
  },

  /** Use a layout known to be on the server. Unsaved edits in Settings are carried over onto it. */
  _setConfig(cfg) {
    this.config = cfg;
    this._loadError = null; this._retryDelay = 0; clearTimeout(this._retryTimer);
    if (this._draft) {
      this._draft = mergeDraft(cfg, this._draftBase, this._draft);
      this._draftBase = clone(cfg);
    }
  },

  /**
   * Save a change to the layout. `change` gets the layout as it is on the server now, not as it was when this
   * page was opened, so edits made meanwhile elsewhere are kept. If it cannot be read, nothing is written.
   */
  async _saveLayout(change) {
    const stored = await this._fetchLayout();
    const next = change(isEmpty(stored) ? clone(this.config) : mergeDefaults(stored));
    await this._hass.callWS({ type: `${WS}/config/save`, config: next });
    this._setConfig(mergeDefaults(clone(next)));
  },
};

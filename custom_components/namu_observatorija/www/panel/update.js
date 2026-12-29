/* Namų observatorija – Move an open page to a new version without anyone pressing refresh.
 * Methods of the panel element; mixed into its class in observatorija-panel.js. */
const VERSION = new URL(import.meta.url).searchParams.get('v') || 'dev';
const IDLE_MS = 5000, TRIED = 'observatorija-reloaded-for';

export default {
  /**
   * After an update the server registers the panel again with the new version and HA passes that to open pages.
   * A custom element cannot be defined twice, so only a page reload can start the new code.
   */
  _checkVersion() {
    const v = this._panel?.config?.version;
    if (!v || v === VERSION || VERSION === 'dev' || this._busy()) return;
    // Once per version: if the reload still brings the old files, do not loop.
    try {
      if (sessionStorage.getItem(TRIED) === v) return;
      sessionStorage.setItem(TRIED, v);
    } catch { return; }
    location.reload();
  },

  /** Unsaved edits, an open keypad or a touch a moment ago: a reload would get in the way. */
  _busy() {
    const root = this.shadowRoot;
    return this._editing || !!this._planDraft || !!this._import
      || (!!this._draft && JSON.stringify(this._draft) !== JSON.stringify(this._draftBase))
      || !!root?.activeElement?.matches('input, select, textarea')
      || root?.getElementById('keypad')?.hidden === false
      || Date.now() - (this._touched || 0) < IDLE_MS;
  },
};

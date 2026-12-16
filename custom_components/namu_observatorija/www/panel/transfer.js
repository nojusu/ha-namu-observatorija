/* Namų observatorija – Layout export/import: file format, checks and section-by-section merge.
 * Plain functions (no panel state), used by views/settings.js. */

export const FORMAT = 'namu_observatorija';
export const FORMAT_VERSION = 1;

/** Parts of the layout that can be imported on their own. Keys not listed here go with "everything". */
export const SECTIONS = [
  ['general', 'Antraštė', ['title', 'subtitle']],
  ['slots', 'Sensoriai (energija, šildymas, vėdinimas, valdymas)', ['slots', 'pv']],
  ['rooms', 'Kambariai', ['rooms']],
  ['overview', 'Plytelės ir greiti veiksmai', ['tiles', 'actions']],
  ['alerts', 'Pranešimai', ['alerts', 'alerts_builtin', 'health']],
  ['security', 'Apsauga (kameros)', ['security']],
  ['floorplan', 'Grindų planas', ['floorplan']],
];

// Same shapes the server checks on save (CONFIG_SCHEMA_SAVE in __init__.py), so a bad file is caught before anything changes.
const SHAPES = {
  title: 'string', subtitle: 'string', slots: 'object', security: 'object', iso: 'object',
  pv: 'list', rooms: 'list', actions: 'list', alerts: 'list', tiles: 'list',
  alerts_builtin: 'boolean', health: 'object', floorplan: 'object?',
};

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The file written by "Eksportuoti": the layout plus where and when it came from. */
export function buildExport(config, { version, floorplan = true } = {}) {
  const c = JSON.parse(JSON.stringify(config || {}));
  if (!floorplan) delete c.floorplan;
  return { format: FORMAT, format_version: FORMAT_VERSION, panel_version: version || '', exported_at: new Date().toISOString(), config: c };
}

/** Name for the exported file, e.g. observatorija-2026-12-16.json. */
export function exportName(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `observatorija-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

/**
 * Read an import file. Accepts the export format above and a bare layout (files saved before v0.11).
 * Returns { config, meta } or throws an Error with a Lithuanian message.
 */
export function parseImport(text) {
  let j;
  try { j = JSON.parse(text); } catch (e) { throw new Error('tai ne JSON failas (' + e.message + ')'); }
  if (!isObj(j)) throw new Error('faile turi būti JSON objektas');
  let config = j, meta = { wrapped: false };
  if ('format' in j || 'config' in j) {
    if (j.format !== FORMAT) throw new Error(`tai ne Observatorijos išdėstymas (format: ${JSON.stringify(j.format ?? null)})`);
    if (typeof j.format_version === 'number' && j.format_version > FORMAT_VERSION) throw new Error(`failas iš naujesnės versijos (${j.panel_version || 'formatas ' + j.format_version}) – pirmiausia atnaujink integraciją`);
    if (!isObj(j.config)) throw new Error('faile nėra išdėstymo (config)');
    config = j.config;
    meta = { wrapped: true, version: j.panel_version || '', exported_at: j.exported_at || '' };
  }
  const errs = checkShape(config);
  if (errs.length) throw new Error(errs.join('; '));
  if (!Object.keys(config).some((k) => k in SHAPES)) throw new Error('faile nėra nė vienos žinomos išdėstymo dalies');
  return { config, meta };
}

/** Type errors in the known top-level keys (empty list = fine). */
export function checkShape(c) {
  const errs = [];
  for (const [k, t] of Object.entries(SHAPES)) {
    if (!(k in c)) continue;
    const v = c[k];
    const ok = t === 'string' ? typeof v === 'string'
      : t === 'boolean' ? typeof v === 'boolean'
        : t === 'object' ? isObj(v)
          : t === 'object?' ? v === null || isObj(v)
            : Array.isArray(v) && v.every(isObj);
    if (!ok) errs.push(`„${k}“ netinkamo tipo`);
  }
  if (isObj(c.slots)) for (const [k, v] of Object.entries(c.slots)) if (typeof v !== 'string') errs.push(`slots.${k} turi būti entity_id tekstas`);
  return errs;
}

/** Every entity_id mentioned anywhere in a layout. */
export function entitiesIn(c) {
  const out = new Set();
  const re = /^[a-z_]+\.[a-z0-9_]+$/;
  const walk = (v, key) => {
    if (typeof v === 'string') { if (re.test(v) && key !== 'icon' && !v.startsWith('mdi.')) out.add(v); return; }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, key)); return; }
    if (isObj(v)) for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(c, '');
  return [...out].sort();
}

/** Short description of what a layout holds, per section (for the import preview). */
export function summarize(c) {
  const n = (a) => (Array.isArray(a) ? a.length : 0);
  return {
    general: c.title ? `„${c.title}“` : '',
    slots: isObj(c.slots) ? Object.values(c.slots).filter(Boolean).length + n(c.pv) : 0,
    rooms: n(c.rooms),
    overview: n(c.tiles) + n(c.actions),
    alerts: n(c.alerts),
    security: isObj(c.security) ? n(c.security.cameras) : 0,
    floorplan: c.floorplan ? 1 : 0,
  };
}

/** Sections the file actually has (so the preview only offers those). */
export function sectionsIn(c) {
  return SECTIONS.filter(([, , keys]) => keys.some((k) => k in c)).map(([k]) => k);
}

/**
 * New layout = current one with the chosen sections taken from the file.
 * With every section the file has chosen, keys outside the sections (e.g. iso) come from the file too.
 */
export function mergeSections(current, incoming, chosen) {
  const out = JSON.parse(JSON.stringify(current || {}));
  const pick = new Set(chosen);
  for (const [k, , keys] of SECTIONS) {
    if (!pick.has(k)) continue;
    for (const key of keys) if (key in incoming) out[key] = JSON.parse(JSON.stringify(incoming[key]));
  }
  if (sectionsIn(incoming).every((k) => pick.has(k))) {
    const known = new Set(SECTIONS.flatMap(([, , keys]) => keys));
    for (const [key, v] of Object.entries(incoming)) if (!known.has(key)) out[key] = JSON.parse(JSON.stringify(v));
  }
  // an imported layout is already in the current format, never run the old-house migration on it
  out.layout_migrated = true;
  return out;
}

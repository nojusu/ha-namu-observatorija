/*
 * Namų observatorija – floorplan element + Lovelace card.
 * <observatorija-floorplan>: renders walls/rooms/doors/windows from an extracted plan,
 * live lights & sensors, and (when editable) lets you place prefabs, lights and sensors.
 * <observatorija-floorplan-card>: read-only card for any dashboard (loads plan from the integration).
 * All plan coordinates are centimetres, y pointing down.
 */
const FP_WS = 'namu_observatorija';
const fpEsc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fpClone = (o) => JSON.parse(JSON.stringify(o));
const fpNf = (n, d) => (Math.abs(n) < 0.5 * Math.pow(10, -d) ? 0 : n).toLocaleString('lt-LT', { minimumFractionDigits: d, maximumFractionDigits: d });
const uid = () => Math.random().toString(36).slice(2, 9);
const ents = (x) => (Array.isArray(x) ? x : x ? [x] : []);

/* ------------------------------------------------------------- prefabs */
// Each draw(w, d) returns SVG markup centred at 0,0 (cm). Classes: f = furniture body, l = detail line.
const R = (x, y, w, h, r = 0, cls = 'f') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const L = (x1, y1, x2, y2, cls = 'l') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
const C = (cx, cy, r, cls = 'l') => `<circle class="${cls}" cx="${cx}" cy="${cy}" r="${r}"/>`;
const E = (cx, cy, rx, ry, cls = 'l') => `<ellipse class="${cls}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
function bed(w, d) {
  const x = -w / 2, y = -d / 2, pw = w > 120 ? (w - 30) / 2 : w - 20;
  let s = R(x, y, w, d, 4) + R(x, y, w, 8, 2, 'l');
  if (w > 120) s += R(x + 10, y + 14, pw, 30, 8, 'l') + R(x + 20 + pw, y + 14, pw, 30, 8, 'l');
  else s += R(x + 10, y + 14, pw, 30, 8, 'l');
  s += `<path class="l" d="M${x} ${y + 60} L${-x} ${y + 60} M${x} ${y + 60} L${x + 30} ${y + 85} L${-x} ${y + 85}"/>`;
  return s;
}
function chairsAround(w, d) {
  let s = ''; const n = Math.max(1, Math.round(w / 60));
  for (let i = 0; i < n; i++) { const cx = -w / 2 + (w / n) * (i + 0.5); s += R(cx - 20, -d / 2 - 32, 40, 38, 6, 'f') + R(cx - 20, d / 2 - 6, 40, 38, 6, 'f'); }
  return s;
}
export const PREFABS = {
  bed_90: { label: 'Lova 90', cat: 'Miegamasis', w: 90, d: 200, draw: bed },
  bed_140: { label: 'Lova 140', cat: 'Miegamasis', w: 140, d: 200, draw: bed },
  bed_160: { label: 'Lova 160', cat: 'Miegamasis', w: 160, d: 200, draw: bed },
  bed_180: { label: 'Lova 180', cat: 'Miegamasis', w: 180, d: 200, draw: bed },
  nightstand: { label: 'Naktinė spintelė', cat: 'Miegamasis', w: 45, d: 40, draw: (w, d) => R(-w / 2, -d / 2, w, d, 3) + L(-w / 2 + 5, 0, w / 2 - 5, 0) + C(0, -d / 4 + 2, 3) },
  wardrobe: { label: 'Spinta', cat: 'Miegamasis', w: 200, d: 60, draw: (w, d) => { let s = R(-w / 2, -d / 2, w, d, 2) + L(-w / 2 + 6, 0, w / 2 - 6, 0); const n = Math.max(1, Math.round(w / 50)); for (let i = 1; i < n; i++) s += L(-w / 2 + (w / n) * i, d / 2 - 4, -w / 2 + (w / n) * i, d / 2); return s; } },
  dresser: { label: 'Komoda', cat: 'Miegamasis', w: 120, d: 45, draw: (w, d) => { let s = R(-w / 2, -d / 2, w, d, 2); for (let i = 1; i < 3; i++) s += L(-w / 2 + (w / 3) * i, -d / 2, -w / 2 + (w / 3) * i, d / 2); return s; } },
  sofa: { label: 'Sofa', cat: 'Svetainė', w: 220, d: 95, draw: (w, d) => R(-w / 2, -d / 2, w, d, 10) + R(-w / 2 + 4, -d / 2 + 4, w - 8, 22, 8, 'l') + R(-w / 2 + 4, -d / 2 + 26, 20, d - 30, 6, 'l') + R(w / 2 - 24, -d / 2 + 26, 20, d - 30, 6, 'l') + L(0, -d / 2 + 26, 0, d / 2 - 4) },
  sofa_corner: { label: 'Kampinė sofa', cat: 'Svetainė', w: 260, d: 180, draw: (w, d) => `<path class="f" d="M${-w / 2} ${-d / 2} H${w / 2} V${-d / 2 + 95} H${-w / 2 + 95} V${d / 2} H${-w / 2}Z"/>` + `<path class="l" d="M${-w / 2 + 25} ${d / 2} V${-d / 2 + 25} H${w / 2}"/>` },
  armchair: { label: 'Fotelis', cat: 'Svetainė', w: 85, d: 85, draw: (w, d) => R(-w / 2, -d / 2, w, d, 12) + R(-w / 2 + 4, -d / 2 + 4, w - 8, 20, 8, 'l') },
  coffee_table: { label: 'Kavos staliukas', cat: 'Svetainė', w: 110, d: 60, draw: (w, d) => R(-w / 2, -d / 2, w, d, 8) },
  tv: { label: 'Televizorius', cat: 'Svetainė', w: 145, d: 40, draw: (w, d) => R(-w / 2, -d / 2, w, d, 2) + R(-w / 2 + 5, -d / 2 + 4, w - 10, 6, 1, 'l') },
  rug: { label: 'Kilimas', cat: 'Svetainė', w: 200, d: 140, draw: (w, d) => `<rect class="rug" x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" rx="4"/>` },
  shelf: { label: 'Lentyna', cat: 'Svetainė', w: 100, d: 35, draw: (w, d) => { let s = R(-w / 2, -d / 2, w, d, 1); for (let x = -w / 2 + 25; x < w / 2; x += 25) s += L(x, -d / 2, x, d / 2); return s; } },
  plant: { label: 'Augalas', cat: 'Svetainė', w: 50, d: 50, draw: (w) => C(0, 0, w / 2, 'f') + C(-w / 6, -w / 8, w / 5) + C(w / 6, w / 10, w / 5) + C(0, 0, w / 10) },
  dining: { label: 'Valgomojo stalas', cat: 'Virtuvė', w: 180, d: 90, draw: (w, d) => chairsAround(w, d) + R(-w / 2, -d / 2, w, d, 4) },
  table_round: { label: 'Apvalus stalas', cat: 'Virtuvė', w: 110, d: 110, draw: (w) => C(0, 0, w / 2, 'f') },
  kitchen_base: { label: 'Apatinės spintelės', cat: 'Virtuvė', w: 240, d: 60, draw: (w, d) => { let s = R(-w / 2, -d / 2, w, d, 1) + L(-w / 2, d / 2 - 4, w / 2, d / 2 - 4); for (let x = -w / 2 + 60; x < w / 2 - 1; x += 60) s += L(x, -d / 2, x, d / 2); return s; } },
  kitchen_upper: { label: 'Viršutinės spintelės', cat: 'Virtuvė', w: 240, d: 35, draw: (w, d) => `<rect class="dash" x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}"/>` + `<path class="dash" d="M${-w / 2} ${-d / 2} L${w / 2} ${d / 2} M${w / 2} ${-d / 2} L${-w / 2} ${d / 2}"/>` },
  fridge: { label: 'Šaldytuvas', cat: 'Virtuvė', w: 60, d: 65, draw: (w, d) => R(-w / 2, -d / 2, w, d, 3) + L(-w / 2, d / 2 - 6, w / 2, d / 2 - 6) + `<text class="t" x="0" y="4" text-anchor="middle">Š</text>` },
  stove: { label: 'Kaitlentė', cat: 'Virtuvė', w: 60, d: 52, draw: (w, d) => R(-w / 2, -d / 2, w, d, 2) + C(-w / 4, -d / 4, 9) + C(w / 4, -d / 4, 7) + C(-w / 4, d / 4, 7) + C(w / 4, d / 4, 9) },
  sink: { label: 'Plautuvė', cat: 'Virtuvė', w: 80, d: 50, draw: (w, d) => R(-w / 2, -d / 2, w, d, 2) + R(-w / 2 + 8, -d / 2 + 10, w - 16, d - 16, 8, 'l') + C(0, -d / 2 + 5, 2.5) },
  dishwasher: { label: 'Indaplovė', cat: 'Virtuvė', w: 60, d: 60, draw: (w, d) => R(-w / 2, -d / 2, w, d, 2) + L(-w / 2 + 6, d / 2 - 8, w / 2 - 6, d / 2 - 8) + `<text class="t" x="0" y="4" text-anchor="middle">IP</text>` },
  oven: { label: 'Orkaitė', cat: 'Virtuvė', w: 60, d: 60, draw: (w, d) => R(-w / 2, -d / 2, w, d, 2) + R(-w / 2 + 8, -d / 2 + 14, w - 16, d - 22, 3, 'l') },
  bathtub: { label: 'Vonia', cat: 'Vonia', w: 170, d: 75, draw: (w, d) => R(-w / 2, -d / 2, w, d, 6) + R(-w / 2 + 8, -d / 2 + 8, w - 16, d - 16, 28, 'l') + C(w / 2 - 22, 0, 3) },
  shower: { label: 'Dušas', cat: 'Vonia', w: 90, d: 90, draw: (w, d) => R(-w / 2, -d / 2, w, d, 2) + L(-w / 2, -d / 2, w / 2, d / 2) + L(w / 2, -d / 2, -w / 2, d / 2) + C(0, 0, 4) },
  wc: { label: 'Unitazas', cat: 'Vonia', w: 40, d: 65, draw: (w, d) => R(-w / 2, -d / 2, w, 16, 3) + E(0, 8, w / 2 - 2, d / 2 - 12, 'f') + E(0, 10, w / 2 - 9, d / 2 - 20) },
  washbasin: { label: 'Praustuvas', cat: 'Vonia', w: 60, d: 45, draw: (w, d) => R(-w / 2, -d / 2, w, d, 4) + E(0, 2, w / 2 - 9, d / 2 - 9) + C(0, -d / 2 + 6, 2.5) },
  washer: { label: 'Skalbimo mašina', cat: 'Vonia', w: 60, d: 60, draw: (w, d) => R(-w / 2, -d / 2, w, d, 3) + C(0, 3, w / 2 - 12) + L(-w / 2, -d / 2 + 10, w / 2, -d / 2 + 10) },
  dryer: { label: 'Džiovyklė', cat: 'Vonia', w: 60, d: 60, draw: (w, d) => R(-w / 2, -d / 2, w, d, 3) + C(0, 3, w / 2 - 12) + C(0, 3, w / 2 - 20) },
  desk: { label: 'Rašomasis stalas', cat: 'Darbo', w: 140, d: 70, draw: (w, d) => R(-w / 2, -d / 2, w, d, 2) + R(-w / 4, -d / 2 + 6, w / 2, 4, 1, 'l') },
  office_chair: { label: 'Biuro kėdė', cat: 'Darbo', w: 55, d: 55, draw: (w) => C(0, 4, w / 2 - 4, 'f') + R(-w / 2 + 6, -w / 2, w - 12, 10, 4, 'f') },
  car: { label: 'Automobilis', cat: 'Kita', w: 185, d: 470, draw: (w, d) => R(-w / 2, -d / 2, w, d, 40) + R(-w / 2 + 15, -d / 2 + 110, w - 30, 70, 14, 'l') + R(-w / 2 + 18, d / 2 - 150, w - 36, 50, 12, 'l') },
  tank: { label: 'Karšto vandens talpa', cat: 'Kita', w: 60, d: 60, draw: (w) => C(0, 0, w / 2, 'f') + C(0, 0, w / 2 - 8) },
  hrv: { label: 'Rekuperatorius', cat: 'Kita', w: 80, d: 60, draw: (w, d) => R(-w / 2, -d / 2, w, d, 3) + L(-w / 2, -d / 2, w / 2, d / 2) + L(w / 2, -d / 2, -w / 2, d / 2) },
  ap: { label: 'WiFi AP', cat: 'Kita', w: 24, d: 24, draw: (w) => C(0, 0, w / 2, 'f') + `<path class="l" d="M${-w * 0.9} ${-w * 0.35} A ${w} ${w} 0 0 1 ${w * 0.9} ${-w * 0.35} M${-w * 1.25} ${-w * 0.7} A ${w * 1.45} ${w * 1.45} 0 0 1 ${w * 1.25} ${-w * 0.7}"/>` + C(0, 0, 3) },
  box: { label: 'Stačiakampis', cat: 'Kita', w: 100, d: 60, draw: (w, d) => R(-w / 2, -d / 2, w, d, 2) },
};
const LIGHTS = {
  point: { label: 'Šviestuvas', w: 30, d: 30 },
  strip: { label: 'LED juosta', w: 200, d: 8 },
  path: { label: 'LED kontūras', w: 200, d: 8 },
};

/* ----------------------------------------------------------------- CSS */
const FP_CSS = `
:host{display:block;position:relative;--fp-bg:var(--md-sys-color-surface-container-lowest,#0b0e17);--fp-wall:var(--md-sys-color-on-surface-variant,#c1c5dd);--fp-room:var(--md-sys-color-surface-container,#1d1f29);--fp-line:var(--md-sys-color-outline-variant,#414659);--fp-text:var(--md-sys-color-on-surface,#e1e1ef);--fp-muted:var(--md-sys-color-on-surface-variant,#c1c5dd);--fp-accent:var(--md-sys-color-primary,#5dd5fb);--fp-on-accent:var(--md-sys-color-on-primary,#003543);--fp-surface:var(--md-sys-color-surface-container-high,#272a34);color:var(--fp-text);font:13px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}
*{box-sizing:border-box}
.stage{position:relative;width:100%;height:var(--fp-height,620px);background:var(--fp-bg);border-radius:24px;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
svg.plan{width:100%;height:100%;display:block;cursor:grab}
svg.plan.dragging{cursor:grabbing}
.room{fill:var(--fp-room);stroke:none;transition:fill 1.2s}
.room.lit{fill:#2a2620}
.room.sel{stroke:var(--fp-accent);stroke-width:2;vector-effect:non-scaling-stroke;stroke-dasharray:6 4}
.wall{fill:var(--fp-wall);fill-rule:evenodd}
.win{stroke:#b5c4ff;stroke-width:1.4;vector-effect:non-scaling-stroke}
.door{fill:none;stroke:#6b7189;stroke-width:1;vector-effect:non-scaling-stroke;stroke-dasharray:3 3}
.rname{fill:var(--fp-muted);font:500 26px 'Google Sans',Roboto,sans-serif;letter-spacing:.3px;pointer-events:none;opacity:.7}
.rval{fill:var(--fp-text);font:30px 'Google Sans',Roboto,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;pointer-events:none}
.item .f{fill:#272a34;stroke:#a9aec4;stroke-width:1.1;vector-effect:non-scaling-stroke}
.item .l{fill:none;stroke:#8b90a5;stroke-width:1;vector-effect:non-scaling-stroke}
.item .dash{fill:none;stroke:#8b90a5;stroke-width:1;stroke-dasharray:4 3;vector-effect:non-scaling-stroke}
.item .rug{fill:#222532;stroke:#414659;stroke-width:1;stroke-dasharray:2 3;vector-effect:non-scaling-stroke}
.item .t{fill:#a9aec4;font:11px ui-monospace,monospace}
.item.sel .f,.item.sel .rug{stroke:var(--fp-accent)}
.edit .item{cursor:move}
.view .item.furn{pointer-events:none;opacity:.42}
.view.nofurn .item.furn{display:none}
.view .item.furn .f{fill:none}
.view .rname{opacity:.55}
.hit{fill:transparent;stroke:none}
.light .core{fill:#32343f;stroke:#8b90a5;stroke-width:1;vector-effect:non-scaling-stroke;transition:fill .6s}
.light.on .core{fill:var(--lc,#ffd58a);stroke:#fff3d6}
.light .core.line{fill:none;stroke:#414659;stroke-width:var(--sw,8);vector-effect:none}
.light.on .core.line{fill:none;stroke:var(--lc,#ffd58a)}
.light .glow{opacity:0;transition:opacity .8s;pointer-events:none}
.light.on .glow{opacity:var(--lo,.85)}
.light.na .core{stroke-dasharray:2 2;opacity:.5}
.light.sel .core{stroke:var(--fp-accent);stroke-width:2.5}
.view .light,.view .sensor{cursor:pointer}
.sensor rect.pill{fill:#191b25e6;stroke:#414659;vector-effect:non-scaling-stroke}
.sensor text{fill:var(--fp-text);font:20px ui-monospace,monospace}
.sensor.on rect.pill{stroke:var(--fp-accent);fill:#2b2620}
.sensor.sel rect.pill,.sensor.sel .card{stroke:var(--fp-accent);stroke-width:2}
.tcard .card{fill:#191b25ee;stroke:#414659;stroke-width:1;vector-effect:non-scaling-stroke}
.tcard .bar{fill:var(--tc,#b5c4ff)}
.tcard .thermo{fill:none;stroke:var(--tc,#b5c4ff);stroke-width:2.5;vector-effect:non-scaling-stroke}
.tcard .bulb{fill:var(--tc,#b5c4ff)}
.tcard .big{fill:#e1e1ef;font:600 34px -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:-1px}
.tcard .small{fill:var(--fp-muted);font:17px ui-monospace,monospace}
.motion .ring{fill:#191b25ee;stroke:#414659;stroke-width:1;vector-effect:non-scaling-stroke;transition:fill .3s,stroke .3s}
.motion.on .ring{fill:#2b2410;stroke:#e6c77c;filter:url(#ink)}
.motion .eye{fill:none;stroke:#8b90a5;stroke-width:2;vector-effect:non-scaling-stroke}
.motion.on .eye{stroke:#f3dc9c}
.motion .mlbl{fill:var(--fp-muted);font:italic 19px Georgia,'Times New Roman',serif}
.motion.on .mlbl{fill:#f3dc9c}
.motion .fpr{fill:#c8a865;opacity:.1}
.motion .mhit{fill:transparent}
.sel.motion .mhit{stroke:var(--fp-accent,#5dd5fb);stroke-width:2;stroke-dasharray:6 6;vector-effect:non-scaling-stroke}
.motion.on .fpr{animation:mstep 3.6s infinite both;fill:#f0d28a;filter:url(#ink)}
@keyframes mstep{0%{opacity:0}8%{opacity:.95}45%{opacity:.75}75%{opacity:0}100%{opacity:0}}
.device .dbox{fill:#191b25;stroke:#6b7189;stroke-width:1.2;vector-effect:non-scaling-stroke}
.device .dl{fill:none;stroke:#a9aec4;stroke-width:1.6;vector-effect:non-scaling-stroke}
.device .df{fill:#a9aec4}
.device .led{fill:#414659}
.device.on .led{fill:#9fd27a;filter:url(#ink)}
.device.na .led{fill:#ffb38a}
.device .dlbl{fill:var(--fp-muted);font:16px ui-monospace,monospace}
.device.sel .dbox{stroke:var(--fp-accent);stroke-width:2}
.view .device{cursor:pointer}
.handle{fill:var(--fp-accent);stroke:#191b25;stroke-width:1;vector-effect:non-scaling-stroke;cursor:grab}
.rot{fill:#191b25;stroke:var(--fp-accent);stroke-width:1.5;vector-effect:non-scaling-stroke;cursor:grab}
.zoom{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:6px}
.zoom button,.tb button,.tb select,.props button,.props input,.props select{font:inherit;font-size:12px;background:#272a34;color:var(--fp-text);border:1px solid #414659;border-radius:20px;padding:6px 12px;cursor:pointer}
.zoom button{width:40px;height:40px;padding:0;font-size:16px;border-radius:50%;border:0;background:var(--fp-surface)}
button:hover{border-color:#8b90a5}
.tb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.tb .sp{flex:1}
.tb .primary{background:var(--fp-accent);border-color:var(--fp-accent);color:var(--fp-on-accent)}
.palette{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;max-height:118px;overflow:auto;padding:2px}
.palette button{font-size:11px;padding:5px 8px;background:#272a34;color:var(--fp-text);border:1px solid #414659;border-radius:14px;cursor:pointer}
.palette button.cat{background:transparent;border:0;color:var(--fp-accent);font:10px ui-monospace,monospace;letter-spacing:1.5px;cursor:default;padding:5px 2px 5px 8px}
.props{position:absolute;top:10px;left:10px;width:260px;max-width:calc(100% - 20px);background:#191b25f2;border:1px solid #414659;border-radius:16px;padding:12px;display:grid;gap:8px;backdrop-filter:blur(6px);z-index:2}
.props h3{margin:0;font:600 13px -apple-system,sans-serif}
.props label{display:grid;gap:3px;font-size:11px;color:var(--fp-muted)}
.props .row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}
.props input,.props select{width:100%;cursor:text;padding:5px 7px}
.props .btns{display:flex;gap:6px;flex-wrap:wrap}
.tray{position:absolute;top:10px;right:10px;width:230px;max-height:calc(100% - 20px);overflow:auto;background:#191b25f2;border:1px solid #414659;border-radius:16px;padding:10px;z-index:1;font-size:12px}
.tray h4{margin:4px 0 6px;font:10px ui-monospace,monospace;letter-spacing:1.5px;color:var(--fp-accent)}
.tray button{display:block;width:100%;text-align:left;margin-bottom:4px;font-size:11px;padding:5px 7px;background:#272a34;color:var(--fp-text);border:1px solid #414659;border-radius:4px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hint{position:absolute;left:10px;bottom:10px;font:10px ui-monospace,monospace;color:var(--fp-muted);pointer-events:none}
.empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;height:100%;color:var(--fp-muted);text-align:center;padding:20px}
.empty label{background:var(--fp-accent);border:1px solid var(--fp-accent);color:var(--fp-on-accent);padding:8px 14px;border-radius:4px;cursor:pointer}
@media(max-width:700px){.props{top:auto;bottom:54px;left:6px;right:6px;width:auto}.tray{display:none}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition-property:opacity,fill,stroke!important}}
`;

/**
 * Copy of a plan (or scene options) that is safe to draw. Coordinates, ids and types go into the SVG as they are, and
 * the plan can come from an imported file, so characters that could end an attribute are removed from them.
 * Names and labels are kept: they are escaped where they are drawn.
 */
function fpClean(v, key = '') {
  if (typeof v === 'string') return ['name', 'label', 'link'].includes(key) ? v : v.replace(/[<>"'&]/g, '');
  if (Array.isArray(v)) return v.map((x) => fpClean(x));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fpClean(x, k)]));
  return v;
}

/* ------------------------------------------------------------ geometry */
function pip(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function centroid(poly) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const f = poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    a += f; cx += (poly[j][0] + poly[i][0]) * f; cy += (poly[j][1] + poly[i][1]) * f;
  }
  a *= 0.5;
  return a ? [cx / (6 * a), cy / (6 * a)] : poly[0];
}
const ptsAttr = (p) => p.map((q) => q.join(',')).join(' ');
const words = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
const SYN = { wc: 'vonia', dusas: 'vonia', vonia: 'vonia' };

/** Link plan rooms to dashboard rooms by shared words (Svetainė - valgomasis ↔ Svetainė). */
export function autoLink(plan, rooms) {
  const rw = rooms.map((r) => new Set(words(r.name).map((w) => SYN[w] || w)));
  for (const pr of plan.rooms || []) {
    if (pr.link) continue;
    const pw = words(pr.name).map((w) => SYN[w] || w).concat(/wc/i.test(pr.name) ? ['vonia'] : []);
    const idx = rw.findIndex((s) => pw.some((w) => s.has(w)));
    if (idx >= 0) pr.link = rooms[idx].name;
  }
  return plan;
}

/* ------------------------------------------------------------- element */
class ObservatorijaFloorplan extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._vb = null; this._sel = null; this._undo = []; this._pointers = new Map();
    try { this._noFurn = localStorage.getItem('observatorija-nofurn') === '1'; } catch (e) { this._noFurn = false; }
  }
  set hass(h) { const first = !this._hass; this._hass = h; if (first) this._render(); else this._update(); }
  set plan(p) { this._plan = p ? fpClean(p) : null; if (this._plan) { this._plan.items ||= []; if (this._rooms) autoLink(this._plan, this._rooms); } this._vb = null; if (this._hass) this._render(); }
  get plan() { return this._plan; }
  set rooms(r) { this._rooms = r || []; }
  set editable(e) { this._edit = !!e; if (this._hass) this._render(); }
  set height(h) { this.style.setProperty('--fp-height', h); }

  _st(id) { return id ? this._hass?.states[id] : undefined; }
  _sensorKind(id) {
    const s = this._st(ents(id)[0]); const dc = s?.attributes?.device_class;
    if (['motion', 'occupancy', 'presence'].includes(dc) || /judes|motion|occupan/i.test(String(id || ''))) return 'motion';
    if (dc === 'temperature' || s?.attributes?.unit_of_measurement === '°C') return 'temp';
    if (dc === 'humidity') return 'hum';
    return 'other';
  }
  _ago(iso) {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (!Number.isFinite(m)) return '';
    if (m < 1) return 'ką tik';
    if (m < 60) return `prieš ${m} min`;
    const h = Math.round(m / 60);
    return h < 24 ? `prieš ${h} val` : `prieš ${Math.round(h / 24)} d`;
  }
  _changed() {
    this.dispatchEvent(new CustomEvent('plan-changed', { detail: { plan: fpClone(this._plan) }, bubbles: true, composed: true }));
  }
  _snapshot() { this._undo.push(JSON.stringify(this._plan)); if (this._undo.length > 60) this._undo.shift(); }

  /* ---------------------------------------------------------- render */
  _render() {
    const root = this.shadowRoot;
    if (!this._plan) {
      root.innerHTML = `<style>${FP_CSS}</style><div class="stage"><div class="empty"><div>Plano dar nėra.</div>${this._edit ? '<label>Importuoti plano JSON<input type="file" accept=".json" hidden id="imp"></label><div style="font-size:11px">Failą sugeneruoja brėžinių konverteris (house.json).</div>' : '<div>Įkelk planą Observatorijos skydelyje → Planas.</div>'}</div></div>`;
      const imp = root.getElementById('imp');
      if (imp) imp.onchange = async (e) => {
        try {
          const j = JSON.parse(await e.target.files[0].text());
          if (!j.walls || !j.rooms) throw new Error('trūksta walls/rooms');
          j.items ||= []; autoLink(j, this._rooms || []);
          this._plan = fpClean(j); this._render(); this._changed();
        } catch (err) { alert('Netinkamas failas: ' + err.message); }
      };
      return;
    }
    const p = this._plan;
    const pad = 80;
    if (!this._vb) this._vb = { x: -pad, y: -pad, w: p.size[0] + 2 * pad, h: p.size[1] + 2 * pad };
    const cats = {};
    Object.entries(PREFABS).forEach(([k, v]) => (cats[v.cat] ||= []).push([k, v]));
    root.innerHTML = `<style>${FP_CSS}</style>
${this._edit ? `<div class="tb"><button data-add-light="point">💡 Šviestuvas</button><button data-add-light="strip">▬ LED juosta</button><button data-add-sensor>◉ Sensorius</button><button data-add-device>🔌 Įrenginys</button><span class="sp"></span><button id="undo" title="Ctrl+Z">↶ Atšaukti</button><button id="fit">⤢ Visas planas</button></div>
<div class="palette">${Object.entries(cats).map(([c, list]) => `<button class="cat" disabled>${c.toUpperCase()}</button>${list.map(([k, v]) => `<button data-prefab="${k}">${fpEsc(v.label)}</button>`).join('')}`).join('')}</div>` : ''}
<div class="stage">
 <svg class="plan ${this._edit ? 'edit' : 'view'} ${!this._edit && this._noFurn ? 'nofurn' : ''}" id="svg" preserveAspectRatio="xMidYMid meet"><defs id="defs"></defs><g id="world"></g></svg>
 <div class="zoom">${this._edit ? '' : `<button id="zfurn" title="Rodyti / slėpti baldus" aria-label="Baldai">${this._noFurn ? '▢' : '▣'}</button>`}<button id="zin" aria-label="Priartinti">+</button><button id="zout" aria-label="Nutolinti">−</button><button id="zfit" aria-label="Visas planas">⤢</button></div>
 ${this._edit ? '<div class="hint">R – pasukti · Del – ištrinti · Shift – be tinklelio</div>' : ''}
 <div id="props"></div><div id="tray"></div>
</div>`;
    this._drawWorld();
    this._applyVb();
    this._wire();
    this._update();
    this._renderProps();
    this._renderTray();
  }

  _drawWorld() {
    const p = this._plan;
    const world = this.shadowRoot.getElementById('world');
    const rooms = p.rooms.map((r, i) => `<polygon class="room ${this._sel?.type === 'room' && this._sel.i === i ? 'sel' : ''}" data-room="${i}" points="${ptsAttr(r.poly)}"/>`).join('');
    const walls = p.walls.map((w) => `<path class="wall" d="${[w.outer, ...(w.holes || [])].map((ring) => 'M' + ring.map((q) => q.join(' ')).join('L') + 'Z').join('')}"/>`).join('');
    const wins = (p.windows || []).map(([a, b]) => `<line class="win" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`).join('');
    const doors = (p.doors || []).map((c) => `<path class="door" d="M${c[0].join(' ')} C${c[1].join(' ')} ${c[2].join(' ')} ${c[3].join(' ')}"/>`).join('');
    // draw order: furniture under lights, sensors and devices on top
    const rank = { furniture: 0, light: 1, device: 2, sensor: 3 };
    const items = [...p.items].sort((a, b) => (rank[a.kind] ?? 1) - (rank[b.kind] ?? 1)).map((it) => this._itemSvg(it)).join('');
    const labels = p.rooms.map((r, i) => {
      const [cx, cy] = r.label || centroid(r.poly);
      return `<g data-rlabel="${i}"><text class="rname" x="${cx}" y="${cy - 10}" text-anchor="middle">${fpEsc(r.name)}</text><text class="rval" x="${cx}" y="${cy + 30}" text-anchor="middle" data-rval="${i}"></text></g>`;
    }).join('');
    let handles = '';
    if (this._edit && this._sel?.type === 'room') {
      handles = p.rooms[this._sel.i].poly.map((q, k) => `<circle class="handle" data-vtx="${k}" cx="${q[0]}" cy="${q[1]}" r="${Math.max(6, this._vb ? this._vb.w / 160 : 10)}"/>`).join('');
    }
    world.innerHTML = `<g id="rooms">${rooms}</g><g id="items-under">${items}</g><g id="walls">${walls}${wins}${doors}</g><g id="labels">${labels}</g><g id="handles">${handles}</g>`;
    // light glow gradients
    this.shadowRoot.getElementById('defs').innerHTML = p.items.filter((it) => it.kind === 'light').map((it) => `<radialGradient id="g-${it.id}"><stop offset="0" stop-color="#ffd58a" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd58a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient>`).join('') +
      '<filter id="blur" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="14"/></filter>' +
      '<filter id="ink" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
  }

  _itemSvg(it) {
    const sel = this._sel?.type === 'item' && this._sel.id === it.id;
    const tr = `translate(${it.x} ${it.y}) rotate(${it.rot || 0})`;
    let body = '';
    if (it.kind === 'furniture') {
      const pf = PREFABS[it.type] || PREFABS.box;
      body = pf.draw(it.w, it.d);
      return `<g class="item furn ${sel ? 'sel' : ''}" data-item="${it.id}" transform="${tr}">${body}${sel && this._edit ? this._rotHandle(it) : ''}</g>`;
    }
    if (it.kind === 'light') {
      const pl = (it.pts || []).map((q) => q.join(',')).join(' ');
      const glow = it.type === 'path'
        ? `<polyline class="glow" points="${pl}" fill="none" stroke="#ffd58a" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" filter="url(#blur)"/>`
        : it.type === 'strip'
        ? `<rect class="glow" x="${-it.w / 2}" y="-14" width="${it.w}" height="28" rx="14" fill="#ffd58a" filter="url(#blur)"/>`
        : `<circle class="glow" r="${it.glow || 160}" fill="url(#g-${it.id})"/>`;
      const core = it.type === 'path'
        ? `<polyline class="core line" points="${pl}" fill="none" stroke-width="${it.d || 8}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pl}" fill="none" stroke="transparent" stroke-width="56"/>`
        : it.type === 'strip'
        ? `<rect class="hit" x="${-it.w / 2 - 10}" y="-24" width="${it.w + 20}" height="48"/><rect class="core" x="${-it.w / 2}" y="${-it.d / 2}" width="${it.w}" height="${it.d}" rx="${it.d / 2}"/>`
        : `<circle class="hit" r="38"/><circle class="core" r="${it.w / 2}"/>`;
      const nm = ents(it.entity).map((e) => this._st(e)?.attributes?.friendly_name || e).join(' + ') || 'Nepriskirta';
      return `<g class="item light ${sel ? 'sel' : ''}" data-item="${it.id}" data-light="${fpEsc(ents(it.entity).join(','))}" ${it.readonly ? 'data-readonly="1"' : ''} transform="${tr}"><title>${fpEsc(nm)}</title>${glow}${core}${sel && this._edit ? this._rotHandle(it) : ''}</g>`;
    }
    if (it.kind === 'sensor') {
      const kind = this._sensorKind(it.entity);
      const cls = `item sensor ${kind === 'temp' || kind === 'hum' ? 'tcard' : kind} ${sel ? 'sel' : ''}`;
      const base = `class="${cls}" data-item="${it.id}" data-sensor="${fpEsc(it.entity || '')}" data-skind="${kind}" transform="translate(${it.x} ${it.y})"`;
      if (kind === 'motion') {
        let prints = '';
        for (let i = 0; i < 8; i++) {
          const x = -150 + i * 40, y = i % 2 ? 11 : -11;
          prints += `<g class="fpr" style="animation-delay:${(i * 0.32).toFixed(2)}s" transform="translate(${x} ${y}) rotate(90)"><ellipse cx="0" cy="-4" rx="5.5" ry="9"/><ellipse cx="0" cy="9" rx="4" ry="4.5"/></g>`;
        }
        return `<g ${base}><title>${fpEsc(this._st(it.entity)?.attributes.friendly_name || it.entity)}</title><g transform="rotate(${it.rot || 0})">${prints}<rect class="mhit" x="-170" y="-30" width="320" height="60" rx="30"/></g></g>`;
      }
      if (kind === 'temp' || kind === 'hum') {
        return `<g ${base}><rect class="card" x="-78" y="-34" width="156" height="68" rx="14"/><path class="thermo" d="M-56 -18 v24 a8 8 0 1 0 8 0 v-24 a4 4 0 0 0 -8 0Z"/><circle class="bulb" cx="-52" cy="12" r="5"/><rect class="bar" x="-54" y="-4" width="4" height="14" rx="2"/><text class="big" x="-34" y="4">—</text><text class="small" x="-34" y="26"></text>${it.label ? `<text class="small" x="70" y="-14" text-anchor="end">${fpEsc(it.label)}</text>` : ''}</g>`;
      }
      return `<g ${base}><rect class="pill" x="-55" y="-17" width="110" height="34" rx="17"/><text x="0" y="5" text-anchor="middle">—</text></g>`;
    }
    if (it.kind === 'device') {
      const icon = it.icon || 'socket';
      const cam = `<rect class="dl" x="-14" y="-8" width="20" height="16" rx="3"/><path class="dl" d="M6 -3 L15 -8 V8 L6 3"/>`;
      const glyph = icon === 'camera' ? cam : icon === 'router' ? `<rect class="dl" x="-14" y="2" width="28" height="9" rx="2"/><path class="dl" d="M-7 2 V-10 M7 2 V-10"/>` : `<circle class="dl" r="13"/><circle class="df" cx="-5" cy="0" r="2.4"/><circle class="df" cx="5" cy="0" r="2.4"/>`;
      const extra = icon === 'socket' && it.camera ? `<g transform="translate(34 -20) scale(.75)"><rect class="dbox" x="-20" y="-16" width="40" height="32" rx="8"/>${cam}</g>` : '';
      return `<g class="item device ${sel ? 'sel' : ''}" data-item="${it.id}" data-device="${fpEsc(ents(it.entity).join(','))}" transform="translate(${it.x} ${it.y})"><title>${fpEsc(it.label || this._st(ents(it.entity)[0])?.attributes.friendly_name || '')}</title><rect class="dbox" x="-24" y="-24" width="48" height="48" rx="10"/>${glyph}<circle class="led" cx="17" cy="17" r="4"/>${extra}${it.label ? `<text class="dlbl" y="46" text-anchor="middle">${fpEsc(it.label)}</text>` : ''}</g>`;
    }
    return '';
  }
  _rotHandle(it) { const off = (it.d || 30) / 2 + 28; return `<line x1="0" y1="${-it.d / 2}" x2="0" y2="${-off}" class="l" style="stroke:var(--fp-accent)"/><circle class="rot" data-rot="1" cx="0" cy="${-off}" r="9"/>`; }

  _applyVb() {
    const svg = this.shadowRoot.getElementById('svg');
    if (svg && this._vb) svg.setAttribute('viewBox', `${this._vb.x} ${this._vb.y} ${this._vb.w} ${this._vb.h}`);
  }

  /* ------------------------------------------------------ live state */
  _update() {
    const root = this.shadowRoot;
    if (!root || !this._plan || !this._hass) return;
    const litRooms = new Set();
    root.querySelectorAll('[data-light]').forEach((g) => {
      const it = this._plan.items.find((x) => x.id === g.dataset.item);
      const sts = g.dataset.light.split(',').map((e) => this._st(e)).filter(Boolean);
      const s = sts.find((x) => x.state === 'on') || sts[0];
      const on = s?.state === 'on';
      g.classList.toggle('on', on);
      g.classList.toggle('na', !s || sts.every((x) => x.state === 'unavailable'));
      const rgb = s?.attributes?.rgb_color;
      const col = rgb ? `rgb(${rgb.join(',')})` : (s?.attributes?.color_temp_kelvin && s.attributes.color_temp_kelvin > 4500 ? '#e8f0ff' : '#ffd58a');
      g.style.setProperty('--lc', col);
      g.style.setProperty('--lo', on ? (0.35 + 0.65 * ((s.attributes.brightness ?? 255) / 255)).toFixed(2) : 0);
      const glow = g.querySelector('.glow');
      if (glow?.tagName === 'rect') glow.setAttribute('fill', col);
      if (glow?.tagName === 'polyline') glow.setAttribute('stroke', col);
      const grad = root.getElementById('g-' + it?.id);
      if (grad) grad.querySelectorAll('stop').forEach((st) => st.setAttribute('stop-color', col));
      if (on && it) this._plan.rooms.forEach((r, i) => { if (pip([it.x, it.y], r.poly)) litRooms.add(i); });
    });
    root.querySelectorAll('.room').forEach((el) => el.classList.toggle('lit', litRooms.has(+el.dataset.room)));
    root.querySelectorAll('[data-device]').forEach((g) => {
      const sts = g.dataset.device.split(',').map((e) => this._st(e)).filter(Boolean);
      g.classList.toggle('on', sts.some((x) => ['on', 'recording', 'streaming', 'idle', 'playing'].includes(x.state)));
      g.classList.toggle('na', !sts.length || sts.every((x) => x.state === 'unavailable'));
    });
    root.querySelectorAll('[data-skind="motion"]').forEach((g) => {
      const s = this._st(g.dataset.sensor);
      const on = s?.state === 'on';
      g.classList.toggle('on', on);
      const t = g.querySelector('title');
      if (t) t.textContent = `${s?.attributes.friendly_name || g.dataset.sensor}: ${!s ? '—' : on ? 'judesys' : 'ramu · ' + this._ago(s.last_changed)}`;
    });
    root.querySelectorAll('[data-skind="temp"],[data-skind="hum"]').forEach((g) => {
      const s = this._st(g.dataset.sensor);
      const big = g.querySelector('.big'), small = g.querySelector('.small');
      const v = parseFloat(s?.state);
      if (!Number.isFinite(v)) { big.textContent = '—'; small.textContent = ''; return; }
      if (g.dataset.skind === 'temp') {
        big.textContent = fpNf(v, 1) + '°';
        const hid = g.dataset.sensor.replace(/_temperature$/, '_humidity');
        const hv = hid !== g.dataset.sensor ? parseFloat(this._st(hid)?.state) : NaN;
        small.textContent = Number.isFinite(hv) ? `drėgmė ${fpNf(hv, 0)} %` : '';
        g.style.setProperty('--tc', v < 18 ? '#b5c4ff' : v < 21 ? '#5dd5fb' : v < 24 ? '#f5c56b' : '#ffb38a');
        const bar = g.querySelector('.bar'); const h = Math.max(2, Math.min(22, ((v - 10) / 20) * 22));
        bar.setAttribute('y', 10 - h); bar.setAttribute('height', h);
      } else { big.textContent = fpNf(v, 0) + ' %'; small.textContent = 'drėgmė'; g.style.setProperty('--tc', '#b5c4ff'); }
    });
    root.querySelectorAll('[data-skind="other"]').forEach((g) => {
      const s = this._st(g.dataset.sensor);
      const t = g.querySelector('text');
      if (!s) { t.textContent = '—'; return; }
      const n = parseFloat(s.state);
      const u = s.attributes.unit_of_measurement || '';
      const it = this._plan.items.find((x) => x.id === g.dataset.item);
      const lbl = it?.label ? it.label + ' ' : '';
      if (Number.isFinite(n)) t.textContent = lbl + fpNf(n, Number.isInteger(n) || u === '%' ? 0 : 1) + (u ? ' ' + u : '');
      else if (['motion', 'occupancy', 'presence'].includes(s.attributes.device_class)) t.textContent = (lbl || '🚶 ') + (s.state === 'on' ? 'judesys' : 'ramu');
      else t.textContent = lbl + ({ on: 'įjungta', off: 'išjungta', unavailable: 'n/d' }[s.state] ?? s.state);
      g.classList.toggle('on', s.state === 'on');
    });
    // room values: temperature of linked dashboard room, else count of lit lights
    root.querySelectorAll('[data-rval]').forEach((el) => {
      const pr = this._plan.rooms[+el.dataset.rval];
      // a temperature card placed in the room already shows these values
      if (this._plan.items.some((x) => x.kind === 'sensor' && this._sensorKind(x.entity) === 'temp' && pip([x.x, x.y], pr.poly))) { el.textContent = ''; return; }
      const dr = (this._rooms || []).find((r) => r.name === pr.link);
      const parts = [];
      if (dr?.temperature && this._st(dr.temperature)) { const v = parseFloat(this._st(dr.temperature).state); if (Number.isFinite(v)) parts.push(fpNf(v, 1) + ' °C'); }
      if (dr?.humidity && this._st(dr.humidity)) { const v = parseFloat(this._st(dr.humidity).state); if (Number.isFinite(v)) parts.push(fpNf(v, 0) + ' %'); }
      el.textContent = parts.join(' · ');
    });
  }

  /* ------------------------------------------------------ interaction */
  _toWorld(e) {
    const svg = this.shadowRoot.getElementById('svg');
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const r = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [r.x, r.y];
  }
  _snap(v, step = 5) { return Math.round(v / step) * step; }

  _wire() {
    const root = this.shadowRoot;
    const svg = root.getElementById('svg');
    if (!svg) return;
    const zoom = (f, cx, cy) => {
      const vb = this._vb;
      cx ??= vb.x + vb.w / 2; cy ??= vb.y + vb.h / 2;
      const nw = Math.min(Math.max(vb.w * f, 150), this._plan.size[0] * 3);
      const k = nw / vb.w;
      this._vb = { x: cx - (cx - vb.x) * k, y: cy - (cy - vb.y) * k, w: nw, h: vb.h * k };
      this._applyVb();
    };
    const fit = () => { this._vb = null; const p = this._plan; this._vb = { x: -80, y: -80, w: p.size[0] + 160, h: p.size[1] + 160 }; this._applyVb(); };
    root.getElementById('zin').onclick = () => zoom(0.75);
    root.getElementById('zout').onclick = () => zoom(1.33);
    root.getElementById('zfit').onclick = fit;
    const zf = root.getElementById('zfurn');
    if (zf) zf.onclick = () => {
      this._noFurn = !this._noFurn;
      try { localStorage.setItem('observatorija-nofurn', this._noFurn ? '1' : ''); } catch (e) { /* storage unavailable */ }
      svg.classList.toggle('nofurn', this._noFurn); zf.textContent = this._noFurn ? '▢' : '▣';
    };
    svg.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = this._toWorld(e); zoom(e.deltaY > 0 ? 1.12 : 0.89, x, y); }, { passive: false });

    let drag = null;   // {mode:'pan'|'move'|'rot'|'vtx', ...}
    let downAt = null, moved = false, holdTimer = null;
    svg.addEventListener('pointerdown', (e) => {
      svg.setPointerCapture(e.pointerId);
      this._pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this._pointers.size === 2) { const [a, b] = [...this._pointers.values()]; drag = { mode: 'pinch', d0: Math.hypot(a[0] - b[0], a[1] - b[1]), vb0: { ...this._vb } }; return; }
      const [wx, wy] = this._toWorld(e);
      downAt = [e.clientX, e.clientY]; moved = false;
      const itemEl = e.target.closest('[data-item]');
      const rotEl = e.target.closest('[data-rot]');
      const vtxEl = e.target.closest('[data-vtx]');
      if (this._edit && vtxEl) { this._snapshot(); drag = { mode: 'vtx', k: +vtxEl.dataset.vtx }; return; }
      if (this._edit && rotEl && this._sel?.type === 'item') { this._snapshot(); drag = { mode: 'rot' }; return; }
      if (this._edit && itemEl) {
        const it = this._plan.items.find((x) => x.id === itemEl.dataset.item);
        if (this._sel?.id !== it.id) { this._sel = { type: 'item', id: it.id }; this._drawWorld(); this._update(); this._renderProps(); }
        this._snapshot();
        drag = { mode: 'move', it, dx: wx - it.x, dy: wy - it.y };
        return;
      }
      if (!this._edit && itemEl) {
        const g = itemEl;
        holdTimer = setTimeout(() => { holdTimer = null; this._more((g.dataset.light || g.dataset.device || '').split(',')[0] || g.dataset.sensor); drag = { mode: 'none' }; }, 500);
        drag = { mode: 'tap', g };
        return;
      }
      drag = { mode: 'pan', sx: e.clientX, sy: e.clientY, vb0: { ...this._vb }, roomEl: e.target.closest('[data-room]') };
      svg.classList.add('dragging');
    });
    svg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (this._pointers.has(e.pointerId)) this._pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) { moved = true; if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } }
      if (drag.mode === 'pinch' && this._pointers.size === 2) {
        const [a, b] = [...this._pointers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const f = drag.d0 / d; const vb = drag.vb0;
        const nw = Math.min(Math.max(vb.w * f, 150), this._plan.size[0] * 3), k = nw / vb.w;
        this._vb = { x: vb.x + vb.w / 2 - (vb.w * k) / 2, y: vb.y + vb.h / 2 - (vb.h * k) / 2, w: nw, h: vb.h * k };
        this._applyVb();
        return;
      }
      if (drag.mode === 'pan') {
        const svgR = svg.getBoundingClientRect();
        const scale = Math.max(drag.vb0.w / svgR.width, drag.vb0.h / svgR.height);
        this._vb = { ...drag.vb0, x: drag.vb0.x - (e.clientX - drag.sx) * scale, y: drag.vb0.y - (e.clientY - drag.sy) * scale };
        this._applyVb();
        return;
      }
      const [wx, wy] = this._toWorld(e);
      const step = e.shiftKey ? 1 : 5;
      if (drag.mode === 'move') {
        drag.it.x = this._snap(wx - drag.dx, step); drag.it.y = this._snap(wy - drag.dy, step);
        const g = root.querySelector(`[data-item="${drag.it.id}"]`);
        g?.setAttribute('transform', ['sensor', 'device'].includes(drag.it.kind) ? `translate(${drag.it.x} ${drag.it.y})` : `translate(${drag.it.x} ${drag.it.y}) rotate(${drag.it.rot || 0})`);
      } else if (drag.mode === 'rot') {
        const it = this._plan.items.find((x) => x.id === this._sel.id);
        let a = (Math.atan2(wy - it.y, wx - it.x) * 180) / Math.PI + 90;
        a = e.shiftKey ? Math.round(a) : Math.round(a / 15) * 15;
        it.rot = ((a % 360) + 360) % 360;
        root.querySelector(`[data-item="${it.id}"]`)?.setAttribute('transform', `translate(${it.x} ${it.y}) rotate(${it.rot})`);
      } else if (drag.mode === 'vtx') {
        const r = this._plan.rooms[this._sel.i];
        r.poly[drag.k] = [this._snap(wx, step), this._snap(wy, step)];
        root.querySelector(`[data-room="${this._sel.i}"]`)?.setAttribute('points', ptsAttr(r.poly));
        const h = root.querySelector(`[data-vtx="${drag.k}"]`); h?.setAttribute('cx', r.poly[drag.k][0]); h?.setAttribute('cy', r.poly[drag.k][1]);
      }
    });
    const end = (e) => {
      this._pointers.delete(e.pointerId);
      svg.classList.remove('dragging');
      if (!drag) return;
      const d = drag; drag = null;
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (d.mode === 'tap' && !moved) { const g = d.g; if (g.dataset.light) { if (!g.dataset.readonly) this._toggle(g.dataset.light); } else this._more(g.dataset.device ? g.dataset.device.split(',')[0] : g.dataset.sensor); }
      if (d.mode === 'move' || d.mode === 'rot' || d.mode === 'vtx') { if (moved || d.mode !== 'move') { this._changed(); this._renderProps(); } else this._undo.pop(); }
      if (d.mode === 'pan' && !moved && this._edit) {
        // click on empty space: select room or clear selection
        const ri = d.roomEl ? +d.roomEl.dataset.room : null;
        this._sel = ri != null ? { type: 'room', i: ri } : null;
        this._drawWorld(); this._update(); this._renderProps(); this._renderTray();
      }
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);

    if (this._edit) {
      root.querySelectorAll('[data-prefab]').forEach((b) => b.onclick = () => this._add({ kind: 'furniture', type: b.dataset.prefab, ...this._dims(PREFABS[b.dataset.prefab]) }));
      root.querySelectorAll('[data-add-light]').forEach((b) => b.onclick = () => this._add({ kind: 'light', type: b.dataset.addLight, entity: '', ...this._dims(LIGHTS[b.dataset.addLight]) }));
      root.querySelector('[data-add-sensor]').onclick = () => this._add({ kind: 'sensor', type: 'value', entity: '', w: 110, d: 34, label: '' });
      root.querySelector('[data-add-device]').onclick = () => this._add({ kind: 'device', type: 'device', icon: 'socket', entity: '', w: 48, d: 48, label: '' });
      root.getElementById('undo').onclick = () => this._undoOnce();
      root.getElementById('fit').onclick = fit;
      this.tabIndex = 0;
      this.onkeydown = (e) => {
        if (e.target !== this && e.composedPath()[0]?.tagName === 'INPUT') return;
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); this._undoOnce(); }
        if (e.key === 'Escape') { this._sel = null; this._drawWorld(); this._update(); this._renderProps(); return; }
        if (this._sel?.type !== 'item') return;
        const it = this._plan.items.find((x) => x.id === this._sel.id);
        if (!it) return;
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this._delete(); }
        if (e.key === 'r' || e.key === 'R') { this._snapshot(); it.rot = ((it.rot || 0) + 90) % 360; this._redraw(); }
        const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (mv) { e.preventDefault(); this._snapshot(); const s = e.shiftKey ? 1 : 5; it.x += mv[0] * s; it.y += mv[1] * s; this._redraw(); }
      };
    }
  }
  _dims(def) { return { w: def.w, d: def.d }; }
  _center() { const vb = this._vb; return [this._snap(vb.x + vb.w / 2, 5), this._snap(vb.y + vb.h / 2, 5)]; }
  _add(it, at) {
    this._snapshot();
    const [x, y] = at || this._center();
    const item = { id: uid(), x, y, rot: 0, ...it };
    this._plan.items.push(item);
    this._sel = { type: 'item', id: item.id };
    this._redraw();
    this.focus?.();
    return item;
  }
  _delete() {
    if (this._sel?.type !== 'item') return;
    this._snapshot();
    this._plan.items = this._plan.items.filter((x) => x.id !== this._sel.id);
    this._sel = null; this._redraw();
  }
  _undoOnce() { const s = this._undo.pop(); if (!s) return; this._plan = JSON.parse(s); this._sel = null; this._redraw(); }
  _redraw() { this._drawWorld(); this._update(); this._renderProps(); this._renderTray(); this._changed(); }
  _toggle(idList) {
    const ids = String(idList).split(',').filter((e) => this._st(e));
    if (!ids.length) return;
    // inside the panel the panel does the switching, so that the plan shows the new state at once
    if (!this.dispatchEvent(new CustomEvent('plan-toggle', { detail: { ids }, cancelable: true }))) return;
    const anyOn = ids.some((e) => this._st(e).state === 'on');
    const lights = ids.filter((e) => e.startsWith('light.')), other = ids.filter((e) => !e.startsWith('light.'));
    if (lights.length) this._hass.callService('light', anyOn ? 'turn_off' : 'turn_on', { entity_id: lights });
    if (other.length) this._hass.callService('homeassistant', anyOn ? 'turn_off' : 'turn_on', { entity_id: other });
  }
  _more(id) { if (id) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true })); }

  /* ------------------------------------------------- properties panel */
  _datalist(id, doms) {
    const opts = Object.entries(this._hass.states).filter(([k]) => doms.includes(k.split('.')[0])).sort(([a], [b]) => a.localeCompare(b));
    return `<datalist id="${id}">${opts.map(([k, s]) => `<option value="${fpEsc(k)}">${fpEsc(s.attributes.friendly_name || k)}</option>`).join('')}</datalist>`;
  }
  _renderProps() {
    const box = this.shadowRoot.getElementById('props');
    if (!box) return;
    if (!this._edit || !this._sel) { box.innerHTML = ''; return; }
    if (this._sel.type === 'room') {
      const r = this._plan.rooms[this._sel.i];
      box.innerHTML = `<div class="props"><h3>Kambarys</h3>
 <label>Pavadinimas<input data-rp="name" value="${fpEsc(r.name)}"></label>
 <label>Susieti su skydelio kambariu<select data-rp="link"><option value="">— nesusieta —</option>${(this._rooms || []).map((d) => `<option ${d.name === r.link ? 'selected' : ''}>${fpEsc(d.name)}</option>`).join('')}</select></label>
 <div style="font-size:11px;color:var(--fp-muted)">Plotas pagal projektą ${r.area ? fpNf(r.area, 2) + ' m²' : '—'}. Tempk geltonus taškus, kad pataisytum ribas.</div></div>`;
      box.querySelectorAll('[data-rp]').forEach((inp) => inp.addEventListener('change', () => { this._snapshot(); r[inp.dataset.rp] = inp.value; this._drawWorld(); this._update(); this._renderTray(); this._changed(); }));
      return;
    }
    const it = this._plan.items.find((x) => x.id === this._sel.id);
    if (!it) { box.innerHTML = ''; return; }
    const title = it.kind === 'furniture' ? (PREFABS[it.type]?.label || 'Baldas') : it.kind === 'light' ? (LIGHTS[it.type] || LIGHTS.strip).label : it.kind === 'device' ? 'Įrenginys' : 'Sensorius';
    const ent = it.kind === 'light' ? ['light', 'switch'] : it.kind === 'sensor' ? ['sensor', 'binary_sensor', 'climate'] : it.kind === 'device' ? ['switch', 'light', 'camera', 'media_player', 'binary_sensor', 'sensor', 'vacuum'] : null;
    const ids = ents(it.entity);
    const st = ids.length ? this._st(ids[0]) : null;
    box.innerHTML = `<div class="props"><h3>${fpEsc(title)}</h3>
 ${ent ? `<label>Objektas (entity)${this._datalist('dl-p', ent)}<input data-ip="entity" list="dl-p" value="${fpEsc(ids.join(', '))}" placeholder="${ent[0]}.…"></label><div style="font-size:11px;color:${ids.length && !st ? '#ffb38a' : 'var(--fp-muted)'}">${ids.length ? (st ? ids.map((e) => fpEsc(this._st(e)?.attributes.friendly_name || e)).join(' + ') + ' · ' + fpEsc(st.state) : 'nerastas') : 'Pasirink, ką valdo / rodo. Kelios išvestys – per kablelį.'}</div>` : ''}
 ${it.kind === 'sensor' || it.kind === 'device' ? `<label>Prierašas<input data-ip="label" value="${fpEsc(it.label || '')}" placeholder="${it.kind === 'device' ? 'pvz. Terasos kameros' : 'pvz. Vonia'}"></label>` : ''}
 ${it.kind === 'device' ? `<label>Ženkliukas<select data-ip="icon">${[['socket', 'Rozetė'], ['camera', 'Kamera'], ['router', 'Tinklo įrenginys']].map(([k, l]) => `<option value="${k}" ${it.icon === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label style="display:flex;gap:6px;align-items:center;color:var(--fp-text)"><input type="checkbox" data-ip="camera" style="width:auto" ${it.camera ? 'checked' : ''}> Prijungta kamera</label><div style="font-size:11px;color:var(--fp-muted)">Bakstelėjus atidaroma informacija – maitinimas netyčia neišjungiamas.</div>` : ''}
 ${it.kind === 'sensor' && this._sensorKind(it.entity) === 'motion' ? `<label>Pėdsakų kryptis°<input type="number" data-ip="rot" value="${it.rot || 0}" step="15"></label>` : ''}
 ${it.kind === 'light' ? `<label style="display:flex;gap:6px;align-items:center;color:var(--fp-text)"><input type="checkbox" data-ip="readonly" style="width:auto" ${it.readonly ? 'checked' : ''}> Tik rodyti (nevaldyti paspaudus)</label>` : ''}
 ${it.kind !== 'sensor' && it.type !== 'path' ? `<div class="row"><label>Plotis, cm<input type="number" data-ip="w" value="${it.w}"></label><label>Gylis, cm<input type="number" data-ip="d" value="${it.d}"></label><label>Kampas°<input type="number" data-ip="rot" value="${it.rot || 0}" step="15"></label></div>` : ''}
 ${it.kind === 'light' && it.type === 'point' ? `<label>Švytėjimo spindulys, cm<input type="number" data-ip="glow" value="${it.glow || 160}" step="10"></label>` : ''}
 <div class="btns"><button data-act="rot">⟳ 90°</button><button data-act="dup">⧉ Kopija</button><button data-act="del">✕ Ištrinti</button></div></div>`;
    box.querySelectorAll('[data-ip]').forEach((inp) => inp.addEventListener('change', () => {
      this._snapshot();
      const k = inp.dataset.ip;
      if (k === 'readonly') it.readonly = inp.checked;
      else if (k === 'camera') it.camera = inp.checked;
      else if (k === 'entity') { const parts = inp.value.split(',').map((x) => x.trim()).filter(Boolean); it.entity = parts.length > 1 ? parts : (parts[0] || ''); }
      else it[k] = ['w', 'd', 'rot', 'glow'].includes(k) ? Math.max(k === 'rot' ? -360 : 1, parseFloat(inp.value) || 0) : inp.value.trim();
      this._redraw();
    }));
    box.querySelector('[data-act="rot"]').onclick = () => { this._snapshot(); it.rot = ((it.rot || 0) + 90) % 360; this._redraw(); };
    box.querySelector('[data-act="dup"]').onclick = () => { const c = fpClone(it); delete c.id; this._add(c, [it.x + 30, it.y + 30]); };
    box.querySelector('[data-act="del"]').onclick = () => this._delete();
  }

  /* ---------------------------------- tray: lights not yet on the plan */
  _renderTray() {
    const box = this.shadowRoot.getElementById('tray');
    if (!box) return;
    if (!this._edit) { box.innerHTML = ''; return; }
    const placed = new Set(this._plan.items.flatMap((x) => ents(x.entity)));
    const groups = this._plan.rooms.map((pr, i) => {
      const dr = (this._rooms || []).find((r) => r.name === pr.link);
      if (!dr) return '';
      const lights = (dr.lights || []).filter((l) => !ents(l).every((e) => placed.has(e)));
      const sensors = [dr.temperature, dr.humidity, dr.motion].filter((s) => s && !placed.has(s));
      if (!lights.length && !sensors.length) return '';
      return `<h4>${fpEsc(pr.name.toUpperCase())}</h4>` + lights.map((l) => `<button data-place="${fpEsc(ents(l).join(','))}" data-kind="light" data-room="${i}" title="${fpEsc(ents(l).join(' + '))}">💡 ${fpEsc(ents(l).map((e) => this._st(e)?.attributes.friendly_name || e).join(' + '))}</button>`).join('') +
        sensors.map((s) => `<button data-place="${fpEsc(s)}" data-kind="sensor" data-room="${i}">◉ ${fpEsc(this._st(s)?.attributes.friendly_name || s)}</button>`).join('');
    }).join('');
    const unlinked = this._plan.rooms.filter((r) => !r.link).length;
    box.innerHTML = groups || unlinked ? `<div class="tray"><div style="font-size:11px;color:var(--fp-muted);margin-bottom:6px">Nepadėti įrenginiai – spausk, kad atsirastų kambario centre.</div>${groups}${unlinked ? `<div style="font-size:11px;color:var(--fp-muted);margin-top:8px">${unlinked} kamb. nesusieti – spustelėk kambarį plane ir pasirink.</div>` : ''}</div>` : '';
    box.querySelectorAll('[data-place]').forEach((b) => b.onclick = () => {
      const pr = this._plan.rooms[+b.dataset.room];
      const [cx, cy] = centroid(pr.poly);
      const n = this._plan.items.filter((x) => pip([x.x, x.y], pr.poly)).length;
      const at = [this._snap(cx + ((n % 4) - 1.5) * 45, 5), this._snap(cy + (Math.floor(n / 4) - 0.5) * 45, 5)];
      const ids = b.dataset.place.split(',');
      const isStrip = /nis|niš|juost|strip|led/i.test(ids[0] + ' ' + (this._st(ids[0])?.attributes.friendly_name || ''));
      if (b.dataset.kind === 'light') this._add({ kind: 'light', type: isStrip ? 'strip' : 'point', entity: ids.length > 1 ? ids : ids[0], ...this._dims(LIGHTS[isStrip ? 'strip' : 'point']) }, at);
      else this._add({ kind: 'sensor', type: 'value', entity: b.dataset.place, w: 110, d: 34, label: '' }, at);
    });
  }
}
if (!customElements.get('observatorija-floorplan')) customElements.define('observatorija-floorplan', ObservatorijaFloorplan);

/* ------------------------------------------------------ Lovelace card */
class ObservatorijaFloorplanCard extends HTMLElement {
  setConfig(config) { this._config = { height: '520px', title: '', ...config }; this._build(); }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: 8 }; }
  static getStubConfig() { return { height: '520px' }; }
  set hass(h) {
    const first = !this._hass; this._hass = h;
    if (this._fp) this._fp.hass = h;
    if (first) this._load();
  }
  _build() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>ha-card{overflow:hidden;background:#191b25}.hd{padding:12px 16px 0;font:10px ui-monospace,monospace;letter-spacing:2px;color:#ffb38a}.msg{padding:24px;color:#8b90a5;font-size:13px}</style>
<ha-card>${this._config.title ? `<div class="hd">${fpEsc(this._config.title).toUpperCase()}</div>` : ''}<div id="body"><div class="msg">Kraunamas planas…</div></div></ha-card>`;
    if (this._hass) this._load();
  }
  async _load() {
    if (!this._config || !this._hass || this._loading) return;
    this._loading = true;
    let cfg = {};
    try { cfg = await this._hass.callWS({ type: `${FP_WS}/config/get` }); } catch (e) { this.shadowRoot.getElementById('body').innerHTML = `<div class="msg">Integracija „Namų observatorija“ neįdiegta arba neužsikrovė.</div>`; this._loading = false; return; }
    const body = this.shadowRoot.getElementById('body');
    if (!cfg.floorplan) { body.innerHTML = '<div class="msg">Planas dar neįkeltas. Atsidaryk Observatorija → Planas.</div>'; this._loading = false; return; }
    const fp = document.createElement('observatorija-floorplan');
    fp.height = this._config.height;
    fp.rooms = cfg.rooms || [];
    fp.editable = false;
    fp.plan = cfg.floorplan;
    body.innerHTML = '';
    body.append(fp);
    fp.hass = this._hass;
    this._fp = fp;
    this._loading = false;
  }
}
if (!customElements.get('observatorija-floorplan-card')) {
  customElements.define('observatorija-floorplan-card', ObservatorijaFloorplanCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'observatorija-floorplan-card', name: 'Observatorija – namo planas', description: 'Namo planas su gyvomis šviesomis ir sensoriais (iš Namų observatorijos).', preview: false });
}

/* --------------------------------------------- isometric house (overview) */
// Cut-away isometric drawing of the plan: floors and lights flat on the ground plane,
// walls extruded to `H` cm. Keeps the element ids the overview animates (fSolar, fGrid, fHp, hpFan, tSolar, …).
const ISO = { c: 0.866, s: 0.5 };
const isoP = (x, y, z = 0) => [(x - y) * ISO.c, (x + y) * ISO.s - z];
const isoMatrix = `matrix(${ISO.c} ${ISO.s} ${-ISO.c} ${ISO.s} 0 0)`;
/** PV arrays from the aerial photo (plan cm): rows over the kitchen (south string), columns on the bedroom wing (west string). */
const ISO_PV = [
  { x: 1280, y: 1320, w: 520, d: 190, dir: 's', s: 1 },
  { x: 1600, y: 1510, w: 440, d: 660, dir: 'w', s: 0 },
];
export function isoScene(plan, opts = {}) {
  plan = fpClean(plan); opts = fpClean(opts);
  const H = opts.wallHeight || 110;
  const [W, D] = plan.size;
  // anchors outside the walls: grid pole, heat-pump unit, PV arrays (plan cm)
  const A = { pole: [-220, 520], hp: [440, 930], pv: plan.pv || ISO_PV, ...(opts.anchors || {}) };
  // PV array: [x, y, w, d] or { x, y, w, d, dir: 's'|'n'|'e'|'w' (slope faces), s: string index }
  const PV = A.pv.map((a) => (Array.isArray(a) ? { x: a[0], y: a[1], w: a[2], d: a[3], dir: 's', s: 0 } : { dir: 's', s: 0, ...a }));
  const corners = [[0, 0], [W, 0], [W, D], [0, D], A.pole, A.hp].map(([x, y]) => isoP(x, y));
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
  const pad = 140;
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - H - 420, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + H + 420 + pad];
  // wall side faces (only those facing the viewer), painter-sorted
  const faces = [];
  for (const w of plan.walls) {
    for (const ring of [w.outer, ...(w.holes || [])]) {
      let area = 0;
      for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; area += a[0] * b[1] - b[0] * a[1]; }
      const sgn = area > 0 ? 1 : -1;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const nx = (b[1] - a[1]) * sgn, ny = -(b[0] - a[0]) * sgn;   // outward normal (y down)
        if (nx + ny <= 0.01) continue;                                // faces away from viewer
        const shade = nx > ny ? 'r' : 'l';
        const pts = [isoP(a[0], a[1]), isoP(b[0], b[1]), isoP(b[0], b[1], H), isoP(a[0], a[1], H)];
        faces.push({ d: a[0] + a[1] + b[0] + b[1], shade, pts });
      }
    }
  }
  faces.sort((p, q) => p.d - q.d);
  const facesSvg = faces.map((f) => `<polygon class="iw ${f.shade}" points="${f.pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}"/>`).join('');
  const tops = plan.walls.map((w) => `<path class="it" d="${[w.outer, ...(w.holes || [])].map((r) => 'M' + r.map((q) => q.join(' ')).join('L') + 'Z').join('')}"/>`).join('');
  const rooms = plan.rooms.map((r, i) => `<polygon class="ir" data-iroom="${i}" points="${r.poly.map((q) => q.join(',')).join(' ')}"/>`).join('');
  const lights = (plan.items || []).filter((it) => it.kind === 'light').map((it) => {
    const ent = (Array.isArray(it.entity) ? it.entity : [it.entity]).filter(Boolean).join(',');
    const tr = `translate(${it.x} ${it.y}) rotate(${it.rot || 0})`;
    let g;
    if (it.type === 'path') { const pl = (it.pts || []).map((q) => q.join(',')).join(' '); g = `<polyline class="ig" points="${pl}" fill="none" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><polyline class="il" points="${pl}" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`; }
    else if (it.type === 'strip') g = `<rect class="igf" x="${-it.w / 2}" y="-22" width="${it.w}" height="44" rx="22"/><rect class="ilf" x="${-it.w / 2}" y="-4.5" width="${it.w}" height="9" rx="4.5"/>`;
    else g = `<circle class="igf" r="${(it.glow || 160) * 0.7}"/><circle class="ilf" r="14"/>`;
    return `<g class="ilight" data-isolight="${ent}" transform="${tr}">${g}</g>`;
  }).join('');
  const cars = (plan.items || []).filter((it) => it.kind === 'furniture' && it.type === 'car').map((it) => `<g transform="translate(${it.x} ${it.y}) rotate(${it.rot || 0})">${PREFABS.car.draw(it.w, it.d)}</g>`).join('');
  // PV arrays lifted above the roofline
  // the panel plane is tilted: the edge away from the sun side sits 60 cm higher
  const pvZ = (a, x, y) => { const z = H + 120, k = 60; return z + (a.dir === 's' ? k * (1 - (y - a.y) / a.d) : a.dir === 'n' ? k * ((y - a.y) / a.d) : a.dir === 'e' ? k * (1 - (x - a.x) / a.w) : k * ((x - a.x) / a.w)); };
  const pvQ = (a) => [[a.x, a.y], [a.x + a.w, a.y], [a.x + a.w, a.y + a.d], [a.x, a.y + a.d]].map(([x, y]) => isoP(x, y, pvZ(a, x, y)));
  const pvSvg = PV.map((a) => {
    const rows = a.dir === 's' || a.dir === 'n';
    const n = Math.max(2, Math.round((rows ? a.d : a.w) / 105)), m = Math.max(2, Math.round((rows ? a.w : a.d) / 175));
    const cells = [];
    const ln = (x1, y1, x2, y2, cls) => { const p1 = isoP(x1, y1, pvZ(a, x1, y1)), p2 = isoP(x2, y2, pvZ(a, x2, y2)); cells.push(`<line class="${cls}" x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}"/>`); };
    for (let k = 1; k < n; k++) { const t = k / n; if (rows) ln(a.x, a.y + a.d * t, a.x + a.w, a.y + a.d * t, 'pvl'); else ln(a.x + a.w * t, a.y, a.x + a.w * t, a.y + a.d, 'pvl'); }
    for (let k = 1; k < m; k++) { const t = k / m; if (rows) ln(a.x + a.w * t, a.y, a.x + a.w * t, a.y + a.d, 'pvl2'); else ln(a.x, a.y + a.d * t, a.x + a.w, a.y + a.d * t, 'pvl2'); }
    return `<g class="pv"><polygon class="pvp" points="${pvQ(a).map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}"/>${cells.join('')}</g>`;
  }).join('');
  const big = PV.reduce((b, a) => (a.w * a.d > b.w * b.d ? a : b), PV[0]);
  const pvC = isoP(big.x + big.w / 2, big.y + big.d / 2, H + 170);
  const home = isoP(W * 0.55, D * 0.55, 0);
  const bl = isoP(W + 220, D * 0.42);
  const pole = isoP(...A.pole), hp = isoP(...A.hp);
  const entry = isoP(520, 620, 40);
  const katil = isoP(532, 900, 40);
  const rcx = vb[0] + vb[2] - 260, rcy = vb[1] + 210;
  return `<svg viewBox="${vb.map((v) => v.toFixed(0)).join(' ')}" class="iso" role="img" aria-label="Namas">
<defs>
 <radialGradient id="isoGlow"><stop offset="0" stop-color="#ffd58a" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd58a" stop-opacity=".3"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient>
 <filter id="isoBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
 <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <pattern id="isoDots" width="120" height="120" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="2" fill="#8b90a5" opacity=".18"/></pattern>
</defs>
<rect id="skyNight" x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#0b0e17" opacity="0"/>
<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#isoDots)"/>
<g id="stars" opacity="0" fill="#dce1ff">${[...Array(14)].map((_, i) => `<circle class="${i % 3 ? '' : 'twinkle'}" cx="${(vb[0] + ((i * 977) % vb[2])).toFixed(0)}" cy="${(vb[1] + ((i * 613) % (vb[3] * 0.35))).toFixed(0)}" r="${3 + (i % 3)}" style="animation-delay:${i % 3}s"/>`).join('')}</g>
<circle id="orbHalo" cx="${rcx}" cy="${rcy}" r="170" fill="#f5c56b" opacity=".07" filter="url(#isoBlur)"/>
<circle id="orb" cx="${rcx}" cy="${rcy}" r="95" fill="#f5c56b" opacity=".18"/>
<g id="rays" stroke="#f5c56b" stroke-width="6" opacity="0" style="transition:opacity 1.2s"><path class="flow" d="M${rcx - 80} ${rcy + 60} L${pvC[0] + 60} ${pvC[1] - 30}" style="--dur:2.4s"/><path class="flow" d="M${rcx - 40} ${rcy + 95} L${pvC[0] + 140} ${pvC[1] - 10}" style="--dur:2.8s"/></g>
<g transform="${isoMatrix}">
 <polygon class="ground" points="${[[-260, -160], [W + 200, -160], [W + 200, D + 200], [-260, D + 200]].map((q) => q.join(',')).join(' ')}"/>
 <g class="cars">${cars}</g>
 ${rooms}
 <g class="ilights">${lights}</g>
</g>
${facesSvg}
<g transform="translate(0 ${-H}) ${isoMatrix}">${tops}</g>
<!-- heat pump outdoor unit -->
<g transform="translate(${hp[0]} ${hp[1]}) scale(1.4)">
 <polygon class="hpb r" points="0,0 ${70 * ISO.c},${70 * ISO.s} ${70 * ISO.c},${70 * ISO.s - 90} 0,-90"/>
 <polygon class="hpb l" points="0,0 ${-90 * ISO.c},${90 * ISO.s} ${-90 * ISO.c},${90 * ISO.s - 90} 0,-90"/>
 <polygon class="hpt" points="0,-90 ${70 * ISO.c},${70 * ISO.s - 90} ${(70 - 90) * ISO.c},${(70 + 90) * ISO.s - 90} ${-90 * ISO.c},${90 * ISO.s - 90}"/>
 <g transform="translate(${-45 * ISO.c} ${45 * ISO.s - 45}) scale(1 .62) skewY(-30)"><circle r="30" class="hpc"/><g id="hpFan" class="spin" style="transform-origin:0 0;--dur:.9s"><path d="M0 0 L0 -24 M0 0 L21 12 M0 0 L-21 12" stroke="#88d1ec" stroke-width="7" stroke-linecap="round"/></g></g>
</g>
<!-- grid pole -->
<g stroke="#8b90a5" stroke-width="7" fill="none" opacity=".9"><path d="M${pole[0]} ${pole[1]} V${pole[1] - 380}"/><path d="M${pole[0] - 60} ${pole[1] - 350} H${pole[0] + 60}"/><path d="M${pole[0] - 40} ${pole[1] - 310} H${pole[0] + 40}" stroke-width="5"/></g>
<path d="M${pole[0] - 50} ${pole[1] - 350} Q ${(pole[0] + entry[0]) / 2} ${pole[1] - 200} ${entry[0]} ${entry[1] - H}" stroke="#5b6480" stroke-width="3" fill="none"/>
<path id="fGrid" class="flow off" d="M${pole[0] - 50} ${pole[1] - 350} Q ${(pole[0] + entry[0]) / 2} ${pole[1] - 200} ${entry[0]} ${entry[1] - H}" stroke="#5dd5fb" stroke-width="8"/>
<path id="fHp" class="flow off" d="M${hp[0]} ${hp[1] - 50} Q ${(hp[0] + katil[0]) / 2} ${hp[1] - 90} ${katil[0]} ${katil[1] - 30}" stroke="#ffb38a" stroke-width="8"/>
${pvSvg}
<g id="pvGlow" opacity="0" style="transition:opacity 1.5s" filter="url(#glow)">${PV.map((a) => `<polygon fill="#f5c56b" opacity=".55" data-pvs="${a.s}" style="transition:opacity 1.5s" points="${pvQ(a).map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}"/>`).join('')}</g>
<path id="fSolar" class="flow off" d="M${pvC[0]} ${pvC[1]} Q ${(pvC[0] + home[0]) / 2 + 80} ${(pvC[1] + home[1]) / 2 - 120} ${home[0]} ${home[1] - H}" stroke="#f5c56b" stroke-width="8"/>
<g class="isolbl">
 <text x="${vb[0] + 70}" y="${vb[1] + 110}" class="tl1">Namai</text><text id="tLine" x="${vb[0] + 90}" y="${vb[1] + 140}" class="tl2">—</text>
 <text x="${pvC[0] + 230}" y="${pvC[1] - 150}" class="tk">Saulė</text><text id="tSolar" x="${pvC[0] + 230}" y="${pvC[1] - 50}" class="tv">—</text>
 <text x="${pole[0] - 90}" y="${pole[1] - 540}" class="tk">Tinklas</text><text id="tGrid" x="${pole[0] - 90}" y="${pole[1] - 420}" class="tv">—</text>
 <text x="${hp[0] - 40}" y="${hp[1] - 330}" class="tk" text-anchor="end">Šilumos siurblys</text><text id="tHp" x="${hp[0] - 40}" y="${hp[1] - 240}" class="tv sm" text-anchor="end">—</text>
 <path d="M${hp[0] - 30} ${hp[1] - 225} L${hp[0]} ${hp[1] - 110}" stroke="#5b6480" stroke-width="3"/>
 <text x="${bl[0] + 40}" y="${bl[1] - 60}" class="tk">Suvartojimas</text><text id="tHome" x="${bl[0] + 40}" y="${bl[1] + 50}" class="tv">—</text>
</g>
</svg>`;
}
export const ISO_CSS = `
svg.iso{width:100%;height:100%;display:block}
.iso .ground{fill:#141722}
.iso .ir{fill:#1d2030;transition:fill 1.2s}
.iso .ir.lit{fill:#2b2722}
.iso .iw.r{fill:#3a4570}.iso .iw.l{fill:#2a3150}
.iso .it{fill:#c1c5dd}
.iso .ilight .igf,.iso .ilight .ig{opacity:0;transition:opacity .9s}
.iso .ilight .igf{fill:var(--lc,#ffd58a);filter:url(#isoBlur)}
.iso .ilight .ig{stroke:var(--lc,#ffd58a);filter:url(#isoBlur)}
.iso .ilight .ilf{fill:#32343f;transition:fill .6s}.iso .ilight .il{stroke:#32343f;transition:stroke .6s}
.iso .ilight.on .igf,.iso .ilight.on .ig{opacity:var(--lo,.8)}
.iso .ilight.on .ilf{fill:var(--lc,#ffd58a)}.iso .ilight.on .il{stroke:var(--lc,#ffd58a)}
.iso .cars .f{fill:#1d2030;stroke:#5b6480;stroke-width:2}.iso .cars .l{fill:none;stroke:#414659;stroke-width:2}
.iso .pvp{fill:#1c2f44;fill-opacity:.62;stroke:#7fb8d0;stroke-width:3}.iso .pvl{stroke:#7fb8d0;stroke-width:2;opacity:.6}.iso .pvl2{stroke:#7fb8d0;stroke-width:1.2;opacity:.3}
.iso .hpb.r{fill:#3a4570}.iso .hpb.l{fill:#2a3150}.iso .hpt{fill:#4a5272}.iso .hpc{fill:#141722;stroke:#5b6480;stroke-width:3}
.iso .isolbl text{font-family:'Google Sans',Roboto,sans-serif}
.iso .tk{fill:#8b90a5;font-size:66px}
.iso .tv{fill:#e1e1ef;font-size:100px;font-weight:500}
.iso .tv.sm{font-size:72px}
.iso .tl1{display:none}
.iso .tl2{fill:#8b90a5;font-size:64px}
`;
export function isoUpdate(root, plan, hass) {
  if (!root || !plan || !hass) return;
  const lit = new Set();
  root.querySelectorAll('[data-isolight]').forEach((g) => {
    const sts = g.dataset.isolight.split(',').map((e) => hass.states[e]).filter(Boolean);
    const s = sts.find((x) => x.state === 'on') || sts[0];
    const on = s?.state === 'on';
    g.classList.toggle('on', on);
    const rgb = s?.attributes?.rgb_color;
    g.style.setProperty('--lc', rgb ? `rgb(${rgb.join(',')})` : '#ffd58a');
    g.style.setProperty('--lo', on ? (0.35 + 0.6 * ((s.attributes.brightness ?? 255) / 255)).toFixed(2) : 0);
    if (on) {
      const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(g.getAttribute('transform'));
      if (m) plan.rooms.forEach((r, i) => { if (pip([+m[1], +m[2]], r.poly)) lit.add(i); });
    }
  });
  root.querySelectorAll('[data-iroom]').forEach((p) => p.classList.toggle('lit', lit.has(+p.dataset.iroom)));
}

/*
 * Namų observatorija – Home Assistant panel
 * Visual language inspired by PRMGR Observatory Starter (MIT, © PRMGR project).
 * Not affiliated with or endorsed by PRMGR.
 */
import { autoLink, isoScene, isoUpdate, ISO_CSS } from './floorplan.js?v=0.4.1';
const VERSION = '0.4.1';
const WS = 'namu_observatorija';

/* ------------------------------------------------------------------ schema */
// Every slot the dashboard knows. `d` = allowed entity domains for the picker.
const SLOTS = {
  energy: {
    title: 'Energija', eyebrow: 'APŽVALGA / ENERGIJA',
    fields: [
      ['solar_power', 'Saulės galia dabar', ['sensor'], 'W'],
      ['solar_today', 'Pagaminta šiandien', ['sensor'], 'kWh'],
      ['solar_forecast', 'Gamybos prognozė šiandien', ['sensor'], 'kWh'],
      ['grid_power', 'Tinklas (+ importas / − eksportas)', ['sensor'], 'W, pvz. P1 skaitiklis'],
      ['home_power', 'Namų suvartojimas', ['sensor'], 'tuščia = saulė + tinklas'],
      ['battery', 'Baterija / ESO pasaugojimas', ['sensor'], '% arba kWh'],
      ['outdoor_temp', 'Lauko temperatūra', ['sensor'], '°C'],
      ['weather', 'Orų būklė', ['sensor', 'weather'], ''],
    ],
  },
  heating: {
    title: 'Šildymas', eyebrow: 'ŠILUMOS SIURBLYS',
    fields: [
      ['hp_compressor', 'Kompresorius veikia', ['binary_sensor'], ''],
      ['hp_circulation', 'Cirkuliacinis siurblys', ['binary_sensor'], ''],
      ['hp_climate', 'Šildymo termostatas', ['climate'], ''],
      ['hp_outdoor', 'Lauko temperatūra (ŠS)', ['sensor'], '°C'],
      ['hp_hot_water', 'Karšto vandens temperatūra', ['sensor'], '°C'],
      ['hp_hot_water_max', 'Karšto vandens maksimumas', ['sensor'], '°C'],
      ['hp_supply', 'Tiekiama temperatūra', ['sensor'], '°C'],
      ['hp_return', 'Grįžtamoji temperatūra', ['sensor'], '°C'],
      ['hp_flow', 'Vandens srautas', ['sensor'], 'm³/h'],
      ['hp_pressure', 'Slėgis', ['sensor'], 'bar'],
      ['hp_today', 'Elektra šiandien (viso)', ['sensor'], 'kWh'],
      ['hp_heating_today', 'Elektra šildymui šiandien', ['sensor'], 'kWh'],
      ['hp_dhw_today', 'Elektra karštam vandeniui šiandien', ['sensor'], 'kWh'],
      ['hp_scop', 'SCOP (visa sistema)', ['sensor'], ''],
      ['hp_scop_heating', 'SCOP šildymui', ['sensor'], ''],
      ['hp_scop_dhw', 'SCOP karštam vandeniui', ['sensor'], ''],
      ['hp_compressor_hours', 'Kompresoriaus valandos', ['sensor'], 'h'],
      ['hp_compressor_starts', 'Kompresoriaus paleidimai', ['sensor'], ''],
      ['hp_rod_hours', 'Šildymo strypo valandos', ['sensor'], 'h'],
      ['hp_thermal', 'Šiluminė galia (viso)', ['sensor'], 'W'],
      ['hp_thermal_heating', 'Šiluminė galia šildymui', ['sensor'], 'W'],
      ['hp_thermal_dhw', 'Šiluminė galia karštam vandeniui', ['sensor'], 'W'],
      ['hp_cop_system_today', 'COP sistemos – šiandien', ['sensor'], ''],
      ['hp_cop_heating_today', 'COP šildymo – šiandien', ['sensor'], ''],
      ['hp_cop_dhw_today', 'COP karšto vandens – šiandien', ['sensor'], ''],
      ['hp_cop_system_yesterday', 'COP sistemos – vakar', ['sensor'], ''],
      ['hp_cop_heating_yesterday', 'COP šildymo – vakar', ['sensor'], ''],
      ['hp_cop_dhw_yesterday', 'COP karšto vandens – vakar', ['sensor'], ''],
      ['hp_cop_system_month', 'COP sistemos – šį mėnesį', ['sensor'], ''],
      ['hp_cop_heating_month', 'COP šildymo – šį mėnesį', ['sensor'], ''],
      ['hp_cop_dhw_month', 'COP karšto vandens – šį mėnesį', ['sensor'], ''],
      ['hp_cop_system_last', 'COP sistemos – praėjęs mėnuo', ['sensor'], ''],
      ['hp_cop_heating_last', 'COP šildymo – praėjęs mėnuo', ['sensor'], ''],
      ['hp_cop_dhw_last', 'COP karšto vandens – praėjęs mėnuo', ['sensor'], ''],
      ['hp_scop_year', 'SCOP šiais metais (skaičiuotas)', ['sensor'], ''],
    ],
  },
  ventilation: {
    title: 'Vėdinimas', eyebrow: 'REKUPERATORIUS',
    fields: [
      ['hrv_outdoor', 'Įeinantis lauko oras', ['sensor'], '°C'],
      ['hrv_supply_temp', 'Tiekiamo oro temperatūra', ['sensor'], '°C'],
      ['hrv_supply_hum', 'Tiekiamo oro drėgmė', ['sensor'], '%'],
      ['hrv_exhaust_temp', 'Šalinamo oro temperatūra', ['sensor'], '°C'],
      ['hrv_exhaust_hum', 'Šalinamo oro drėgmė', ['sensor'], '%'],
      ['hrv_supply_flow', 'Tiekiamas srautas', ['sensor'], 'm³/h'],
      ['hrv_exhaust_flow', 'Šalinamas srautas', ['sensor'], 'm³/h'],
      ['hrv_supply_rpm', 'Tiekimo ventiliatorius', ['sensor'], 'RPM'],
      ['hrv_exhaust_rpm', 'Ištraukimo ventiliatorius', ['sensor'], 'RPM'],
      ['hrv_bypass', 'Bypass būsena', ['sensor', 'binary_sensor'], ''],
      ['hrv_filter', 'Filtro statusas', ['sensor', 'binary_sensor'], ''],
      ['hrv_filter_days', 'Filtro naudojimo dienos', ['sensor'], 'd'],
      ['hrv_boost', 'Boost režimas', ['switch', 'input_boolean'], ''],
    ],
  },
};

/* --------------------------------------------- defaults for Nojus' house */
const DEFAULTS = {
  title: 'Namai',
  subtitle: 'Viena vieta suprasti savo namus.',
  slots: {
    solar_power: 'sensor.inverteris_ac_output_total_power',
    solar_today: 'sensor.inverteris_energy_today',
    solar_forecast: 'sensor.energy_production_today',
    grid_power: '',
    home_power: '',
    battery: 'sensor.eso_stored_energy_4479292',
    outdoor_temp: 'sensor.openweathermap_temperature',
    weather: 'sensor.openweathermap_condition',
    hp_compressor: 'binary_sensor.e3_vitocal_compressor',
    hp_circulation: 'binary_sensor.e3_vitocal_circulation_pump',
    hp_climate: 'climate.e3_vitocal_heating',
    hp_outdoor: 'sensor.e3_vitocal_outside_temperature',
    hp_hot_water: 'sensor.karsto_vandens_temperatura',
    hp_hot_water_max: 'sensor.e3_vitocal_dhw_max_temperature',
    hp_supply: 'sensor.tiekiama_temeratura',
    hp_return: 'sensor.e3_vitocal_return_temperature',
    hp_flow: 'sensor.e3_vitocal_volumetric_flow',
    hp_pressure: 'sensor.e3_vitocal_10_supply_pressure',
    hp_today: 'sensor.e3_vitocal_electricity_consumption_today',
    hp_heating_today: 'sensor.e3_vitocal_heating_electricity_consumption_today',
    hp_dhw_today: 'sensor.e3_vitocal_dhw_electricity_consumption_today',
    hp_scop: 'sensor.e3_vitocal_10_seasonal_performance_factor',
    hp_scop_heating: 'sensor.e3_vitocal_10_seasonal_performance_factor_heating',
    hp_scop_dhw: 'sensor.e3_vitocal_10_seasonal_performance_factor_domestic_hot_water',
    hp_compressor_hours: 'sensor.e3_vitocal_compressor_hours',
    hp_compressor_starts: 'sensor.e3_vitocal_compressor_starts',
    hp_rod_hours: 'sensor.e3_vitocal_10_heating_rod_hours',
    hp_thermal: 'sensor.vitocal_thermal_power',
    hp_thermal_heating: 'sensor.vitocal_thermal_power_heating',
    hp_thermal_dhw: 'sensor.vitocal_thermal_power_dhw',
    hp_cop_system_today: 'sensor.vitocal_cop_system_today',
    hp_cop_heating_today: 'sensor.vitocal_cop_heating_today',
    hp_cop_dhw_today: 'sensor.vitocal_cop_dhw_today',
    hp_cop_system_yesterday: 'sensor.vitocal_cop_system_yesterday',
    hp_cop_heating_yesterday: 'sensor.vitocal_cop_heating_yesterday',
    hp_cop_dhw_yesterday: 'sensor.vitocal_cop_dhw_yesterday',
    hp_cop_system_month: 'sensor.vitocal_cop_system_this_month',
    hp_cop_heating_month: 'sensor.vitocal_cop_heating_this_month',
    hp_cop_dhw_month: 'sensor.vitocal_cop_dhw_this_month',
    hp_cop_system_last: 'sensor.vitocal_cop_system_last_month',
    hp_cop_heating_last: 'sensor.vitocal_cop_heating_last_month',
    hp_cop_dhw_last: 'sensor.vitocal_cop_dhw_last_month',
    hp_scop_year: 'sensor.vitocal_scop_system_this_year',
    hrv_outdoor: 'sensor.tamburas_katiline_rekupas_ieinancio_oro_temperatura',
    hrv_supply_temp: 'sensor.tamburas_katiline_rekupas_tiekiamo_oro_temperatura',
    hrv_supply_hum: 'sensor.tamburas_katiline_rekupas_tiekiamo_oro_dregme',
    hrv_exhaust_temp: 'sensor.tamburas_katiline_rekupas_salinamo_oro_temperatura',
    hrv_exhaust_hum: 'sensor.tamburas_katiline_rekupas_salinamo_oro_dregme',
    hrv_supply_flow: 'sensor.tamburas_katiline_rekupas_tiekiamas_srautas',
    hrv_exhaust_flow: 'sensor.tamburas_katiline_rekupas_salinamas_srautas',
    hrv_supply_rpm: 'sensor.tamburas_katiline_rekupas_tiekimo_ventiliatoriaus_greitis',
    hrv_exhaust_rpm: 'sensor.tamburas_katiline_rekupas_istraukimo_ventiliatoriaus_greitis',
    hrv_bypass: 'sensor.tamburas_katiline_rekupas_bypass_busena',
    hrv_filter: 'sensor.tamburas_katiline_rekupas_filtro_statusas',
    hrv_filter_days: 'sensor.tamburas_katiline_rekupas_filtro_naudojimo_dienos',
    hrv_boost: 'switch.tamburas_katiline_rekupas_bypass_boost_rezimas',
  },
  pv: [
    { label: 'Vakarai', entity: 'sensor.inverteris_dc_power_pv1' },
    { label: 'Pietūs', entity: 'sensor.inverteris_dc_power_pv2' },
  ],
  rooms: [
    // A light may be one entity or a group ['a', 'b'] = several outputs of one fixture, switched together.
    { name: 'Svetainė', lights: [['light.didelis_kvadratas_1', 'light.didelis_kvadratas_2'], ['light.mazas_kvadratas_1', 'light.mazas_kvadratas_2'], 'light.iejimo_apsvietimas', ['light.svetaines_nisa_1_rgbw_light_0', 'light.svetaines_didzioji_nisa_rgbw_light_0'], 'light.indauja'],
      power: ['sensor.mazas_kvadratas_1_power', 'sensor.mazas_kvadratas_2_power', 'sensor.didelis_kvadratas_1_power', 'sensor.didelis_kvadratas_2_power', 'sensor.virtuves_sviesos_light_2_power', 'sensor.svetaines_nisa_1_rgbw_light_0_power', 'sensor.svetaines_didzioji_nisa_rgbw_light_0_power'],
      temperature: '', humidity: '', motion: '', extras: ['media_player.xiaomi_tv_box_adb', 'vacuum.robotukas'] },
    { name: 'Virtuvė', lights: ['light.rgbw_miegamasis_light_0', 'light.rgbw_miegamasis_light_1', 'light.virtuves_nisa', ['light.virtuves_stalvirsis_light_0', 'light.virtuves_stalvirsis_light_1']],
      power: ['sensor.virtuves_sviesos_light_0_power', 'sensor.virtuves_sviesos_light_1_power', 'sensor.virtuves_nisa_power'],
      temperature: '', humidity: '', motion: '', extras: ['sensor.dukofki_operation_state', 'sensor.indaplove_operation_state'] },
    { name: 'Vaiko kambarys', lights: ['light.1_miegamojo_nisa', ['light.1_miegamojo_sviesos_light_0', 'light.1_miegamojo_sviesos_light_1']],
      power: ['sensor.1_miegamojo_nisa_power', 'sensor.1_miegamojo_sviesos_light_0_power', 'sensor.1_miegamojo_sviesos_light_1_power'],
      temperature: '', humidity: '', motion: '', extras: [] },
    { name: 'Tėvų miegamasis', lights: ['light.2_miegamojo_nisa', 'light.2_miegamojo_sviesos_light_0', 'light.2_miegamojo_sviesos_light_1', 'light.2_miegamojo_bra_kaire', 'light.2_miegamojo_bra_desine'],
      power: ['sensor.2_miegamojo_nisa_power', 'sensor.2_miegamojo_sviesos_light_0_power', 'sensor.2_miegamojo_sviesos_light_1_power'],
      temperature: '', humidity: '', motion: '', extras: ['media_player.miegamojo_tv'] },
    { name: 'Darbo kambarys', lights: ['light.darbo_kambario_nisa', ['light.darbo_kambario_sviesos_light_0', 'light.darbo_kambario_sviesos_light_1']],
      power: ['sensor.darbo_kambario_nisa_power', 'sensor.darbo_kambario_sviesos_light_0_power', 'sensor.darbo_kambario_sviesos_light_1_power'],
      temperature: '', humidity: '', motion: '', extras: [] },
    { name: 'Vonia', lights: [['light.vonios_sviesos_light_0', 'light.vonios_sviesos_light_1'], 'light.vonios_nisa', 'light.vonios_veidrodis'],
      power: ['sensor.vonios_sviesos_light_0_power', 'sensor.vonios_sviesos_light_1_power', 'sensor.vonios_nisa_power', 'sensor.vonios_grindinis_sildymas_power'],
      temperature: 'sensor.vonios_temperatura_ir_dregme_temperature', humidity: 'sensor.vonios_temperatura_ir_dregme_humidity', motion: '', extras: ['switch.vonios_grindinis_sildymas'] },
    { name: 'Koridorius', lights: [['light.koridoriaus_sviesos_light_0', 'light.koridoriaus_sviesos_light_1']],
      power: ['sensor.koridoriaus_sviesos_light_0_power', 'sensor.koridoriaus_sviesos_light_1_power'],
      temperature: '', humidity: '', motion: 'binary_sensor.koridoriaus_sviesos_judesys', extras: [] },
    { name: 'Tambūras / Katilinė', lights: ['light.tamburo_sviesa', 'light.rgbw_miegamasis_light_3'],
      power: ['sensor.tamburo_sviesos_power'],
      temperature: '', humidity: '', motion: 'binary_sensor.tamburo_shelly_judesio_daviklis', extras: [] },
    // "pakalimai" are sockets powering the cameras: shown as devices (tap = info), never toggled by accident
    { name: 'Lauke / Garažas', lights: [],
      power: ['sensor.sonoff_1001edae17_power_1', 'sensor.sonoff_1001edae17_power_2'],
      temperature: '', humidity: '', motion: '', extras: ['light.terasos_pakalimas', 'light.namo_priekio_pakalimas', 'switch.shellyplus1_e465b842d590', 'camera.priekis_fixed'] },
  ],
  tiles: [
    { label: 'Proxmox CPU', entity: 'sensor.pve_cpu_usage', color: 'sage' },
    { label: 'Proxmox RAM', entity: 'sensor.pve_memory_usage_percentage', color: 'blue' },
    { label: 'Filmų saugykla', entity: 'sensor.storage_smb_movies_storage_usage_percentage', color: 'gold' },
    { label: 'Robotukas', entity: 'sensor.xiaomi_d109gl_603d_battery_level', color: 'orange' },
  ],
};

const VIEWS = [
  ['overview', '⌂', 'Apžvalga'],
  ['plan', '◫', 'Planas'],
  ['heating', '◷', 'Šildymas'],
  ['ventilation', '≋', 'Vėdinimas'],
  ['rooms', '▦', 'Kambariai'],
  ['history', '↗', 'Istorija'],
  ['settings', '＋', 'Pritaikyk'],
];
const MDI = { overview: 'mdi:home-outline', plan: 'mdi:floor-plan', heating: 'mdi:heat-pump-outline', ventilation: 'mdi:fan', rooms: 'mdi:sofa-outline', history: 'mdi:chart-timeline-variant', settings: 'mdi:tune-variant' };
const TITLES = {
  plan: 'Planas',
  heating: 'Šildymas', ventilation: 'Vėdinimas', rooms: 'Kambariai',
  history: 'Istorija', settings: 'Nustatymai',
};
const COLORS = { gold: '#f5c56b', orange: '#ffb38a', sage: '#5dd5fb', blue: '#b5c4ff', rose: '#ffb1c8' };
const WEATHER_LT = {
  'clear-night': 'giedra', cloudy: 'debesuota', exceptional: 'išskirtiniai orai', fog: 'rūkas', hail: 'kruša',
  lightning: 'perkūnija', 'lightning-rainy': 'perkūnija su lietumi', partlycloudy: 'mažai debesuota', pouring: 'liūtis',
  rainy: 'lietus', snowy: 'sniegas', 'snowy-rainy': 'šlapdriba', sunny: 'saulėta', windy: 'vėjuota', 'windy-variant': 'vėjuota',
};

/* ---------------------------------------------------------------- helpers */
const ents = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clone = (o) => JSON.parse(JSON.stringify(o));
const nf = (n, d) => (Math.abs(n) < 0.5 * Math.pow(10, -d) ? 0 : n).toLocaleString('lt-LT', { minimumFractionDigits: d, maximumFractionDigits: d });
function getPath(o, p) { return p.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
function setPath(o, p, v) { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; }
function fmtVal(v, unit) {
  if (!Number.isFinite(v)) return { n: '—', u: unit || '' };
  if (unit === 'W' && Math.abs(v) >= 1000) return { n: nf(v / 1000, 2), u: 'kW' };
  if (unit === 'W') return { n: nf(v, 0), u: 'W' };
  if (unit === 'kWh') return { n: nf(v, Math.abs(v) < 100 ? 1 : 0), u: 'kWh' };
  if (unit === '%' || unit === 'RPM' || unit === 'dBm') return { n: nf(v, 0), u: unit };
  const d = Number.isInteger(v) ? 0 : Math.abs(v) < 100 ? 1 : 0;
  return { n: nf(v, d), u: unit || '' };
}
function mergeDefaults(stored) {
  const c = clone(DEFAULTS);
  if (!stored || !Object.keys(stored).length) return c;
  return { ...c, ...stored, slots: { ...c.slots, ...(stored.slots || {}) } };
}

/* ------------------------------------------------------------------- CSS */
const CSS = `
:host{--bg:var(--md-sys-color-surface,#11131c);--panel:var(--md-sys-color-surface-container,#1d1f29);--line:var(--md-sys-color-outline-variant,#414659);--text:var(--md-sys-color-on-surface,#e1e1ef);--muted:var(--md-sys-color-on-surface-variant,#c1c5dd);--primary:var(--md-sys-color-primary,#5dd5fb);--on-primary:var(--md-sys-color-on-primary,#003543);--sage:var(--md-sys-color-primary,#5dd5fb);--orange:#ffb38a;--gold:#f5c56b;--blue:var(--md-sys-color-tertiary,#b5c4ff);--rose:#ffb1c8;display:block;min-height:100vh;background:var(--bg);color:var(--text);font:15px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased}
*{box-sizing:border-box}
button,.button,select,input{font:inherit;background:#272a34;color:var(--text);border:1px solid #414659;border-radius:20px;padding:8px 13px;cursor:pointer;text-decoration:none}
input{cursor:text;width:100%}
button:hover,.button:hover{background:#32343f;border-color:#8b90a5}
button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
a{color:var(--sage)}
.wrap{display:flex;min-height:100vh}
aside{width:216px;flex:none;border-right:1px solid var(--line);padding:34px 22px;background:#191b25;display:flex;flex-direction:column;position:sticky;top:0;height:100vh}
.brand{font-size:17px;font-weight:750;letter-spacing:3px;color:var(--text);line-height:1.2}
.brand span{display:block;font-size:8px;letter-spacing:2px;font-weight:400;color:var(--muted);margin-top:9px}
.edition{font:9px ui-monospace,monospace;color:var(--primary);letter-spacing:2px;margin-top:24px}
nav{margin-top:38px;display:grid;gap:8px}
nav button{border-color:transparent;background:transparent;text-align:left;font-size:13px;padding:11px 14px;border-radius:28px;color:var(--muted);display:flex;gap:13px;transition:background .25s,color .25s}
nav button[aria-current=page]{background:#004e61;border-color:#414659;color:#b7eaff}
.sidebar-note{margin-top:auto;display:flex;gap:10px;align-items:start;font:10px/1.9 ui-monospace,monospace;color:var(--sage)}
.sidebar-note small{color:var(--muted);font-size:9px}
.pulse{width:7px;height:7px;border-radius:50%;background:var(--sage);margin-top:6px;flex:none;box-shadow:0 0 0 0 rgba(93,213,251,.6);animation:pulse 2.4s infinite}
.pulse.bad{background:var(--orange);animation:none}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(93,213,251,.55)}70%{box-shadow:0 0 0 9px rgba(93,213,251,0)}100%{box-shadow:0 0 0 0 rgba(93,213,251,0)}}
main{flex:1;min-width:0;padding:36px 38px 22px;max-width:2200px}
header{display:flex;justify-content:space-between;align-items:center;gap:25px;margin-bottom:27px}
.menu{display:none;background:transparent;border:0;font-size:22px;padding:4px 10px 4px 0;color:var(--muted)}
.eyebrow{font:10px/1.6 ui-monospace,monospace;letter-spacing:2px;color:var(--primary)}
h1{font-size:38px;letter-spacing:-1px;line-height:1.15;margin:10px 0;font-weight:650}
h2{font-size:21px;line-height:1.3;font-weight:550;margin:12px 0}
p{color:var(--muted);margin:10px 0 16px}
header p{margin:0;font-size:13px}
.mode{display:flex;flex-direction:column;align-items:end;gap:9px;font:10px/1.5 ui-monospace,monospace;color:var(--muted);text-align:right}
.badge{background:#004e61;color:#b7eaff;border:1px solid #004e61;border-radius:3px;padding:7px 11px;letter-spacing:1px;display:inline-flex;gap:8px;align-items:center}
.badge i{width:6px;height:6px;border-radius:50%;background:var(--sage);animation:blink 2s infinite}
@keyframes blink{50%{opacity:.25}}
.toolbar{display:flex;align-items:center;justify-content:space-between;border-block:1px solid var(--line);padding:12px 0;margin-bottom:24px;gap:15px;font-size:12px;color:var(--muted)}
.actions{display:flex;gap:8px;flex-wrap:wrap}
.actions button{font-size:11px;padding:7px 10px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:24px;min-width:0;position:relative;animation:rise .6s cubic-bezier(.2,.7,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.d1{animation-delay:.06s}.d2{animation-delay:.12s}.d3{animation-delay:.18s}.d4{animation-delay:.24s}.d5{animation-delay:.3s}.d6{animation-delay:.36s}
.edit{position:absolute;top:10px;right:10px;font-size:11px;padding:3px 7px;opacity:0;transition:opacity .2s;background:#2e3140}
.editing .edit{opacity:1}
.overview-grid{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(260px,.85fr);gap:20px}
.scene{padding:0;display:flex;flex-direction:column;overflow:hidden}
.scene svg{width:100%;height:360px;display:block;flex:1;min-height:0}
.scene-caption{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:18px 24px;border-top:1px solid #414659;background:#272a34}
.scene-caption span{color:var(--muted);font-size:11px}
.scene-caption h2{font-size:19px;margin:5px 0}
.scene-caption button{font-size:11px;white-space:nowrap}
.energy-cards{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.energy-card{padding:19px 16px;display:flex;flex-direction:column}
.label{font:9px/1.6 ui-monospace,monospace;letter-spacing:1px;color:var(--muted);text-transform:uppercase}
.reading{font-size:clamp(25px,2.6vw,43px);font-weight:400;letter-spacing:-1.5px;white-space:nowrap;margin:12px 0 4px;line-height:1.1}
.reading small,.val small{font-size:12px;letter-spacing:0;margin-left:4px;color:var(--muted)}
.energy-card p{font-size:10px;line-height:1.6;margin:0}
.spark{height:34px;margin-top:auto;padding-top:8px}
.spark svg{width:100%;height:100%;display:block;overflow:visible}
.c-gold{border-top:2px solid var(--gold)}.c-orange{border-top:2px solid var(--orange)}.c-sage{border-top:2px solid var(--sage)}.c-blue{border-top:2px solid var(--blue)}.c-rose{border-top:2px solid var(--rose)}
.lower-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:20px;margin-top:20px}
.heading{display:flex;justify-content:space-between;align-items:center;gap:18px;margin-bottom:10px}
.heading h2{margin:5px 0}
.heading select{font-size:11px;max-width:230px}
.unit{font:10px ui-monospace,monospace;color:var(--muted)}
.legend{display:flex;gap:18px;font-size:11px;color:var(--muted);margin:16px 0 8px;flex-wrap:wrap}
.legend span:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--c);margin-right:7px}
.chart{height:205px;width:100%;position:relative}
.chart svg{width:100%;height:100%;display:block;overflow:visible}
.chart.small{height:150px}.chart.tall{height:320px}
.chart text{fill:#8b90a5;font:10px ui-monospace,monospace}
.chart .empty,.empty{display:flex;align-items:center;justify-content:center;height:100%;min-height:80px;border:1px dashed var(--line);color:var(--muted);font-size:12px;border-radius:5px;text-align:center;padding:10px}
.draw{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 1.4s cubic-bezier(.4,0,.2,1) forwards}
@keyframes draw{to{stroke-dashoffset:0}}
.tip{position:absolute;pointer-events:none;background:#191b25ee;border:1px solid #414659;border-radius:4px;padding:7px 9px;font:10px/1.6 ui-monospace,monospace;color:var(--text);white-space:nowrap;transform:translate(-50%,-105%);opacity:0;transition:opacity .12s}
.note{font-size:11px;line-height:1.65;margin:15px 0 0;color:#8b90a5}
.row{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:13px 0;border-bottom:1px solid var(--line);font-size:13px}
.row:last-child{border-bottom:0}
.row b{font-weight:500;color:var(--sage);white-space:nowrap}
.row small{color:var(--muted)}
.bar{height:4px;background:#32343f;border-radius:2px;overflow:hidden;margin-top:7px}
.bar i{display:block;height:100%;width:0;background:var(--c,var(--gold));transition:width 1.2s cubic-bezier(.2,.7,.2,1)}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:20px}
.tile{padding:16px;cursor:pointer}
.tile .reading{font-size:28px;margin:8px 0 0}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin:20px 0}
.four{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
.four .card{padding:16px}.four .reading{font-size:26px;margin:8px 0 2px}
.section-intro{display:flex;justify-content:space-between;align-items:center;gap:35px;margin:10px 0 22px}
.section-intro h2{font-size:28px;max-width:520px}
.section-intro p{max-width:480px;font-size:13px}
.chart-card+.chart-card{margin-top:20px}
.diagram svg{width:100%;height:auto;max-height:340px;display:block;margin:0 auto}
.diagram text{font:11px ui-monospace,monospace;fill:#c1c5dd;letter-spacing:1px}
.diagram text.big{font-size:17px;fill:var(--text);letter-spacing:0}
.diagram text.lbl{font-size:9px;fill:var(--muted);letter-spacing:2px}
.flow{fill:none;stroke-width:3;stroke-linecap:round;stroke-dasharray:3 11;animation:dash var(--dur,1.4s) linear infinite;transition:opacity .8s}
.flow.rev{animation-direction:reverse}
.flow.off{opacity:0}
@keyframes dash{to{stroke-dashoffset:-28}}
.spin{animation:spin var(--dur,1.2s) linear infinite;animation-play-state:paused}
.spin.on{animation-play-state:running}
@keyframes spin{to{transform:rotate(360deg)}}
.win{fill:#e2b877;opacity:.08;transition:opacity 1.4s,filter 1.4s}
.win.on{opacity:.92;filter:url(#glow)}
#skyNight,#stars{transition:opacity 2s}
.twinkle{animation:blink 3s infinite}
.rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
.room h2{margin:6px 0 4px}
.meta{display:flex;gap:14px;flex-wrap:wrap;font:11px ui-monospace,monospace;color:var(--muted);margin-bottom:14px}
.meta b{color:var(--text);font-weight:500}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{display:flex;align-items:center;gap:8px;font-size:12px;padding:7px 11px;border-radius:20px;background:#272a34;border-color:#414659;max-width:100%;transition:background .4s,border-color .4s,box-shadow .4s,color .4s;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chip i{width:9px;height:9px;border-radius:50%;background:#414659;flex:none;transition:background .4s,box-shadow .4s}
.chip.on{background:color-mix(in srgb,var(--lc,#e2b877) 16%,#272a34);border-color:color-mix(in srgb,var(--lc,#e2b877) 55%,#414659);color:#f3ecd9}
.chip.on i{background:var(--lc,#e2b877);box-shadow:0 0 10px 2px var(--lc,#e2b877)}
.chip.extra{border-style:dashed}
.chip.na{opacity:.45}
.room-foot{display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:10px}
.room-foot button{font-size:11px;padding:6px 10px}
.motion{color:var(--orange)!important}
table{width:100%;border-collapse:collapse;font:12px/1.8 ui-monospace,monospace}
th{text-align:left;color:var(--muted);font-weight:500}
td,th{padding:9px 8px;border-bottom:1px solid var(--line)}
.table-scroll{overflow:auto}
.pick{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.pick input{max-width:360px}
/* settings */
.form{display:grid;gap:20px}
.fields{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px 22px;margin-top:10px}
.field{display:grid;gap:5px;font-size:12px;color:var(--muted)}
.field>span em{font-style:normal;color:#8b90a5;font-size:10px;margin-left:6px}
.field small{font:10px ui-monospace,monospace;color:#8b90a5;min-height:14px}
.field small.bad{color:var(--orange)}
.field input{font-size:12px;padding:8px 10px;background:#191b25}
.field.hl input{border-color:var(--gold);box-shadow:0 0 0 3px #5dd5fb33}
.elist{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.elist .chip{font-size:11px;padding:4px 6px 4px 10px;cursor:default}
.elist .chip button{padding:0 6px;font-size:12px;border:0;background:transparent;color:var(--muted)}
.elist .adder{display:flex;gap:6px;flex:1;min-width:220px}
.elist .adder button{padding:6px 11px}
.roomedit{border:1px solid var(--line);border-radius:6px;padding:16px;margin-top:14px;background:#191b25}
.roomedit .top{display:flex;gap:8px;align-items:center}
.roomedit .top input{max-width:280px;font-weight:600}
.roomedit .top button{font-size:11px;padding:6px 9px}
.grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px 18px;margin-top:12px}
.tilerow{display:grid;grid-template-columns:1fr 2fr 120px auto;gap:8px;margin-top:8px}
.tilerow select,.tilerow input{font-size:12px;padding:7px 9px}
.savebar{position:sticky;bottom:0;margin:20px -38px -22px;padding:14px 38px;background:#191b25f2;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:12px;backdrop-filter:blur(6px);z-index:3}
.savebar .actions button.primary{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}
.msg{font:11px ui-monospace,monospace;color:var(--gold)}
footer{margin-top:30px;display:flex;justify-content:space-between;gap:20px;color:#8b90a5;font:9px/1.8 ui-monospace,monospace}
[hidden]{display:none!important}
@media(min-width:1800px){main{padding:45px 55px}.scene svg{height:440px}.reading{font-size:48px}.chart{height:240px}}
@media(max-width:1150px){main{padding:25px}.overview-grid{grid-template-columns:1fr}.energy-cards{grid-template-columns:repeat(4,1fr)}.reading{font-size:30px}.lower-grid{grid-template-columns:1fr}.section-intro{display:block}.four{grid-template-columns:repeat(2,1fr)}.savebar{margin:20px -25px -22px;padding:14px 25px}}
@media(max-width:870px){.wrap{display:block}aside{width:auto;height:auto;position:static;padding:16px 15px 10px;border-right:0;border-bottom:1px solid var(--line)}.brand{font-size:17px}.brand span,.edition,.sidebar-note{display:none}nav{margin-top:12px;grid-template-columns:repeat(7,1fr);gap:4px}nav button{padding:8px 2px;font-size:10px;display:block;text-align:center}nav button span{display:block;font-size:9px}main{padding:20px 15px}.menu{display:inline-block}header{align-items:start}h1{font-size:28px}.energy-cards{grid-template-columns:1fr 1fr}.scene svg{height:230px}.three{grid-template-columns:1fr}.scene-caption{padding:14px 16px}.scene-caption h2{font-size:16px}.card{padding:18px}.scene{padding:0}footer{display:block}footer span{display:block}.mode #clock{display:none}.mode .badge{font-size:8px}header>div:first-child{min-width:0}.tilerow{grid-template-columns:1fr 1fr}.savebar{margin:20px -15px -22px;padding:12px 15px}.mode .badge{padding:5px 8px}}
@media(prefers-reduced-motion:reduce){*,.flow,.spin{animation:none!important;transition:none!important}}

/* ---- minimal Material skin ---- */
:host{font-family:'Google Sans','Google Sans Text',Roboto,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;--panel-hi:var(--md-sys-color-surface-container-high,#272a34);--outline:var(--md-sys-color-outline,#8b90a5);--primary-c:var(--md-sys-color-primary-container,#004e61);--on-primary-c:var(--md-sys-color-on-primary-container,#b7eaff)}
aside{width:232px;padding:28px 16px;background:var(--bg);border-right:0}
.brand{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:600;letter-spacing:0;padding:0 12px}
.brand .pulse{margin:0}
nav{margin-top:28px;gap:4px}
nav button{display:flex;align-items:center;gap:14px;padding:12px 16px;border:0;border-radius:28px;font-size:14px;color:var(--muted);transition:background .3s,color .3s}
nav button:hover{background:var(--panel-hi)}
nav button[aria-current=page]{background:var(--primary-c);color:var(--on-primary-c);border:0}
nav ha-icon{--mdc-icon-size:22px}
nav .ic{font-weight:400;width:22px;text-align:center}
main{padding:28px 32px 18px}
header{margin-bottom:22px;align-items:center}
.ht{display:flex;align-items:center;gap:10px}
h1{font-size:30px;font-weight:500;letter-spacing:-.5px;margin:0}
h2{font-size:16px;font-weight:500;margin:0 0 6px}
.mode{flex-direction:row;align-items:center;gap:14px;font:13px 'Google Sans',Roboto,sans-serif;color:var(--muted)}
.icon-btn{width:40px;height:40px;border-radius:50%;padding:0;display:inline-grid;place-items:center;font-size:16px;background:var(--panel-hi);border:0;color:var(--text);transition:background .25s,transform .25s}
.icon-btn:hover{transform:scale(1.06)}
.icon-btn.on{background:var(--primary);color:var(--on-primary)}
.eyebrow,.edition,.sidebar-note,.section-intro,.note,footer span:last-child{display:none!important}
footer{margin-top:18px;font:11px 'Google Sans',Roboto,sans-serif;color:var(--outline)}
.card{border:0;border-radius:24px;background:var(--panel);transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s,background .35s}
.card[data-more]:hover,.tile:hover,.room:hover{transform:translateY(-3px);box-shadow:0 12px 32px -12px #000a;background:var(--panel-hi)}
.label{font:500 12px 'Google Sans',Roboto,sans-serif;letter-spacing:.2px;text-transform:none;color:var(--muted);display:flex;align-items:center;gap:8px}
.c-gold,.c-orange,.c-sage,.c-blue,.c-rose{border-top:0}
.c-gold .label:before,.c-orange .label:before,.c-sage .label:before,.c-blue .label:before,.c-rose .label:before{content:'';width:8px;height:8px;border-radius:50%;flex:none}
.c-gold .label:before{background:var(--gold);box-shadow:0 0 10px var(--gold)}.c-orange .label:before{background:var(--orange);box-shadow:0 0 10px var(--orange)}.c-sage .label:before{background:var(--primary);box-shadow:0 0 10px var(--primary)}.c-blue .label:before{background:var(--blue);box-shadow:0 0 10px var(--blue)}.c-rose .label:before{background:var(--rose);box-shadow:0 0 10px var(--rose)}
.energy-card p:not(#hpNote){display:none}
.energy-card #hpNote{display:block;font-size:12px;color:var(--muted)}
.reading{font-weight:400;letter-spacing:-1px}
.scene-caption{background:transparent;border-top:0;padding:4px 24px 20px;display:block}
.scene-caption h2{font-size:18px;font-weight:400;color:var(--muted)}
.scene{background:var(--panel)}
.row{border-bottom-color:color-mix(in srgb,var(--line) 60%,transparent)}
.heading{margin-bottom:4px}
.legend{margin:8px 0 4px}
.chip{border:0;background:var(--panel-hi);border-radius:12px;padding:8px 12px}
.chip.on{background:color-mix(in srgb,var(--lc,#ffd58a) 22%,var(--panel-hi));box-shadow:0 0 22px -6px var(--lc,#ffd58a)}
.room h2{font-size:18px;margin-bottom:8px}
.meta{font:12px 'Google Sans',Roboto,sans-serif}
.room-foot{margin-top:12px}
select,input{border-radius:12px}
#view{animation:viewIn .5s cubic-bezier(.2,.7,.2,1) both}
@keyframes viewIn{from{opacity:0;transform:translateY(10px) scale(.995)}to{opacity:1;transform:none}}
.card{animation:rise .55s cubic-bezier(.2,.7,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}
.bar{background:var(--panel-hi);height:6px;border-radius:3px}
.bar i{border-radius:3px}
@media(max-width:870px){aside{padding:12px}.brand{font-size:16px}nav{margin-top:10px}nav button{display:flex;flex-direction:column;gap:2px;padding:8px 2px;font-size:10px;border-radius:16px}nav button span{font-size:10px}h1{font-size:24px}main{padding:16px 14px}}
@media(prefers-reduced-motion:reduce){#view,.card{animation:none!important}.card:hover{transform:none}}
.copgrid{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1fr) minmax(0,1.2fr);gap:20px;margin-top:20px}
.copcard{display:flex;flex-direction:column}
.gauge{width:100%;max-width:260px;margin:6px auto 0;display:block}
.gtrack,.garc{fill:none;stroke-width:14;stroke-linecap:round}
.gtrack{stroke:var(--panel-hi)}
.garc{stroke:var(--primary);stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1),stroke .8s;filter:drop-shadow(0 0 6px color-mix(in srgb,currentColor 40%,transparent))}
.gval{fill:var(--text);font:400 44px 'Google Sans',Roboto,sans-serif;letter-spacing:-1px}
.gsub{text-align:center;font-size:12px;color:var(--muted);margin-top:2px}
.split{display:flex;gap:18px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin-top:6px}
.split b{color:var(--text);font-weight:500}
.cmp{display:grid;grid-template-columns:minmax(0,1fr) 54px 54px 62px 62px;align-items:center;padding:10px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 60%,transparent);font-size:13px}
.cmp:last-child{border-bottom:0}
.cmp.head{font-size:11px;color:var(--muted);padding:2px 0 6px}
.cmp b{font-weight:500;font-size:18px;text-align:right}
.cmp .prev,.cmp .d{text-align:right;color:var(--muted)}
.cmp .d{font-size:14px;color:var(--text)}.cmp .d.y{color:var(--muted)}
.cmp.yr{grid-template-columns:minmax(0,1fr) auto auto}.cmp.yr b{padding-left:14px}.cmp.yr .prev{padding-left:12px;min-width:62px}
.cmp.head span{text-align:right}
.cmp.up b.now{color:var(--primary)}.cmp.up b.now:after{content:' ▲';font-size:10px}
.cmp.down b.now{color:var(--orange)}.cmp.down b.now:after{content:' ▼';font-size:10px}
.cmp.yr b{font-size:15px}
@media(max-width:1150px){.copgrid{grid-template-columns:1fr 1fr}.copgrid .card:last-child{grid-column:1/-1}}
@media(max-width:870px){.copgrid{grid-template-columns:1fr}}
.isoscene svg{height:430px}
@media(max-width:870px){.isoscene svg{height:280px}}
${ISO_CSS}
`;

/* ------------------------------------------------------------ the scene */
const SCENE = `
<svg viewBox="0 0 1000 560" role="img" aria-label="Namas su saulės elektrine, tinklu ir šilumos siurbliu">
<defs>
 <linearGradient id="skyDay" x2="0" y2="1"><stop stop-color="#1f2a44"/><stop offset="1" stop-color="#11131c"/></linearGradient>
 <linearGradient id="skyNightG" x2="0" y2="1"><stop stop-color="#0d1222"/><stop offset="1" stop-color="#0b0e17"/></linearGradient>
 <linearGradient id="wall"><stop stop-color="#3a4570"/><stop offset="1" stop-color="#2a3150"/></linearGradient>
 <linearGradient id="pv" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e7c983"/><stop offset=".5" stop-color="#f6e2a8"/><stop offset="1" stop-color="#c9a35e"/></linearGradient>
 <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#5b6a95" stroke-opacity=".12"/></pattern>
 <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
</defs>
<rect width="1000" height="560" fill="url(#skyDay)"/>
<rect id="skyNight" width="1000" height="560" fill="url(#skyNightG)" opacity="0"/>
<rect width="1000" height="560" fill="url(#grid)"/>
<g id="stars" opacity="0" fill="#dce1ff">
 <circle cx="120" cy="140" r="1.3" class="twinkle"/><circle cx="260" cy="90" r="1"/><circle cx="340" cy="170" r="1.2" class="twinkle" style="animation-delay:1s"/>
 <circle cx="450" cy="70" r="1"/><circle cx="610" cy="120" r="1.4" class="twinkle" style="animation-delay:2s"/><circle cx="890" cy="160" r="1"/><circle cx="930" cy="60" r="1.2" class="twinkle"/>
</g>
<circle id="orbHalo" cx="770" cy="100" r="80" fill="#f5c56b" opacity=".06" filter="url(#soft)"/>
<circle id="orb" cx="770" cy="100" r="44" fill="#f5c56b" opacity=".16"/>
<g id="rays" stroke="#f5c56b" stroke-width="2" opacity=".0" style="transition:opacity 1.2s">
 <path class="flow" d="M735 128 L668 196" style="--dur:2.2s"/><path class="flow" d="M752 142 L712 214" style="--dur:2.6s"/><path class="flow" d="M722 112 L622 190" style="--dur:2.4s"/>
</g>
<path d="M55 470 500 270 950 450 490 550Z" fill="#1b2030"/>
<path d="M405 269 688 200 840 284 557 360Z" fill="#151a28" stroke="#5b6480"/>
<path d="M557 360 840 284 840 426 557 508Z" fill="#2c3450"/>
<path d="M405 269 557 360 557 508 405 411Z" fill="url(#wall)"/>
<path d="M405 269 495 169 688 200Z" fill="#232a40" stroke="#5b6480"/>
<path d="M495 169 643 255 840 284 688 200Z" fill="#191f30" stroke="#4a5272"/>
<g fill="#223a4a" stroke="#7fb8d0" stroke-width="1.5">
 <path d="M559 199 600 223 639 229 599 206Z"/><path d="M607 225 648 249 687 255 647 232Z"/><path d="M607 205 648 229 687 235 647 212Z"/><path d="M655 231 696 255 735 261 695 238Z"/>
</g>
<g id="pvGlow" fill="url(#pv)" opacity="0" style="transition:opacity 1.5s" filter="url(#glow)">
 <path d="M559 199 600 223 639 229 599 206Z"/><path d="M607 225 648 249 687 255 647 232Z"/><path d="M607 205 648 229 687 235 647 212Z"/><path d="M655 231 696 255 735 261 695 238Z"/>
</g>
<g>
 <path class="win" data-w="0" d="M590 382 650 365 650 436 590 454Z"/>
 <path class="win" data-w="1" d="M688 355 749 338 749 409 688 426Z"/>
 <path class="win" data-w="2" d="M438 325 479 351 479 411 438 384Z"/>
</g>
<path d="M773 330 815 319 815 432 773 444Z" fill="#1c2236" stroke="#5b6480"/>
<path d="M130 351 262 292 373 354 236 421Z" fill="#1a2030" stroke="#4a5272"/>
<path d="M236 421 373 354 373 435 236 501Z" fill="#2c3450"/>
<path d="M130 351 236 421 236 501 130 429Z" fill="#242b44"/>
<path d="M251 427 355 377 355 432 251 483Z" fill="#1c2236" stroke="#5b6480"/>
<path d="M251 440 355 390M251 453 355 403M251 466 355 416" stroke="#3c4562"/>
<path class="win" data-w="3" d="M160 380 200 404 200 440 160 416Z"/>
<g fill="#1f3a4a"><path d="M92 335 123 239 151 335Z"/><path d="M865 379 900 262 936 379Z"/></g>
<!-- grid pole -->
<g stroke="#8b90a5" stroke-width="3" fill="none" opacity=".85">
 <path d="M972 270 V452"/><path d="M952 284 H992"/><path d="M958 296 H986" stroke-width="2"/>
</g>
<path d="M958 284 C 925 300 880 300 840 298" stroke="#5b6480" stroke-width="1.5" fill="none"/>
<path id="fGrid" class="flow off" d="M958 284 C 925 300 880 300 840 298" stroke="#5dd5fb"/>
<!-- solar flow into the house -->
<circle cx="557" cy="395" r="5" fill="#f5c56b" opacity=".75"/>
<path id="fSolar" class="flow off" d="M645 238 C 615 280 575 330 557 395" stroke="#f5c56b"/>
<!-- heat pump -->
<g id="hp">
 <path d="M844 423 L858 430 L858 464 L844 457Z" fill="#1c2236" stroke="#5b6480"/>
 <path d="M858 430 L900 418 L886 411 L844 423Z" fill="#2c3450" stroke="#5b6480"/>
 <path d="M858 430 L900 418 L900 452 L858 464Z" fill="#232a40" stroke="#5b6480"/>
 <circle cx="879" cy="441" r="12" fill="#191b25" stroke="#5b6480"/>
 <g id="hpFan" class="spin" style="transform-origin:879px 441px;--dur:.9s">
  <path d="M879 441 L879 431 M879 441 L888 446 M879 441 L870 446" stroke="#5dd5fb" stroke-width="2.5" stroke-linecap="round"/>
 </g>
</g>
<path id="fHp" class="flow off" d="M846 440 C 843 434 841 430 840 422" stroke="#ffb38a"/>
<!-- labels -->
<g font-family="ui-monospace,monospace" letter-spacing="2">
 <text x="60" y="62" fill="#c1c5dd" font-size="11" letter-spacing="3">NAMAI / GYVAI</text>
 <text id="tLine" x="60" y="86" fill="#c1c5dd" font-size="9" opacity=".75">—</text>
 <text x="560" y="152" fill="#c1c5dd" font-size="9">SAULĖ</text>
 <text id="tSolar" x="560" y="172" fill="#f0e2bd" font-size="17" letter-spacing="0">—</text>
 <text x="990" y="232" fill="#c1c5dd" font-size="9" text-anchor="end">TINKLAS</text>
 <text id="tGrid" x="990" y="252" fill="#e1e1ef" font-size="15" letter-spacing="0" text-anchor="end">—</text>
 <text x="990" y="498" fill="#c1c5dd" font-size="9" text-anchor="end">ŠILUMOS SIURBLYS</text>
 <text id="tHp" x="990" y="516" fill="#e1e1ef" font-size="13" letter-spacing="0" text-anchor="end">—</text>
 <text x="410" y="535" fill="#c1c5dd" font-size="9">NAMAI</text>
 <text id="tHome" x="470" y="535" fill="#e1e1ef" font-size="13" letter-spacing="0">—</text>
</g>
</svg>`;

/* --------------------------------------------------------------- element */
class NamuObservatorijaPanel extends HTMLElement {
  constructor() {
    super();
    this._view = (location.hash || '').slice(1) || 'overview';
    this._histCache = new Map();
    this._editing = false;
    this._reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  set hass(h) {
    const first = !this._hass;
    this._hass = h;
    if (first) this._boot();
    else this._schedule();
  }
  get hass() { return this._hass; }
  set narrow(n) { this._narrow = n; }
  set panel(p) { this._panel = p; }
  set route(r) { this._route = r; }

  async _boot() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="empty" style="height:100vh;border:0">Kraunama…</div>`;
    let stored = {};
    try { stored = await this._hass.callWS({ type: `${WS}/config/get` }); } catch (e) { this._loadError = e.message || String(e); }
    this.config = mergeDefaults(stored);
    this._render();
    this._start();
  }

  _start() {
    if (this._timer) return;
    this._timer = setInterval(() => { if (!document.hidden) this._clock(); }, 1000);
    this._chartTimer = setInterval(() => { if (!document.hidden) this._drawCharts(true); }, 300000);
    window.addEventListener('hashchange', this._onHash = () => {
      const v = location.hash.slice(1);
      if (VIEWS.some(([k]) => k === v) && v !== this._view) { this._view = v; this._render(); }
    });
  }

  disconnectedCallback() {
    clearInterval(this._timer); clearInterval(this._chartTimer); this._timer = null;
    if (this._onHash) window.removeEventListener('hashchange', this._onHash);
  }
  connectedCallback() { if (this.config) { this._start(); this._render(); } }

  /* --------------------------------------------------------- state utils */
  _st(id) { return id ? this._hass.states[id] : undefined; }
  _num(id) { const s = this._st(id); if (!s) return NaN; const v = parseFloat(s.state); return Number.isFinite(v) ? v : NaN; }
  _unit(id) { return this._st(id)?.attributes?.unit_of_measurement || ''; }
  _name(id) { return this._st(id)?.attributes?.friendly_name || id; }
  _slot(k) { return this.config.slots[k] || ''; }
  _cop(k) { const v = this._num(this._slot(k)); return v > 0.2 && v < 9 ? v : NaN; }
  _on(id) { return this._st(id)?.state === 'on'; }
  _text(id) {
    const s = this._st(id);
    if (!s) return '—';
    const st = s.state;
    if (st === 'unavailable') return 'nepasiekiama';
    if (st === 'unknown') return '—';
    const dc = s.attributes.device_class;
    if (id.startsWith('binary_sensor.')) {
      if (dc === 'running') return st === 'on' ? 'veikia' : 'stovi';
      if (dc === 'motion' || dc === 'occupancy') return st === 'on' ? 'judesys' : 'ramu';
      if (dc === 'door' || dc === 'window' || dc === 'opening') return st === 'on' ? 'atidaryta' : 'uždaryta';
      return st === 'on' ? 'įjungta' : 'išjungta';
    }
    const map = { on: 'įjungta', off: 'išjungta', docked: 'stotelėje', cleaning: 'valo', idle: 'laukia', playing: 'groja', paused: 'pauzė', heat: 'šildymas', auto: 'auto', ready: 'paruošta', inactive: 'neaktyvi', recording: 'įrašo', streaming: 'transliuoja', closed: 'uždaryta', open: 'atidaryta' };
    return map[st] ?? st;
  }
  /** Power-ish values: entity value converted to W. */
  _watts(id) { const v = this._num(id); const u = this._unit(id); return u === 'kW' ? v * 1000 : v; }
  _calc() {
    const c = {};
    const sp = this._watts(this._slot('solar_power'));
    const gp = this._watts(this._slot('grid_power'));
    let hp = this._watts(this._slot('home_power'));
    if (!this._slot('home_power') && Number.isFinite(gp)) hp = (Number.isFinite(sp) ? sp : 0) + gp;
    c.solar = sp; c.grid = gp; c.home = hp;
    let lightsOn = 0, lightsTotal = 0, lightW = 0;
    c.roomOn = this.config.rooms.map((r) => {
      let on = 0;
      for (const l of r.lights || []) { const ids = ents(l).filter((e) => this._st(e)); if (ids.length) { lightsTotal++; if (ids.some((e) => this._on(e))) { on++; lightsOn++; } } }
      for (const p of r.power || []) { const w = this._watts(p); if (Number.isFinite(w)) lightW += w; }
      return on;
    });
    c.lightsOn = lightsOn; c.lightsTotal = lightsTotal; c.lightW = lightW;
    return c;
  }

  /* -------------------------------------------------------------- render */
  _schedule() {
    if (this._pending) return;
    this._pending = setTimeout(() => { this._pending = null; this._refresh(); }, 400);
  }

  _render() {
    const v = this._view;
    const admin = this._hass.user?.is_admin;
    const title = v === 'overview' ? this.config.title : TITLES[v];
    const sub = v === 'overview' ? this.config.subtitle : { heating: 'Temperatūros, kompresorius ir efektyvumas vienoje laiko juostoje.', ventilation: 'Rekuperatorius: kiek oro įeina, kiek išeina ir kokios temperatūros.', rooms: 'Šviesos, galia ir klimatas pagal kambarį. Bakstelėk – įjungsi, palaikyk – daugiau.', plan: 'Bakstelėk šviestuvą – įjungsi, palaikyk – spalva ir ryškumas. Redaguoti – baldai, šviesos, sensoriai.', history: 'Bet kurio sensoriaus istorija.', settings: 'Pasirink, kurie sensoriai kur rodomi. Pakeitimai saugomi Home Assistant.' }[v];
    this.shadowRoot.innerHTML = `<style>${CSS}</style>
<div class="wrap ${this._editing ? 'editing' : ''}">
 <aside>
  <div class="brand"><i class="pulse" id="conn"></i>Observatorija</div>
  <nav aria-label="Skydelis">${VIEWS.map(([k, ic, l]) => (k === 'settings' && !admin) ? '' : `<button data-view="${k}" ${k === v ? 'aria-current="page"' : ''}>${customElements.get('ha-icon') ? `<ha-icon icon="${MDI[k]}"></ha-icon>` : `<b class="ic">${ic}</b>`}<span>${l}</span></button>`).join('')}</nav>
 </aside>
 <main>
  <header><div class="ht"><button class="menu" id="menu" aria-label="Meniu">☰</button><h1>${esc(title)}</h1></div>
   <div class="mode"><span id="clock"></span>${admin && v !== 'settings' ? `<button id="editBtn" class="icon-btn ${this._editing ? 'on' : ''}" title="${this._editing ? 'Baigti redaguoti' : 'Redaguoti'}">${this._editing ? '✓' : '✎'}</button>` : ''}</div></header>
  ${this._loadError ? `<div class="card" style="border-color:#ffb38a;margin-bottom:20px">Nepavyko nuskaityti išsaugotos konfigūracijos (${esc(this._loadError)}). Rodomi numatytieji nustatymai.</div>` : ''}
  <section id="view">${this['_v_' + v] ? this['_v_' + v]() : ''}</section>
  <footer><span id="footTime"></span><span>v${VERSION}</span></footer>
 </main>
</div>`;
    this._wire();
    this._clock();
    this._refresh(true);
    this._drawCharts(false);
  }

  _wire() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => { this._go(b.dataset.view); });
    root.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => this._go(b.dataset.go));
    const menu = root.getElementById('menu');
    if (menu) menu.onclick = () => this.dispatchEvent(new Event('hass-toggle-menu', { bubbles: true, composed: true }));
    const eb = root.getElementById('editBtn');
    if (eb) eb.onclick = () => { this._editing = !this._editing; this._render(); };
    root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); this._focusField = b.dataset.edit; this._go('settings'); });
    root.querySelectorAll('[data-more]').forEach((el) => el.addEventListener('click', () => this._more(el.dataset.more)));
    root.querySelectorAll('[data-toggle]').forEach((el) => this._press(el, () => this._toggle(el.dataset.toggle), () => this._more(el.dataset.toggle.split(',')[0])));
    root.querySelectorAll('[data-roomoff]').forEach((b) => b.onclick = () => {
      const r = this.config.rooms[+b.dataset.roomoff];
      const ids = (r.lights || []).flatMap(ents).filter((l) => this._on(l));
      if (ids.length) this._hass.callService('light', 'turn_off', { entity_id: ids });
    });
    root.querySelectorAll('select[data-range]').forEach((s) => s.onchange = () => this._drawCharts(false));
    if (this._view === 'settings') this._wireSettings();
    if (this._view === 'plan') this._mountPlan();
    if (this._view === 'history') this._wireHistory();
  }

  _go(v) { if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v); this._view = v; this._render(); this.shadowRoot.querySelector('main')?.scrollIntoView?.({ block: 'start' }); }
  _more(id) { if (!id) return; this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true })); }
  _toggle(idList) {
    const ids = String(idList).split(',').filter((e) => this._st(e));
    if (!ids.length) return;
    // a group goes to one state: any on → all off, otherwise all on
    const anyOn = ids.some((e) => this._on(e));
    const lights = ids.filter((e) => e.startsWith('light.')), other = ids.filter((e) => !e.startsWith('light.'));
    if (lights.length) this._hass.callService('light', anyOn ? 'turn_off' : 'turn_on', { entity_id: lights });
    if (other.length) this._hass.callService('homeassistant', anyOn ? 'turn_off' : 'turn_on', { entity_id: other });
  }
  /** Tap = action, long press (500 ms) = more-info. */
  _press(el, tap, hold) {
    let t, held = false;
    const start = () => { held = false; t = setTimeout(() => { held = true; hold(); }, 500); };
    const end = () => clearTimeout(t);
    el.addEventListener('pointerdown', start); el.addEventListener('pointerup', end); el.addEventListener('pointerleave', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', (e) => { e.preventDefault(); if (!held) tap(); });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); });
  }
  _clock() {
    const c = this.shadowRoot?.getElementById('clock');
    if (c) c.textContent = new Date().toLocaleString('lt-LT', { weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const conn = this.shadowRoot?.getElementById('conn');
    if (conn) conn.classList.toggle('bad', this._hass.connected === false);
  }

  /* ------------------------------------------------- reusable fragments */
  _edit(key) { return `<button class="edit" data-edit="${esc(key)}" title="Keisti sensorių">✎</button>`; }
  _bind(id, cls = 'reading') { return `<div class="${cls}" data-ent="${esc(id)}"><b>—</b><small></small></div>`; }
  _stat(label, slotKey, color = 'sage', note = '', d = '') {
    const id = this._slot(slotKey);
    return `<article class="card c-${color} ${d}" ${id ? `data-more="${esc(id)}" style="cursor:pointer"` : ''}>${this._edit('slots.' + slotKey)}<div class="label">${esc(label)}</div>${id ? this._bind(id) : '<div class="reading" style="color:var(--muted)">—</div>'}<p class="note" style="margin:0;font-size:10px">${note || (id ? '' : 'Sensorius nepasirinktas')}</p></article>`;
  }

  /* --------------------------------------------------------------- views */
  _v_overview() {
    const s = (k) => this._slot(k);
    const pvRows = (this.config.pv || []).map((p, i) => `<div class="row" style="display:block"><div style="display:flex;justify-content:space-between"><span>${esc(p.label)}</span><b data-ent="${esc(p.entity)}" class="val"><b>—</b><small></small></b></div><div class="bar" style="--c:var(--gold)"><i data-pv="${i}"></i></div></div>`).join('');
    const tiles = (this.config.tiles || []).map((t, i) => `<article class="card tile c-${esc(t.color || 'sage')} d${(i % 6) + 1}" data-more="${esc(t.entity)}">${this._edit('tiles')}<div class="label">${esc(t.label || this._name(t.entity))}</div>${this._bind(t.entity)}</article>`).join('');
    return `
<div class="overview-grid">
 <article class="card scene ${this.config.floorplan ? 'isoscene' : ''}" id="scene">${this._edit('slots.solar_power')}${this.config.floorplan ? isoScene(this.config.floorplan, this.config.iso || {}) : SCENE}
  <div class="scene-caption"><span id="capSmall"></span><h2 id="capBig">Kas vyksta namuose?</h2></div></article>
 <div class="energy-cards">
  <article class="card energy-card c-gold d1" data-more="${esc(s('solar_power'))}">${this._edit('slots.solar_power')}<div class="label">Saulės gamyba</div><div class="reading" data-calc="solar"><b>—</b><small></small></div><p id="solarNote">Tik elektrinės gamyba.</p><div class="spark" data-spark="solar_power" data-color="#f5c56b"></div></article>
  <article class="card energy-card c-orange d2" ${s('home_power') ? `data-more="${esc(s('home_power'))}"` : ''}>${this._edit('slots.home_power')}<div class="label">Namų suvartojimas</div><div class="reading" data-calc="home"><b>—</b><small></small></div><p id="homeNote">${s('home_power') ? 'Viso namo poreikis.' : s('grid_power') ? 'Skaičiuojama: saulė + tinklas.' : 'Pasirink P1 / tinklo sensorių.'}</p><div class="spark" data-spark="home_power" data-color="#ffb38a"></div></article>
  <article class="card energy-card c-sage d3" ${s('grid_power') ? `data-more="${esc(s('grid_power'))}"` : ''}>${this._edit('slots.grid_power')}<div class="label" id="gridLabel">Tinklas / importas</div><div class="reading" data-calc="gridAbs"><b>—</b><small></small></div><p>${s('grid_power') ? 'Teigiama – perkama, neigiama – atiduodama.' : 'Sensorius nepasirinktas.'}</p><div class="spark" data-spark="grid_power" data-color="#5dd5fb"></div></article>
  <article class="card energy-card c-blue d4" data-more="${esc(s('hp_today'))}">${this._edit('slots.hp_today')}<div class="label">Šilumos siurblys šiandien</div>${this._bind(s('hp_today'))}<p id="hpNote">—</p><div class="spark" data-spark="hp_supply" data-color="#b5c4ff"></div></article>
 </div>
</div>
<div class="lower-grid">
 <article class="card chart-card d2">${this._edit('slots.solar_power')}<div class="heading"><h2>Energija</h2>
  <select data-range="energy" aria-label="Laikotarpis"><option value="24">Paskutinės 24 val.</option><option value="6">Paskutinės 6 val.</option><option value="1">Paskutinė valanda</option><option value="168">7 dienos</option></select></div>
  <div class="legend"><span style="--c:var(--gold)">Saulės gamyba</span>${s('home_power') ? '<span style="--c:var(--orange)">Namų suvartojimas</span>' : ''}${s('grid_power') ? '<span style="--c:var(--sage)">Tinklas</span>' : ''}</div>
  <div class="chart" data-chart="energy"></div></article>
 <article class="card d3"><h2>Šiandien</h2>
  <div class="row" style="display:block"><div style="display:flex;justify-content:space-between"><span>Pagaminta / prognozė</span><b id="todayVsFc">—</b></div><div class="bar"><i id="fcBar"></i></div></div>
  ${pvRows}
  <div class="row"><span>Šviesos įjungtos</span><b id="lightsOn">—</b></div>
  <div class="row"><span>Apšvietimo galia</span><b data-calc="lightW" class="val"><b>—</b><small></small></b></div>
  ${s('battery') ? `<div class="row" data-more="${esc(s('battery'))}" style="cursor:pointer"><span>${esc(this._name(s('battery')))}</span><b data-ent="${esc(s('battery'))}" class="val"><b>—</b><small></small></b></div>` : ''}
</article>
</div>
${tiles ? `<div class="tiles">${tiles}</div>` : ''}`;
  }

  _v_plan() {
    const has = !!this.config.floorplan;
    const dirty = !!this._planDraft;
    return `
${(this._editing || dirty) ? `<div class="card" style="padding:14px 18px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
 <span class="msg" id="planMsg">${dirty ? 'Plane yra neišsaugotų pakeitimų.' : 'Redagavimo režimas: pridėk baldus, šviesas ir sensorius.'}</span>
 <div class="actions">${dirty ? '<button id="planCancel">Atšaukti</button>' : ''}<label class="button" style="font-size:11px;padding:7px 10px">Importuoti planą<input type="file" id="planImport" accept=".json" hidden></label>${has || dirty ? '<button id="planExport">Eksportuoti planą</button>' : ''}<button class="primary" id="planSave" ${dirty ? '' : 'disabled'} style="${dirty ? 'background:#414659;border-color:#8b90a5' : ''}">Išsaugoti planą</button></div></div>` : ''}
<div id="fpHost"></div>
`;
  }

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
        const cfg = { ...this.config, floorplan: this._planDraft };
        await this._hass.callWS({ type: `${WS}/config/save`, config: cfg });
        this.config = cfg; this._planDraft = null; this._render();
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
  }

  _v_heating() {
    const s = (k) => this._slot(k);
    return `
<article class="card diagram" data-more="${esc(s('hp_climate'))}">${this._edit('slots.hp_supply')}
<svg viewBox="0 0 800 250">
 <rect x="40" y="55" width="160" height="150" rx="8" fill="#272a34" stroke="#414659"/>
 <circle cx="120" cy="130" r="50" fill="#191b25" stroke="#414659"/>
 <g id="hFan" class="spin" style="transform-origin:120px 130px;--dur:.8s"><path d="M120 130 L120 88 M120 130 L156 151 M120 130 L84 151" stroke="#5dd5fb" stroke-width="5" stroke-linecap="round"/></g>
 <circle cx="120" cy="130" r="6" fill="#5dd5fb"/>
 <text x="40" y="40" class="lbl">LAUKO BLOKAS</text>
 <text x="40" y="232" class="lbl" id="hCompTxt">KOMPRESORIUS —</text>
 <path d="M200 95 H560" stroke="#3a2a24" stroke-width="10" stroke-linecap="round"/>
 <path d="M560 165 H200" stroke="#26304a" stroke-width="10" stroke-linecap="round"/>
 <path id="hSup" class="flow off" d="M200 95 H560" stroke="#ffb38a" stroke-width="4"/>
 <path id="hRet" class="flow off" d="M560 165 H200" stroke="#b5c4ff" stroke-width="4"/>
 <text x="250" y="80" class="lbl">TIEKIAMA</text><text x="350" y="80" class="big" data-ent="${esc(s('hp_supply'))}" data-plain="1">—</text>
 <text x="250" y="195" class="lbl">GRĮŽTAMA</text><text x="350" y="195" class="big" data-ent="${esc(s('hp_return'))}" data-plain="1">—</text>
 <rect x="560" y="55" width="200" height="150" rx="8" fill="#272a34" stroke="#414659"/>
 <text x="580" y="82" class="lbl">NAMAS / ŠILDYMAS</text>
 <text x="760" y="40" class="big" text-anchor="end" data-ent="${esc(s('hp_thermal'))}" data-plain="1"></text>
 <path d="M585 110 q12 -12 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" stroke="#ffb38a" stroke-width="2" fill="none" opacity=".7"/>
 <rect x="585" y="128" width="40" height="64" rx="5" fill="#191b25" stroke="#414659"/>
 <rect id="tankFill" x="587" y="190" width="36" height="0" rx="3" fill="#ffb38a" opacity=".75" style="transition:all 1.5s"/>
 <text x="640" y="150" class="lbl">KARŠTAS VANDUO</text>
 <text x="640" y="178" class="big" data-ent="${esc(s('hp_hot_water'))}" data-plain="1">—</text>
 <text x="640" y="196" class="lbl" id="tankMax"></text>
</svg></article>
<div class="copgrid">
 <article class="card copcard d1" data-more="${esc(s('hp_cop_system_month'))}">${this._edit('slots.hp_cop_system_month')}
  <div class="label">COP šį mėnesį</div>
  <svg viewBox="0 0 200 120" class="gauge"><path class="gtrack" d="M20 110 A80 80 0 0 1 180 110"/><path id="copArc" class="garc" d="M20 110 A80 80 0 0 1 180 110" pathLength="100"/><text id="copVal" x="100" y="98" text-anchor="middle" class="gval">—</text></svg>
  <div class="gsub" id="copSub">kaupiami duomenys…</div></article>
 <article class="card c-orange d2" data-more="${esc(s('hp_thermal'))}">${this._edit('slots.hp_thermal')}
  <div class="label">Šiluminė galia dabar</div>${s('hp_thermal') ? this._bind(s('hp_thermal')) : '<div class="reading">—</div>'}
  <div class="split"><span>Šildymas <b data-ent="${esc(s('hp_thermal_heating'))}" class="val"><b>—</b><small></small></b></span><span>Karštas vanduo <b data-ent="${esc(s('hp_thermal_dhw'))}" class="val"><b>—</b><small></small></b></span></div>
  <div class="spark" data-spark="hp_thermal" data-color="#ffb38a"></div></article>
 <article class="card d3">${this._edit('slots.hp_cop_heating_month')}<h2>Efektyvumas</h2>
  <div class="cmp head"><span></span><span>šiandien</span><span>vakar</span><span>šis mėn.</span><span>praėjęs</span></div>
  ${['heating', 'dhw', 'system'].map((k, i) => `<div class="cmp" data-cmp="hp_cop_${k}_month|hp_cop_${k}_last" data-day="hp_cop_${k}_today|hp_cop_${k}_yesterday" data-more="${esc(s('hp_cop_' + k + '_today'))}"><span>${['Šildymas', 'Karštas vanduo', 'Sistema'][i]}</span><span class="d t">—</span><span class="d y">—</span><b class="now">—</b><span class="prev">—</span></div>`).join('')}
  <div class="cmp yr"><span>SCOP šiais metais</span><b data-ent="${esc(s('hp_scop_year'))}" data-plain="1">—</b><span class="prev" title="Viessmann skaičiuojamas">${(() => { const v = this._num(s('hp_scop')); return Number.isFinite(v) ? 'VI ' + nf(v, 1) : ''; })()}</span></div></article>
</div>
<div class="three">
 ${this._stat('Karštas vanduo', 'hp_hot_water', 'orange', '', 'd1')}
 ${this._stat('Lauke', 'hp_outdoor', 'blue', '', 'd2')}
 ${this._stat('Elektra šiandien', 'hp_today', 'gold', '', 'd3')}
</div>
<div class="four">
 ${this._stat('Vandens srautas', 'hp_flow', 'blue', '', 'd1')}
 ${this._stat('Šildymui šiandien', 'hp_heating_today', 'orange', '', 'd2')}
 ${this._stat('Karštam vandeniui šiandien', 'hp_dhw_today', 'orange', '', 'd3')}
 ${this._stat('Šildymo strypo valandos', 'hp_rod_hours', 'rose', '', 'd4')}
</div>
<article class="card chart-card">${this._edit('slots.hp_hot_water')}<div class="heading"><h2>Temperatūros</h2>
 <select data-range="heat"><option value="24">24 val.</option><option value="6">6 val.</option><option value="72">3 dienos</option><option value="168">7 dienos</option></select></div>
 <div class="legend"><span style="--c:var(--orange)">Karštas vanduo</span><span style="--c:var(--gold)">Tiekiama</span><span style="--c:var(--blue)">Lauke</span><span style="--c:#5dd5fb">Kompresorius veikia</span></div>
 <div class="chart tall" data-chart="heat"></div></article>
<article class="card chart-card">${this._edit('slots.hp_thermal')}<div class="heading"><h2>Šiluminė galia</h2>
 <select data-range="thermal"><option value="24">24 val.</option><option value="6">6 val.</option><option value="72">3 dienos</option><option value="168">7 dienos</option></select></div>
 <div class="legend"><span style="--c:var(--orange)">Šildymas</span><span style="--c:var(--blue)">Karštas vanduo</span><span style="--c:#5dd5fb">Kompresorius veikia</span></div>
 <div class="chart" data-chart="thermal"></div></article>`;
  }

  _v_ventilation() {
    const s = (k) => this._slot(k);
    return `
<article class="card diagram">${this._edit('slots.hrv_supply_temp')}
<svg viewBox="0 0 800 300">
 <path d="M60 60 L400 150 L740 240" stroke="#232a40" stroke-width="18" fill="none" stroke-linecap="round"/>
 <path d="M740 60 L400 150 L60 240" stroke="#2a2a3a" stroke-width="18" fill="none" stroke-linecap="round"/>
 <path id="vIn" class="flow" d="M60 60 L400 150" stroke="#b5c4ff" stroke-width="4"/>
 <path id="vSup" class="flow" d="M400 150 L740 240" stroke="#f5c56b" stroke-width="4"/>
 <path id="vExt" class="flow" d="M740 60 L400 150" stroke="#ffb38a" stroke-width="4"/>
 <path id="vExh" class="flow" d="M400 150 L60 240" stroke="#88d1ec" stroke-width="4"/>
 <rect x="355" y="105" width="90" height="90" rx="6" transform="rotate(45 400 150)" fill="#272a34" stroke="#8b90a5"/>
 <path d="M372 150 H428 M400 122 V178" stroke="#414659"/>
 <g transform="translate(600 203)"><circle r="17" fill="#191b25" stroke="#8b90a5"/><g id="fanS" class="spin on" style="transform-origin:0 0"><path d="M0 0 L0 -12 M0 0 L10 6 M0 0 L-10 6" stroke="#f5c56b" stroke-width="3" stroke-linecap="round"/></g></g>
 <g transform="translate(200 203)"><circle r="17" fill="#191b25" stroke="#8b90a5"/><g id="fanE" class="spin on" style="transform-origin:0 0"><path d="M0 0 L0 -12 M0 0 L10 6 M0 0 L-10 6" stroke="#ffb38a" stroke-width="3" stroke-linecap="round"/></g></g>
 <text x="40" y="30" class="lbl">LAUKO ORAS</text><text x="40" y="52" class="big" data-ent="${esc(s('hrv_outdoor'))}" data-plain="1">—</text>
 <text x="760" y="30" class="lbl" text-anchor="end">IŠ NAMŲ</text><text x="760" y="52" class="big" text-anchor="end" data-ent="${esc(s('hrv_exhaust_flow'))}" data-plain="1">—</text>
 <text x="760" y="268" class="lbl" text-anchor="end">Į NAMUS</text><text x="760" y="292" class="big" text-anchor="end" id="vSupTxt">—</text>
 <text x="40" y="268" class="lbl">LAUKAN</text><text x="40" y="292" class="big" id="vExhTxt">—</text>
 <text x="400" y="232" class="lbl" text-anchor="middle" id="vBypass">BYPASS —</text>
</svg></article>
<div class="four" style="margin-top:20px">
 ${this._stat('Tiekiamas srautas', 'hrv_supply_flow', 'gold', '', 'd1')}
 ${this._stat('Šalinamas srautas', 'hrv_exhaust_flow', 'orange', '', 'd2')}
 ${this._stat('Tiekiamo oro drėgmė', 'hrv_supply_hum', 'blue', '', 'd3')}
 ${this._stat('Filtras', 'hrv_filter_days', 'rose', '<span id="filterTxt"></span>', 'd4')}
</div>
<div class="lower-grid">
 <article class="card chart-card">${this._edit('slots.hrv_supply_temp')}<div class="heading"><h2>Temperatūros</h2>
  <select data-range="vent"><option value="24">24 val.</option><option value="6">6 val.</option><option value="72">3 dienos</option></select></div>
  <div class="legend"><span style="--c:var(--gold)">Tiekiamas oras</span><span style="--c:var(--blue)">Lauko oras</span><span style="--c:#88d1ec">Šalinamas oras</span></div>
  <div class="chart" data-chart="vent"></div></article>
 <article class="card"><h2>Ventiliatoriai</h2>
  <div class="row"><span>Tiekimo ventiliatorius</span><b data-ent="${esc(s('hrv_supply_rpm'))}" class="val"><b>—</b><small></small></b></div>
  <div class="row"><span>Ištraukimo ventiliatorius</span><b data-ent="${esc(s('hrv_exhaust_rpm'))}" class="val"><b>—</b><small></small></b></div>
  <div class="row"><span>Šalinamo oro drėgmė</span><b data-ent="${esc(s('hrv_exhaust_hum'))}" class="val"><b>—</b><small></small></b></div>
  ${s('hrv_boost') ? `<div class="row"><span>Boost režimas</span><button class="chip" data-toggle="${esc(s('hrv_boost'))}" id="boostChip"><i></i><span>—</span></button></div>` : ''}
 </article>
</div>`;
  }

  _v_rooms() {
    const rooms = this.config.rooms.map((r, i) => {
      const chips = (r.lights || []).map((l) => `<button class="chip" data-toggle="${esc(ents(l).join(','))}" data-light="${esc(ents(l).join(','))}"><i></i><span>${esc(this._lightName(l, r.name))}</span>${ents(l).length > 1 ? `<small style="color:var(--muted)">×${ents(l).length}</small>` : ''}</button>`).join('');
      const extras = (r.extras || []).map((x) => `<button class="chip extra" data-more="${esc(x)}" data-extra="${esc(x)}"><span>${esc(this._short(x, r.name))}</span><small style="color:var(--muted)" data-xs="${esc(x)}"></small></button>`).join('');
      return `<article class="card room d${(i % 6) + 1}">${this._edit('rooms')}<h2>${esc(r.name)}</h2>
 <div class="meta"><span>Šviesos <b data-roomcount="${i}">—</b></span><span>Galia <b data-roompower="${i}">—</b></span>${r.temperature ? `<span>Temp. <b data-ent="${esc(r.temperature)}" class="val"><b>—</b><small></small></b></span>` : ''}${r.humidity ? `<span>Drėgmė <b data-ent="${esc(r.humidity)}" class="val"><b>—</b><small></small></b></span>` : ''}${r.motion ? `<span data-motion="${esc(r.motion)}">Judesys <b>—</b></span>` : ''}</div>
 <div class="chips">${chips || '<span class="note" style="margin:0">Šviesų nepriskirta.</span>'}${extras}</div>
 <div class="room-foot"><span></span>${(r.lights || []).length ? `<button class="icon-btn" data-roomoff="${i}" title="Išjungti visas šviesas">⏻</button>` : ''}</div></article>`;
    }).join('');
    return `<div class="rooms">${rooms}</div>`;
  }

  /** Display name for a light or a light group (common prefix: "Didelis kvadratas 1/2" → "Didelis kvadratas"). */
  _lightName(l, roomName) {
    const ids = ents(l);
    if (ids.length < 2) return this._short(ids[0], roomName);
    const names = ids.map((e) => this._short(e, roomName));
    let pre = names[0];
    for (const n of names) while (pre && !n.startsWith(pre)) pre = pre.slice(0, -1);
    pre = pre.replace(/[\s·\-]+(Light)?\s*\d*$/i, '').trim();
    return pre.length >= 3 ? pre : names.join(' + ');
  }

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
  }

  _v_history() {
    const opts = this._historyCandidates().map((id) => `<option value="${esc(id)}">${esc(this._name(id))}</option>`).join('');
    const cur = this._histEntity || this._slot('solar_power');
    return `
<article class="card chart-card"><div class="heading"><h2>Rodmuo</h2>
 <select data-range="hist"><option value="24">24 val.</option><option value="6">6 val.</option><option value="72">3 dienos</option><option value="168">7 dienos</option><option value="720">30 dienų</option></select></div>
 <div class="pick"><input id="histPick" list="dl-hist" value="${esc(cur)}" placeholder="sensor.…"><datalist id="dl-hist">${opts}${Object.keys(this._hass.states).filter((e) => e.startsWith('sensor.') && Number.isFinite(parseFloat(this._hass.states[e].state))).map((e) => `<option value="${esc(e)}">${esc(this._name(e))}</option>`).join('')}</datalist><span class="note" id="histName" style="margin:0"></span></div>
 <div class="chart tall" data-chart="hist" style="margin-top:18px"></div><p class="note" id="coverage"></p></article>
<article class="card" style="margin-top:20px"><div class="heading"><h2>Paskutiniai pakeitimai</h2><span class="unit">12 naujausių</span></div>
 <div class="table-scroll"><table><thead><tr><th>Laikas</th><th>Reikšmė</th></tr></thead><tbody id="histTable"></tbody></table></div></article>`;
  }

  _historyCandidates() {
    const ids = new Set();
    Object.values(this.config.slots).forEach((e) => e && e.startsWith('sensor.') && ids.add(e));
    (this.config.pv || []).forEach((p) => p.entity && ids.add(p.entity));
    (this.config.tiles || []).forEach((t) => t.entity && ids.add(t.entity));
    this.config.rooms.forEach((r) => { (r.power || []).forEach((p) => ids.add(p)); r.temperature && ids.add(r.temperature); r.humidity && ids.add(r.humidity); });
    return [...ids].filter((e) => this._st(e));
  }

  _wireHistory() {
    const inp = this.shadowRoot.getElementById('histPick');
    inp.onchange = () => { if (this._st(inp.value)) { this._histEntity = inp.value; this._drawCharts(false); } };
  }

  /* ----------------------------------------------------------- settings */
  _v_settings() {
    if (!this._draft) this._draft = clone(this.config);
    const d = this._draft;
    const field = (path, label, doms, hint) => {
      const val = getPath(d, path) || '';
      return `<label class="field" data-field="${esc(path)}"><span>${esc(label)}${hint ? `<em>${esc(hint)}</em>` : ''}</span><input data-path="${esc(path)}" list="dl-${doms.join('-')}" value="${esc(val)}" placeholder="pasirink arba įvesk entity_id" autocomplete="off"><small data-prev="${esc(path)}"></small></label>`;
    };
    const list = (path, doms) => {
      const arr = getPath(d, path) || [];
      return `<div class="elist" data-list="${esc(path)}">${arr.map((e, i) => `<span class="chip ${ents(e).every((x) => this._st(x)) ? '' : 'na'}" title="${esc(ents(e).join(' + '))}"><span>${esc(ents(e).map((x) => this._name(x)).join(' + '))}</span>${ents(e).length > 1 ? '<small style="color:var(--gold)">grupė</small>' : ''}<button data-rm="${esc(path)}" data-i="${i}" aria-label="Pašalinti">×</button></span>`).join('')}
        <span class="adder"><input list="dl-${doms.join('-')}" placeholder="+ pridėti… (kelis per kablelį = viena grupė)" data-addinput="${esc(path)}"><button data-add="${esc(path)}">+</button></span></div>`;
    };
    const sections = Object.entries(SLOTS).map(([k, sec]) => `
<article class="card"><div class="eyebrow">${sec.eyebrow}</div><h2>${sec.title}</h2>
 <div class="fields">${sec.fields.map(([key, label, doms, hint]) => field('slots.' + key, label, doms, hint)).join('')}</div>
 ${k === 'energy' ? `<h2 style="font-size:16px;margin-top:22px">Saulės stygos</h2>${(d.pv || []).map((p, i) => `<div class="tilerow" style="grid-template-columns:1fr 2fr auto"><input data-path="pv.${i}.label" value="${esc(p.label)}" placeholder="Pavadinimas"><input data-path="pv.${i}.entity" list="dl-sensor" value="${esc(p.entity)}"><button data-del="pv" data-i="${i}">Šalinti</button></div>`).join('')}<button data-new="pv" style="margin-top:10px;font-size:11px">+ Styga</button>` : ''}
</article>`).join('');
    const rooms = d.rooms.map((r, i) => `
<div class="roomedit" data-field="rooms.${i}">
 <div class="top"><input data-path="rooms.${i}.name" value="${esc(r.name)}"><button data-up="${i}" ${i === 0 ? 'disabled' : ''}>↑</button><button data-down="${i}" ${i === d.rooms.length - 1 ? 'disabled' : ''}>↓</button><span style="flex:1"></span><button data-del="rooms" data-i="${i}">Šalinti kambarį</button></div>
 <div class="field" style="margin-top:12px"><span>Šviesos (bakstelėjus įjungia/išjungia). Kelios vieno šviestuvo išvestys – įvesk per kablelį, jos bus valdomos kartu.</span>${list(`rooms.${i}.lights`, ['light', 'switch'])}</div>
 <div class="field" style="margin-top:12px"><span>Galios sensoriai (sumuojami, W)</span>${list(`rooms.${i}.power`, ['sensor'])}</div>
 <div class="grid2">${field(`rooms.${i}.temperature`, 'Temperatūra', ['sensor'])}${field(`rooms.${i}.humidity`, 'Drėgmė', ['sensor'])}${field(`rooms.${i}.motion`, 'Judesio daviklis', ['binary_sensor'])}</div>
 <div class="field" style="margin-top:12px"><span>Kiti įrenginiai (bakstelėjus atsidaro informacija)</span>${list(`rooms.${i}.extras`, ['any'])}</div>
</div>`).join('');
    const tiles = (d.tiles || []).map((t, i) => `<div class="tilerow"><input data-path="tiles.${i}.label" value="${esc(t.label)}" placeholder="Pavadinimas"><input data-path="tiles.${i}.entity" list="dl-any" value="${esc(t.entity)}"><select data-path="tiles.${i}.color">${Object.keys(COLORS).map((c) => `<option ${t.color === c ? 'selected' : ''}>${c}</option>`).join('')}</select><button data-del="tiles" data-i="${i}">Šalinti</button></div>`).join('');
    return `
${this._datalists()}
<div class="form">
<article class="card"><div class="eyebrow">BENDRA</div><h2>Antraštė.</h2><div class="fields">
 <label class="field"><span>Pavadinimas</span><input data-path="title" value="${esc(d.title)}"></label>
 <label class="field"><span>Paantraštė</span><input data-path="subtitle" value="${esc(d.subtitle)}"></label></div></article>
${sections}
<article class="card" data-field="rooms"><div class="eyebrow">KAMBARIAI</div><h2>Kas kuriame kambaryje.</h2>
 <p style="font-size:13px">Gali sugeneruoti kambarius iš Home Assistant zonų (Areas) – šviesos, temperatūra, drėgmė ir judesys bus priskirti automatiškai. Esami kambariai bus pakeisti.</p>
 <div class="actions"><button id="fromAreas">↻ Sugeneruoti iš HA zonų</button><button data-new="rooms">+ Naujas kambarys</button></div>
 ${rooms}</article>
<article class="card" data-field="tiles"><div class="eyebrow">PAPILDOMOS PLYTELĖS</div><h2>Bet kas, ką nori matyti apžvalgoje.</h2>
 ${tiles}<button data-new="tiles" style="margin-top:12px;font-size:11px">+ Plytelė</button></article>
<article class="card"><div class="eyebrow">ATSARGINĖ KOPIJA</div><h2>Eksportas ir atstatymas.</h2>
 <div class="actions"><button id="exportBtn">Eksportuoti JSON</button><label class="button" style="font-size:11px;padding:7px 10px">Importuoti JSON<input type="file" id="importBtn" accept=".json" hidden></label><button id="resetBtn">Atstatyti numatytuosius</button></div></article>
</div>
<div class="savebar"><span class="msg" id="saveMsg">Pakeitimai neišsaugoti, kol nepaspausi „Išsaugoti“.</span><div class="actions"><button id="cancelBtn">Atšaukti</button><button class="primary" id="saveBtn">Išsaugoti</button></div></div>`;
  }

  _datalists() {
    const by = {};
    for (const [id, s] of Object.entries(this._hass.states)) {
      const dom = id.split('.')[0];
      (by[dom] ||= []).push([id, s.attributes.friendly_name || id]);
    }
    const combos = new Set(['any']);
    Object.values(SLOTS).forEach((s) => s.fields.forEach((f) => combos.add(f[2].join('-'))));
    ['sensor', 'binary_sensor', 'light-switch'].forEach((c) => combos.add(c));
    return [...combos].map((c) => {
      const doms = c === 'any' ? Object.keys(by) : c.split('-');
      const opts = doms.flatMap((dm) => by[dm] || []).sort((a, b) => a[0].localeCompare(b[0]));
      return `<datalist id="dl-${c}">${opts.map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join('')}</datalist>`;
    }).join('');
  }

  _wireSettings() {
    const root = this.shadowRoot;
    const d = this._draft;
    const msg = (t) => { root.getElementById('saveMsg').textContent = t; };
    const rerender = () => { const sy = window.scrollY; this._render(); window.scrollTo(0, sy); };
    const preview = (path) => {
      const el = root.querySelector(`[data-prev="${path}"]`);
      if (!el) return;
      const id = getPath(d, path);
      if (!id) { el.textContent = ''; el.className = ''; return; }
      const st = this._st(id);
      if (!st) { el.textContent = 'nerastas – patikrink entity_id'; el.className = 'bad'; return; }
      const n = parseFloat(st.state);
      el.className = '';
      el.textContent = 'dabar: ' + (Number.isFinite(n) ? (() => { const f = fmtVal(n, this._unit(id)); return f.n + ' ' + f.u; })() : this._text(id)) + ' · ' + (st.attributes.friendly_name || '');
    };
    root.querySelectorAll('[data-path]').forEach((inp) => {
      const p = inp.dataset.path;
      preview(p);
      inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { setPath(d, p, inp.value.trim()); preview(p); msg('Yra neišsaugotų pakeitimų.'); });
    });
    const add = (path, value) => {
      if (!value) return;
      const parts = value.split(',').map((x) => x.trim()).filter(Boolean);
      const v = parts.length > 1 ? parts : parts[0];
      const arr = getPath(d, path);
      if (!arr.some((x) => ents(x).join(',') === ents(v).join(','))) arr.push(v);
      rerender();
    };
    root.querySelectorAll('[data-add]').forEach((b) => b.onclick = () => { const inp = root.querySelector(`[data-addinput="${b.dataset.add}"]`); add(b.dataset.add, inp.value.trim()); });
    root.querySelectorAll('[data-addinput]').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(inp.dataset.addinput, inp.value.trim()); }));
    root.querySelectorAll('[data-addinput]').forEach((inp) => inp.addEventListener('change', () => { const v = inp.value.trim(); if (!v.includes(',') && this._st(v)) add(inp.dataset.addinput, v); }));
    root.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { getPath(d, b.dataset.rm).splice(+b.dataset.i, 1); rerender(); });
    root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { d[b.dataset.del].splice(+b.dataset.i, 1); rerender(); });
    root.querySelectorAll('[data-new]').forEach((b) => b.onclick = () => {
      const k = b.dataset.new;
      d[k] ||= [];
      d[k].push(k === 'rooms' ? { name: 'Naujas kambarys', lights: [], power: [], temperature: '', humidity: '', motion: '', extras: [] } : k === 'pv' ? { label: 'Styga', entity: '' } : { label: '', entity: '', color: 'sage' });
      rerender();
    });
    root.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; [d.rooms[i - 1], d.rooms[i]] = [d.rooms[i], d.rooms[i - 1]]; rerender(); });
    root.querySelectorAll('[data-down]').forEach((b) => b.onclick = () => { const i = +b.dataset.down; [d.rooms[i + 1], d.rooms[i]] = [d.rooms[i], d.rooms[i + 1]]; rerender(); });
    root.getElementById('fromAreas').onclick = () => {
      const rooms = this._roomsFromAreas();
      if (!rooms.length) { msg('Nepavyko nuskaityti zonų (reikia naujesnės HA versijos).'); return; }
      d.rooms = rooms; rerender();
    };
    root.getElementById('cancelBtn').onclick = () => { this._draft = null; this._go('overview'); };
    root.getElementById('resetBtn').onclick = () => { this._draft = clone(DEFAULTS); rerender(); };
    root.getElementById('exportBtn').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
      a.download = 'observatorija.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    root.getElementById('importBtn').onchange = async (e) => {
      try { const j = JSON.parse(await e.target.files[0].text()); this._draft = mergeDefaults(j); rerender(); }
      catch (err) { msg('Netinkamas JSON: ' + err.message); }
    };
    root.getElementById('saveBtn').onclick = async () => {
      try {
        await this._hass.callWS({ type: `${WS}/config/save`, config: d });
        this.config = mergeDefaults(clone(d)); this._draft = null; this._histCache.clear();
        this._editing = false; this._go('overview');
      } catch (err) { msg('Nepavyko išsaugoti: ' + (err.message || err.code || err)); }
    };
    if (this._focusField) {
      const f = this._focusField; this._focusField = null;
      const el = root.querySelector(`[data-field="${f}"]`);
      if (el) { el.classList.add('hl'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.querySelector('input')?.focus({ preventScroll: true }); }
    }
  }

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
  }

  /* --------------------------------------------------- live value update */
  _refresh(initial = false) {
    const root = this.shadowRoot;
    if (!root || !this.config) return;
    const c = this._calc();
    const fpEl = root.querySelector('observatorija-floorplan');
    if (fpEl && !initial) fpEl.hass = this._hass;
    // entity-bound values
    root.querySelectorAll('[data-ent]').forEach((el) => {
      const id = el.dataset.ent;
      const v = this._num(id);
      if (Number.isFinite(v)) this._tween(el, v, this._unit(id), !!el.dataset.plain);
      else this._setText(el, id ? this._text(id) : '—', !!el.dataset.plain);
    });
    const calcs = { solar: [c.solar, 'W'], home: [c.home, 'W'], gridAbs: [Math.abs(c.grid), 'W'], lightW: [c.lightW, 'W'] };
    root.querySelectorAll('[data-calc]').forEach((el) => { const [v, u] = calcs[el.dataset.calc] || [NaN, '']; if (Number.isFinite(v)) this._tween(el, v, u, false); else this._setText(el, '—', false); });
    const set = (id, t) => { const el = root.getElementById(id); if (el) el.textContent = t; };
    const fv = (v, u) => { const f = fmtVal(v, u); return f.n + (f.u ? ' ' + f.u : ''); };

    if (this._view === 'overview') this._refreshOverview(c, set, fv);
    if (this._view === 'heating') this._refreshHeating(set);
    if (this._view === 'ventilation') this._refreshVent(set);
    // rooms + chips (any view that has them)
    root.querySelectorAll('[data-light]').forEach((el) => {
      const sts = el.dataset.light.split(',').map((e) => this._st(e)).filter(Boolean);
      const s = sts.find((x) => x.state === 'on') || sts[0];
      const on = s?.state === 'on';
      el.classList.toggle('on', on);
      el.classList.toggle('na', !s || sts.every((x) => x.state === 'unavailable'));
      const rgb = s?.attributes?.rgb_color;
      el.style.setProperty('--lc', rgb ? `rgb(${rgb.join(',')})` : '#e2b877');
      el.querySelector('i').style.opacity = on ? 0.45 + 0.55 * ((s.attributes.brightness ?? 255) / 255) : 1;
    });
    root.querySelectorAll('[data-xs]').forEach((el) => { el.textContent = this._text(el.dataset.xs); el.parentElement.classList.toggle('na', !this._st(el.dataset.xs) || this._st(el.dataset.xs).state === 'unavailable'); });
    root.querySelectorAll('[data-roomcount]').forEach((el) => { const r = this.config.rooms[+el.dataset.roomcount]; el.textContent = `${c.roomOn[+el.dataset.roomcount]}/${(r.lights || []).length}`; });
    root.querySelectorAll('[data-roompower]').forEach((el) => {
      const r = this.config.rooms[+el.dataset.roompower];
      const ws = (r.power || []).map((p) => this._watts(p)).filter(Number.isFinite);
      el.textContent = ws.length ? fv(ws.reduce((a, b) => a + b, 0), 'W') : '—';
    });
    root.querySelectorAll('[data-motion]').forEach((el) => { const on = this._on(el.dataset.motion); el.classList.toggle('motion', on); el.querySelector('b').textContent = on ? 'yra' : 'ne'; });
    const boost = root.getElementById('boostChip');
    if (boost) { const on = this._on(this._slot('hrv_boost')); boost.classList.toggle('on', on); boost.querySelector('span').textContent = on ? 'įjungtas' : 'išjungtas'; }
    set('footTime', 'Atnaujinta ' + new Date().toLocaleTimeString('lt-LT'));
  }

  _refreshOverview(c, set, fv) {
    const root = this.shadowRoot;
    const scene = root.getElementById('scene');
    if (!scene) return;
    const sun = this._st('sun.sun');
    const night = sun ? sun.state === 'below_horizon' : (new Date().getHours() < 7 || new Date().getHours() > 17);
    root.getElementById('skyNight').setAttribute('opacity', night ? 1 : 0);
    root.getElementById('stars').setAttribute('opacity', night ? 0.9 : 0);
    const orb = root.getElementById('orb');
    const iso = !!root.querySelector('svg.iso');
    if (iso) isoUpdate(root, this.config.floorplan, this._hass);
    orb.setAttribute('fill', night ? '#e1e1ef' : '#f5c56b');
    orb.setAttribute('r', (iso ? 2.2 : 1) * (night ? 26 : 44));
    orb.setAttribute('opacity', night ? 0.35 : 0.18);
    const solar = Number.isFinite(c.solar) ? c.solar : 0;
    const ratio = Math.max(0, Math.min(1, solar / 5000));
    root.getElementById('pvGlow').setAttribute('opacity', solar > 20 ? (0.18 + 0.6 * ratio).toFixed(2) : 0);
    root.getElementById('rays').setAttribute('opacity', solar > 20 && !night ? 0.6 : 0);
    const flow = (id, on, watts, rev = false) => {
      const el = root.getElementById(id);
      el.classList.toggle('off', !on);
      el.classList.toggle('rev', rev);
      const w = Math.abs(watts || 0);
      el.style.setProperty('--dur', (on ? Math.max(0.35, 2.6 - Math.log10(Math.max(w, 10)) * 0.6) : 2) + 's');
    };
    flow('fSolar', solar > 20, solar);
    flow('fGrid', Number.isFinite(c.grid) && Math.abs(c.grid) > 30, c.grid, c.grid < 0);
    const comp = this._on(this._slot('hp_compressor'));
    flow('fHp', comp, 1500);
    root.getElementById('hpFan').classList.toggle('on', comp);
    // windows: room index mod 4 → window
    const lit = [false, false, false, false];
    c.roomOn.forEach((n, i) => { if (n > 0) lit[i % 4] = true; });
    root.querySelectorAll('.win').forEach((w) => w.classList.toggle('on', lit[+w.dataset.w]));
    // labels
    set('tSolar', Number.isFinite(c.solar) ? fv(c.solar, 'W') : '—');
    set('tGrid', Number.isFinite(c.grid) ? (c.grid < 0 ? '↑ ' : '↓ ') + fv(Math.abs(c.grid), 'W') : 'nepasirinkta');
    set('tHome', Number.isFinite(c.home) ? fv(c.home, 'W') : '—');
    { const th2 = this._watts(this._slot('hp_thermal')); set('tHp', comp ? (Number.isFinite(th2) && th2 > 0 ? `${fv(th2, 'W')} šilumos` : 'veikia') : 'stovi'); }
    const ot = this._num(this._slot('outdoor_temp'));
    const wx = this._st(this._slot('weather'))?.state;
    set('tLine', [Number.isFinite(ot) ? 'LAUKE ' + nf(ot, 1) + ' °C' : null, wx ? (WEATHER_LT[wx] || wx).toUpperCase() : null, `${c.lightsOn} ŠVIES${c.lightsOn === 1 ? 'A' : 'OS'}`].filter(Boolean).join(' · '));
    // caption
    let small = 'Vienas naudingas klausimas.', big = 'Kas vyksta namuose?';
    if (Number.isFinite(c.home) && c.home > 0 && solar > 20) { const pct = Math.min(100, Math.round(solar / c.home * 100)); small = 'Saulė dabar'; big = pct >= 100 ? 'Namai veikia saulės energija.' : `Saulė padengia ${pct} % namų poreikio.`; }
    else if (solar > 20) { small = 'Saulė dabar'; big = `Elektrinė gamina ${fv(solar, 'W')}.`; }
    else if (night) { small = 'Naktis'; big = c.lightsOn ? `Dega ${c.lightsOn} ${c.lightsOn === 1 ? 'šviesa' : 'šviesos'}, ${fv(c.lightW, 'W')}.` : 'Namuose ramu. Visos šviesos išjungtos.'; }
    set('capBig', big);
    // notes
    const th = this._watts(this._slot('hp_thermal')), copm = Number.isFinite(this._cop('hp_cop_system_today')) ? this._cop('hp_cop_system_today') : this._cop('hp_cop_system_month');
    set('hpNote', [comp ? 'Veikia ●' : 'Stovi ○', Number.isFinite(th) && th > 0 ? `${fv(th, 'W')} šilumos` : null, Number.isFinite(copm) ? `COP ${nf(copm, 1)}` : null].filter(Boolean).join(' · '));
    const gl = root.getElementById('gridLabel');
    if (gl) gl.textContent = Number.isFinite(c.grid) && c.grid < 0 ? 'Tinklas / eksportas' : 'Tinklas / importas';
    set('lightsOn', `${c.lightsOn} iš ${c.lightsTotal}`);
    const today = this._num(this._slot('solar_today')), fc = this._num(this._slot('solar_forecast'));
    set('todayVsFc', `${Number.isFinite(today) ? nf(today, 1) : '—'} / ${Number.isFinite(fc) ? nf(fc, 1) : '—'} kWh`);
    const bar = root.getElementById('fcBar');
    if (bar) bar.style.width = (Number.isFinite(today) && fc > 0 ? Math.min(100, today / fc * 100) : 0) + '%';
    const pvs = (this.config.pv || []).map((p) => this._watts(p.entity));
    const pvMax = Math.max(1, ...pvs.filter(Number.isFinite));
    root.querySelectorAll('[data-pv]').forEach((el) => { const w = pvs[+el.dataset.pv]; el.style.width = (Number.isFinite(w) ? Math.max(0, w) / Math.max(pvMax, 2500) * 100 : 0) + '%'; });
  }

  _refreshHeating(set) {
    const root = this.shadowRoot;
    const comp = this._on(this._slot('hp_compressor'));
    const circ = this._slot('hp_circulation') ? this._on(this._slot('hp_circulation')) : comp;
    root.getElementById('hFan')?.classList.toggle('on', comp);
    root.getElementById('hSup')?.classList.toggle('off', !circ);
    root.getElementById('hRet')?.classList.toggle('off', !circ);
    set('hCompTxt', 'KOMPRESORIUS ' + (comp ? 'VEIKIA' : 'STOVI'));
    const t = this._num(this._slot('hp_hot_water')), mx = this._num(this._slot('hp_hot_water_max')) || 60;
    const fill = root.getElementById('tankFill');
    if (fill && Number.isFinite(t)) { const h = Math.max(2, Math.min(60, ((t - 10) / (mx - 10)) * 60)); fill.setAttribute('height', h); fill.setAttribute('y', 190 - h); }
    set('tankMax', Number.isFinite(mx) ? `MAKS. ${nf(mx, 0)} °C` : '');
    // COP gauge (0…6), falls back to Viessmann SCOP while the monthly COP is still accumulating
    const cop = this._cop('hp_cop_system_month');
    const fb = this._num(this._slot('hp_scop'));
    const v = Number.isFinite(cop) ? cop : fb;
    const arc = root.getElementById('copArc');
    if (arc) {
      const f = Number.isFinite(v) ? Math.max(0, Math.min(1, v / 6)) : 0;
      arc.style.strokeDashoffset = String(100 - f * 100);
      arc.style.stroke = !Number.isFinite(v) ? 'var(--line)' : v < 2.5 ? 'var(--orange)' : v < 3.5 ? 'var(--gold)' : 'var(--primary)';
      const el = root.getElementById('copVal');
      if (el) { if (Number.isFinite(v)) this._tween(el, v, '', true); else el.textContent = '—'; }
      const td = this._cop('hp_cop_system_today'), yd = this._cop('hp_cop_system_yesterday'), last = this._cop('hp_cop_system_last'), yr = this._cop('hp_scop_year');
      const parts = [Number.isFinite(td) ? `šiandien ${nf(td, 1)}` : null, Number.isFinite(yd) ? `vakar ${nf(yd, 1)}` : null, Number.isFinite(last) ? `praėjęs mėn. ${nf(last, 1)}` : null, Number.isFinite(yr) ? `SCOP metų ${nf(yr, 1)}` : null].filter(Boolean);
      set('copSub', !Number.isFinite(cop)
        ? (Number.isFinite(fb) ? `kaupiami duomenys · Viessmann SCOP ${nf(fb, 1)}` : 'kaupiami duomenys…')
        : parts.join(' · ') || 'šio mėnesio vidurkis');
    }
    root.querySelectorAll('[data-cmp]').forEach((row) => {
      const [a, b] = row.dataset.cmp.split('|').map((k) => this._cop(k));
      const now = row.querySelector('.now'), prev = row.querySelector('.prev');
      if (row.dataset.day) {
        const [t, y] = row.dataset.day.split('|').map((k) => this._cop(k));
        row.querySelector('.t').textContent = Number.isFinite(t) ? nf(t, 1) : '—';
        row.querySelector('.y').textContent = Number.isFinite(y) ? nf(y, 1) : '—';
      }
      now.textContent = Number.isFinite(a) ? nf(a, 1) : '—';
      prev.textContent = Number.isFinite(b) ? nf(b, 1) : '—';
      row.classList.toggle('up', Number.isFinite(a) && Number.isFinite(b) && a > b + 0.05);
      row.classList.toggle('down', Number.isFinite(a) && Number.isFinite(b) && a < b - 0.05);
    });
  }

  _refreshVent(set) {
    const root = this.shadowRoot;
    const sf = this._num(this._slot('hrv_supply_flow')), ef = this._num(this._slot('hrv_exhaust_flow'));
    const dur = (f) => (Number.isFinite(f) && f > 0 ? Math.max(0.4, 120 / f) : 0) + 's';
    for (const [id, f] of [['vIn', sf], ['vSup', sf], ['vExt', ef], ['vExh', ef]]) {
      const el = root.getElementById(id);
      if (!el) continue;
      el.classList.toggle('off', !(f > 0));
      el.style.setProperty('--dur', dur(f));
    }
    const rpm = (k) => this._num(this._slot(k));
    const fs = root.getElementById('fanS'), fe = root.getElementById('fanE');
    if (fs) { const r = rpm('hrv_supply_rpm'); fs.classList.toggle('on', r > 0); fs.style.setProperty('--dur', (r > 0 ? 600 / r : 1) + 's'); }
    if (fe) { const r = rpm('hrv_exhaust_rpm'); fe.classList.toggle('on', r > 0); fe.style.setProperty('--dur', (r > 0 ? 600 / r : 1) + 's'); }
    const tf = (k) => { const v = this._num(this._slot(k)); return Number.isFinite(v) ? nf(v, 1) + ' °C' : '—'; };
    const hf = (k) => { const v = this._num(this._slot(k)); return Number.isFinite(v) ? ' · ' + nf(v, 0) + ' %' : ''; };
    set('vSupTxt', tf('hrv_supply_temp') + hf('hrv_supply_hum'));
    set('vExhTxt', tf('hrv_exhaust_temp') + hf('hrv_exhaust_hum'));
    set('vBypass', 'BYPASS ' + this._text(this._slot('hrv_bypass')).toUpperCase());
    set('filterTxt', this._text(this._slot('hrv_filter')));
  }

  _setText(el, t, plain) {
    el._v = undefined;
    if (plain) { el.textContent = t; return; }
    let b = el.querySelector(':scope > b'), s = el.querySelector(':scope > small');
    if (!b) { el.innerHTML = '<b></b><small></small>'; b = el.firstChild; s = el.lastChild; }
    b.textContent = t; s.textContent = '';
  }

  /** Animate a number from its previous value to the new one. */
  _tween(el, to, unit, plain) {
    const paint = (v) => {
      const f = fmtVal(v, unit);
      if (plain) { el.textContent = f.n + (f.u ? ' ' + f.u : ''); return; }
      let b = el.querySelector(':scope > b'), s = el.querySelector(':scope > small');
      if (!b) { el.innerHTML = '<b></b><small></small>'; b = el.firstChild; s = el.lastChild; }
      b.textContent = f.n; s.textContent = f.u;
    };
    const from = el._v;
    el._v = to;
    if (from === undefined || this._reduced || from === to) { paint(to); return; }
    cancelAnimationFrame(el._raf);
    const t0 = performance.now(), dur = 800;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); paint(from + (to - from) * e); if (k < 1) el._raf = requestAnimationFrame(step); };
    el._raf = requestAnimationFrame(step);
  }

  /* -------------------------------------------------------------- charts */
  async _history(ids, hours) {
    const key = ids.join(',') + '|' + hours;
    const hit = this._histCache.get(key);
    if (hit && Date.now() - hit.t < 280000) return hit.data;
    const res = await this._hass.callWS({
      type: 'history/history_during_period',
      start_time: new Date(Date.now() - hours * 3600e3).toISOString(),
      entity_ids: ids, minimal_response: true, no_attributes: true, significant_changes_only: false,
    });
    const data = {};
    for (const id of ids) {
      data[id] = (res[id] || []).map((p) => [((p.lu ?? p.lc) || 0) * 1000, p.s]);
      const cur = this._st(id);
      if (cur) data[id].push([Date.now(), cur.state]);
    }
    this._histCache.set(key, { t: Date.now(), data });
    return data;
  }

  _rangeOf(name, def) { const s = this.shadowRoot.querySelector(`select[data-range="${name}"]`); return s ? +s.value : def; }

  async _drawCharts(fromTimer) {
    const root = this.shadowRoot;
    if (fromTimer) this._histCache.clear();
    const s = (k) => this._slot(k);
    const jobs = [];
    for (const el of root.querySelectorAll('[data-chart]')) {
      const kind = el.dataset.chart;
      if (kind === 'energy') jobs.push(this._chart(el, [[s('solar_power'), '#f5c56b', 'Saulė'], [s('home_power'), '#ffb38a', 'Namai'], [s('grid_power'), '#5dd5fb', 'Tinklas']], this._rangeOf('energy', 24)));
      if (kind === 'thermal') jobs.push(this._chart(el, [[s('hp_thermal_heating') || s('hp_thermal'), '#ffb38a', 'Šildymas'], [s('hp_thermal_dhw'), '#b5c4ff', 'Karštas vanduo']], this._rangeOf('thermal', 24), s('hp_compressor')));
      if (kind === 'heat') jobs.push(this._chart(el, [[s('hp_hot_water'), '#ffb38a', 'Karštas vanduo'], [s('hp_supply'), '#f5c56b', 'Tiekiama'], [s('hp_outdoor'), '#b5c4ff', 'Lauke']], this._rangeOf('heat', 24), s('hp_compressor')));
      if (kind === 'vent') jobs.push(this._chart(el, [[s('hrv_supply_temp'), '#f5c56b', 'Tiekiamas'], [s('hrv_outdoor'), '#b5c4ff', 'Lauke'], [s('hrv_exhaust_temp'), '#88d1ec', 'Šalinamas']], this._rangeOf('vent', 24)));
      if (kind === 'hist') jobs.push(this._histView(el));
    }
    const sparks = [...root.querySelectorAll('[data-spark]')];
    if (sparks.length) jobs.push(this._sparks(sparks));
    await Promise.allSettled(jobs);
  }

  async _sparks(els) {
    const ids = els.map((e) => this._slot(e.dataset.spark)).filter((id) => id && this._st(id));
    if (!ids.length) return;
    let hist;
    try { hist = await this._history([...new Set(ids)], 6); } catch { return; }
    for (const el of els) {
      const id = this._slot(el.dataset.spark);
      const pts = (hist[id] || []).map(([t, v]) => [t, parseFloat(v)]).filter(([, v]) => Number.isFinite(v));
      if (pts.length < 2) { el.innerHTML = ''; continue; }
      const t0 = Date.now() - 6 * 3600e3, t1 = Date.now();
      let mn = Math.min(...pts.map((p) => p[1])), mx = Math.max(...pts.map((p) => p[1]));
      if (mn === mx) { mn -= 1; mx += 1; }
      const d = pts.map(([t, v], i) => `${i ? 'L' : 'M'}${(((Math.max(t, t0) - t0) / (t1 - t0)) * 200).toFixed(1)} ${(30 - ((v - mn) / (mx - mn)) * 28).toFixed(1)}`).join(' ');
      el.innerHTML = `<svg viewBox="0 0 200 32" preserveAspectRatio="none"><path d="${d} L200 32 L0 32Z" fill="${el.dataset.color}" opacity=".08"/><path class="draw" pathLength="1" d="${d}" fill="none" stroke="${el.dataset.color}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
    }
  }

  async _histView(el) {
    const id = this._histEntity || this._slot('solar_power');
    const root = this.shadowRoot;
    if (!id || !this._st(id)) { el.innerHTML = '<div class="empty">Pasirink sensorių.</div>'; return; }
    root.getElementById('histName').textContent = this._name(id) + (this._unit(id) ? ' · ' + this._unit(id) : '');
    const hours = this._rangeOf('hist', 24);
    const data = await this._chart(el, [[id, '#f5c56b', this._name(id)]], hours);
    const pts = (data?.[id] || []);
    const valid = pts.filter(([, v]) => Number.isFinite(parseFloat(v))).length;
    root.getElementById('coverage').textContent = `${valid} iš ${pts.length} įrašų turi skaitinę reikšmę. Laikas – tavo naršyklės laiko juostoje.`;
    root.getElementById('histTable').innerHTML = pts.slice(-13, -1).reverse().map(([t, v]) => {
      const n = parseFloat(v);
      const f = fmtVal(n, this._unit(id));
      return `<tr><td>${new Date(t).toLocaleString('lt-LT', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td><td>${Number.isFinite(n) ? esc(f.n + ' ' + f.u) : esc(v)}</td></tr>`;
    }).join('');
  }

  /** Line chart with optional binary band (e.g. compressor). */
  async _chart(el, series, hours, bandId) {
    series = series.filter(([id]) => id && this._st(id));
    const ids = series.map((s) => s[0]);
    if (bandId && this._st(bandId)) ids.push(bandId);
    if (!series.length) { el.innerHTML = '<div class="empty">Pasirink sensorius skiltyje „Pritaikyk“.</div>'; return null; }
    let hist;
    try { hist = await this._history(ids, hours); } catch (e) { el.innerHTML = `<div class="empty">Istorija nepasiekiama: ${esc(e.message || e.code || e)}</div>`; return null; }
    const W = 800, H = 230, X0 = 48, X1 = 780, Y0 = 20, Y1 = 194;
    const t1 = Date.now(), t0 = t1 - hours * 3600e3;
    const unit = this._unit(series[0][0]);
    const isW = unit === 'W' || unit === 'kW';
    const lines = series.map(([id, color, label]) => {
      const f = this._unit(id) === 'kW' ? 1000 : 1;
      let pts = (hist[id] || []).map(([t, v]) => [Math.max(t, t0), parseFloat(v) * f]);
      if (pts.length > 700) { const k = Math.ceil(pts.length / 700); pts = pts.filter((_, i) => i % k === 0 || i === pts.length - 1); }
      return { id, color, label, pts };
    });
    const vals = lines.flatMap((l) => l.pts.map((p) => p[1])).filter(Number.isFinite);
    if (!vals.length) { el.innerHTML = '<div class="empty">Šiame laikotarpyje rodmenų nėra.</div>'; return hist; }
    let mn = Math.min(...vals), mx = Math.max(...vals);
    if (isW) mn = Math.min(0, mn);
    if (mn === mx) { mn -= 1; mx += 1; }
    const pad = (mx - mn) * 0.1; mx += pad; if (!isW || mn < 0) mn -= pad;
    const div = isW && Math.max(Math.abs(mx), Math.abs(mn)) >= 1000 ? 1000 : 1;
    const axisU = isW ? (div === 1000 ? 'kW' : 'W') : unit;
    const x = (t) => X0 + ((t - t0) / (t1 - t0)) * (X1 - X0);
    const y = (v) => Y0 + ((mx - v) / (mx - mn)) * (Y1 - Y0);
    let svg = '';
    for (let i = 0; i <= 3; i++) {
      const yy = Y0 + i * (Y1 - Y0) / 3;
      const v = (mx - i * (mx - mn) / 3) / div;
      svg += `<line x1="${X0}" x2="${X1}" y1="${yy}" y2="${yy}" stroke="#414659"/><text x="1" y="${yy + 4}">${nf(v, Math.abs(mx - mn) / div < 10 ? 1 : 0)}</text>`;
    }
    svg += `<text x="1" y="12" opacity=".7">${esc(axisU)}</text>`;
    if (bandId && hist[bandId]) {
      const b = hist[bandId];
      for (let i = 0; i < b.length; i++) {
        if (b[i][1] !== 'on') continue;
        const a = Math.max(b[i][0], t0), e = i + 1 < b.length ? b[i + 1][0] : t1;
        svg += `<rect x="${x(a).toFixed(1)}" y="${Y1 + 4}" width="${Math.max(1, x(e) - x(a)).toFixed(1)}" height="8" fill="#5dd5fb" rx="1"/>`;
      }
    }
    for (const l of lines) {
      let seg = [], prev = null;
      const flush = () => {
        if (seg.length > 1) svg += `<polyline class="draw" pathLength="1" points="${seg.join(' ')}" fill="none" stroke="${l.color}" stroke-width="2" stroke-linejoin="round"/>`;
        else if (seg.length === 1) { const [cx, cy] = seg[0].split(','); svg += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${l.color}"/>`; }
        seg = [];
      };
      for (const [t, v] of l.pts) {
        if (!Number.isFinite(v)) { flush(); prev = null; continue; }
        // sensors report on change: hold the previous value until the next point (step line)
        if (prev) seg.push(`${x(t).toFixed(1)},${y(prev[1]).toFixed(1)}`);
        seg.push(`${x(t).toFixed(1)},${y(v).toFixed(1)}`);
        prev = [t, v];
      }
      flush();
    }
    const fmtT = (t) => new Date(t).toLocaleString('lt-LT', hours > 48 ? { month: 'short', day: 'numeric' } : { hour: '2-digit', minute: '2-digit' });
    svg += `<text x="${X0}" y="${H - 4}">${fmtT(t0)}</text><text x="${(X0 + X1) / 2}" y="${H - 4}" text-anchor="middle">${fmtT((t0 + t1) / 2)}</text><text x="${X1}" y="${H - 4}" text-anchor="end">${fmtT(t1)}</text>`;
    svg += `<line id="cross" x1="0" x2="0" y1="${Y0}" y2="${Y1}" stroke="#8b90a5" stroke-dasharray="3 3" opacity="0"/><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="transparent" class="hit"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${svg}</svg><div class="tip"></div>`;
    // hover readout
    const sv = el.querySelector('svg'), tip = el.querySelector('.tip'), cross = el.querySelector('#cross');
    const valueAt = (pts, t) => { let lo = 0, hi = pts.length - 1, ans = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (pts[m][0] <= t) { ans = pts[m]; lo = m + 1; } else hi = m - 1; } return ans ? ans[1] : NaN; };
    el.querySelector('.hit').addEventListener('pointermove', (e) => {
      const r = sv.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const t = t0 + ((px - X0) / (X1 - X0)) * (t1 - t0);
      cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('opacity', 1);
      tip.innerHTML = `<div style="color:var(--muted)">${new Date(t).toLocaleString('lt-LT', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</div>` + lines.map((l) => { const v = valueAt(l.pts, t); const f = fmtVal(v, isW ? 'W' : this._unit(l.id)); return `<div><span style="color:${l.color}">●</span> ${esc(l.label)}: ${f.n} ${f.u}</div>`; }).join('');
      tip.style.left = (e.clientX - el.getBoundingClientRect().left) + 'px';
      tip.style.top = (e.clientY - el.getBoundingClientRect().top - 8) + 'px';
      tip.style.opacity = 1;
    });
    el.querySelector('.hit').addEventListener('pointerleave', () => { tip.style.opacity = 0; cross.setAttribute('opacity', 0); });
    return hist;
  }
}

if (!customElements.get('namu-observatorija-panel')) customElements.define('namu-observatorija-panel', NamuObservatorijaPanel);

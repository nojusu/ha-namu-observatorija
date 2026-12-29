/* Namų observatorija – Settings schema (slots), empty defaults, navigation and fixed lookup tables. */

export const WS = 'namu_observatorija';

/* ------------------------------------------------------------------ schema */
// Every slot the dashboard knows. `d` = allowed entity domains for the picker.
export const SLOTS = {
  energy: {
    title: 'Energija',
    fields: [
      ['solar_power', 'Saulės galia dabar', ['sensor'], 'W'],
      ['solar_today', 'Pagaminta šiandien', ['sensor'], 'kWh'],
      ['solar_energy', 'Saulės gamybos skaitiklis', ['sensor'], 'kWh, kaupiamas (laikotarpiams)'],
      ['solar_forecast', 'Gamybos prognozė šiandien', ['sensor'], 'kWh'],
      ['grid_power', 'Tinklas (+ perkama / − atiduodama)', ['sensor'], 'W, pvz. P1 skaitiklis'],
      ['home_power', 'Namų suvartojimas', ['sensor'], 'tuščia = saulė + tinklas'],
      ['battery', 'Baterija / ESO pasaugojimas', ['sensor'], '% arba kWh'],
      ['outdoor_temp', 'Lauko temperatūra', ['sensor'], '°C'],
      ['weather', 'Orų būklė', ['sensor', 'weather'], ''],
    ],
  },
  heating: {
    title: 'Šildymas',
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
      ['hp_today', 'Elektra šiandien (iš viso)', ['sensor'], 'kWh'],
      ['hp_heating_today', 'Elektra šildymui šiandien', ['sensor'], 'kWh'],
      ['hp_dhw_today', 'Elektra karštam vandeniui šiandien', ['sensor'], 'kWh'],
      ['hp_scop', 'SCOP (visa sistema)', ['sensor'], ''],
      ['hp_scop_heating', 'SCOP šildymui', ['sensor'], ''],
      ['hp_scop_dhw', 'SCOP karštam vandeniui', ['sensor'], ''],
      ['hp_compressor_hours', 'Kompresoriaus valandos', ['sensor'], 'h'],
      ['hp_compressor_starts', 'Kompresoriaus paleidimai', ['sensor'], ''],
      ['hp_rod_hours', 'Teno darbo valandos', ['sensor'], 'h'],
      ['hp_heat_heating', 'Pagaminta šiluma šildymui', ['sensor'], 'kWh, kaupiamas'],
      ['hp_heat_dhw', 'Pagaminta šiluma karštam vandeniui', ['sensor'], 'kWh, kaupiamas'],
      ['hp_el_heating_total', 'Elektra šildymui (kaupiamas, COP skaičiavimui)', ['sensor'], 'kWh'],
      ['hp_el_dhw_total', 'Elektra karštam vandeniui (kaupiamas, COP skaičiavimui)', ['sensor'], 'kWh'],
      ['hp_thermal', 'Šiluminė galia (iš viso)', ['sensor'], 'W'],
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
  controls: {
    title: 'Valdymas',
    fields: [
      ['hp_dhw_heater', 'Boileris (karštas vanduo)', ['water_heater'], 'norima temperatūra'],
      ['hp_dhw_mode', 'Karšto vandens režimas', ['select'], ''],
      ['hp_dhw_once', 'Vienkartinis vandens pašildymas', ['button', 'script'], ''],
      ['hrv_mode', 'Rekuperatoriaus valdymo režimas', ['select'], 'Pultelis / Modbus…'],
      ['hrv_script_panel', 'Scenarijus: valdyti pulteliu', ['script'], ''],
      ['hrv_script_step', 'Scenarijus: Modbus žingsnis', ['script'], ''],
      ['hrv_script_flow', 'Scenarijus: Modbus srautas', ['script'], ''],
      ['hrv_level', 'Modbus lygis', ['number', 'input_number'], '0–3'],
      ['hrv_flow_set', 'Modbus srautas', ['number', 'input_number'], 'm³/h'],
      ['hrv_bypass_mode', 'Apėjimo valdymas', ['select'], ''],
      ['hrv_boost30', 'Vėdinimas MAX 30 min', ['input_button', 'button', 'script'], ''],
      ['hrv_timer', 'Boost laikmatis', ['timer'], ''],
      ['hrv_filter_reset', 'Filtro priminimo nulinimas', ['switch', 'button'], ''],
    ],
  },
  security: {
    title: 'Apsauga',
    fields: [
      ['sec_alarm', 'Signalizacija', ['alarm_control_panel'], ''],
      ['sec_garage', 'Garažo vartai', ['switch', 'cover', 'button'], ''],
    ],
  },
  ventilation: {
    title: 'Vėdinimas',
    fields: [
      ['hrv_outdoor', 'Įeinantis lauko oras', ['sensor'], '°C'],
      ['hrv_supply_temp', 'Tiekiamo oro temperatūra', ['sensor'], '°C'],
      ['hrv_supply_hum', 'Tiekiamo oro drėgmė', ['sensor'], '%'],
      ['hrv_exhaust_temp', 'Išmetamo oro temperatūra', ['sensor'], '°C (laukan)'],
      ['hrv_exhaust_hum', 'Išmetamo oro drėgmė', ['sensor'], '%'],
      ['hrv_supply_flow', 'Tiekiamas srautas', ['sensor'], 'm³/h'],
      ['hrv_exhaust_flow', 'Šalinamas srautas', ['sensor'], 'm³/h'],
      ['hrv_supply_rpm', 'Tiekimo ventiliatorius', ['sensor'], 'RPM'],
      ['hrv_exhaust_rpm', 'Šalinimo ventiliatorius', ['sensor'], 'RPM'],
      ['hrv_bypass', 'Apėjimo (bypass) būsena', ['sensor', 'binary_sensor'], ''],
      ['hrv_filter', 'Filtro statusas', ['sensor', 'binary_sensor'], ''],
      ['hrv_filter_days', 'Filtro naudojimo dienos', ['sensor'], 'd'],
      ['hrv_boost', 'Intensyvus vėdinimas (boost)', ['switch', 'input_boolean'], ''],
    ],
  },
};

/* -------------------------------------------------------------- defaults */
// A fresh install starts empty: every slot unset, no rooms/actions/alerts/tiles.
// Rooms are suggested from HA areas on first run (see _boot), everything else is
// picked in Settings.
export const DEFAULTS = {
  title: 'Namai',
  subtitle: 'Viena vieta suprasti savo namus.',
  slots: Object.fromEntries(Object.values(SLOTS).flatMap((g) => g.fields.map(([k]) => [k, '']))),
  pv: [],
  rooms: [],
  actions: [],
  alerts_builtin: true,
  alerts: [],
  // system health alerts (panel/health.js): thresholds and entities that must keep reporting
  health: { disk: true, disk_warn: 85, disk_bad: 95, cameras: true, camera_minutes: 5, stale: [] },
  security: { cameras: [], power: [] },
  tiles: [],
  // Any layout saved by v0.10.0+ is past the one-time migration in legacy-defaults.js.
  layout_migrated: true,
};

export const VIEWS = [
  ['overview', '⌂', 'Apžvalga'],
  ['energy', 'ϟ', 'Energija'],
  ['rooms', '▦', 'Kambariai'],
  ['security', '⛨', 'Apsauga'],
  ['plan', '◫', 'Planas'],
  ['heating', '◷', 'Šildymas'],
  ['ventilation', '≋', 'Vėdinimas'],
  // pinned to the bottom of the sidebar
  ['labs', '⚗', 'Labs'],
  ['history', '↗', 'Istorija'],
  ['settings', '＋', 'Nustatymai'],
];
export const MDI = { energy: 'mdi:lightning-bolt-outline', overview: 'mdi:home-outline', plan: 'mdi:floor-plan', heating: 'mdi:heat-pump-outline', ventilation: 'mdi:fan', rooms: 'mdi:sofa-outline', history: 'mdi:chart-timeline-variant', labs: 'mdi:flask-outline', security: 'mdi:shield-home-outline', settings: 'mdi:tune-variant' };
export const TITLES = {
  plan: 'Planas',
  heating: 'Šildymas', ventilation: 'Vėdinimas', rooms: 'Kambariai',
  history: 'Istorija', settings: 'Nustatymai', labs: 'Labs', security: 'Apsauga', energy: 'Energija',
};
export const COLORS = { gold: '#f5c56b', orange: '#ffb38a', sage: '#5dd5fb', blue: '#b5c4ff', rose: '#ffb1c8' };
export const WEATHER_LT = {
  'clear-night': 'giedra', cloudy: 'debesuota', exceptional: 'išskirtiniai orai', fog: 'rūkas', hail: 'kruša',
  lightning: 'perkūnija', 'lightning-rainy': 'perkūnija su lietumi', partlycloudy: 'mažai debesuota', pouring: 'liūtis',
  rainy: 'lietus', snowy: 'sniegas', 'snowy-rainy': 'šlapdriba', sunny: 'saulėta', windy: 'vėjuota', 'windy-variant': 'vėjuota',
};
export const PERIODS = [['today', 'Šiandien'], ['yesterday', 'Vakar'], ['week', '7 dienos'], ['month', 'Šis mėnuo'], ['last_month', 'Praėjęs mėnuo'], ['year', 'Šie metai']];
export const PREV = { today: 'vakar tuo pačiu metu', yesterday: 'užvakar', week: 'ankstesnės 7 dienos', month: 'praėjęs mėnuo tuo pačiu metu', last_month: 'užpraėjęs mėnuo', year: 'pernai tuo pačiu metu' };
export const LT_MON = ['saus.', 'vas.', 'kov.', 'bal.', 'geg.', 'birž.', 'liep.', 'rugp.', 'rugs.', 'spal.', 'lapkr.', 'gruod.'];
export const LT_MONTH = ['sausis', 'vasaris', 'kovas', 'balandis', 'gegužė', 'birželis', 'liepa', 'rugpjūtis', 'rugsėjis', 'spalis', 'lapkritis', 'gruodis'];
export const LT_WD = ['sk', 'pr', 'an', 'tr', 'kt', 'pn', 'št'];

// Logo mark: an observatory dome on a small house. The star doubles as the connection light:
// #conn gets .bad while HA is disconnected (see .logo in styles.js).
export const LOGO = `<svg class="logo" id="conn" viewBox="0 0 64 64" aria-hidden="true"><path class="dome" d="M4.5 40A22 22 0 0 1 36.789 20.554L26.672 30.672A4 4 0 0 0 32.328 36.328L43.097 25.56A22 22 0 0 1 48.5 40a1.5 1.5 0 0 1-1.5 1.5h-41a1.5 1.5 0 0 1-1.5-1.5ZM7.5 46.5h38v11a3 3 0 0 1-3 3h-10.5v-4a5.5 5.5 0 0 0-11 0v4h-10.5a3 3 0 0 1-3-3Z"/><path class="star" d="M49.5 3.5Q50.7 12.3 59.5 13.5Q50.7 14.7 49.5 23.5Q48.3 14.7 39.5 13.5Q48.3 12.3 49.5 3.5Z"/></svg>`;

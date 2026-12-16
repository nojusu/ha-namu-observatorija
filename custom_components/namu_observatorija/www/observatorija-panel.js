/*
 * Namų observatorija – Home Assistant panel
 * Visual language inspired by PRMGR Observatory Starter (MIT, © PRMGR project).
 * Not affiliated with or endorsed by PRMGR.
 */
// Version comes from manifest.json: Python loads this file as observatorija-panel.js?v=<version>.
// floorplan.js is imported with the same ?v= so it is the same module HA already loaded as an extra JS URL.
const VERSION = new URL(import.meta.url).searchParams.get('v') || 'dev';
const { autoLink, isoScene, isoUpdate, ISO_CSS } = await import(`./floorplan.js?v=${VERSION}`);
const WS = 'namu_observatorija';

/* ------------------------------------------------------------------ schema */
// Every slot the dashboard knows. `d` = allowed entity domains for the picker.
const SLOTS = {
  energy: {
    title: 'Energija', eyebrow: 'APŽVALGA / ENERGIJA',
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
    title: 'Valdymas', eyebrow: 'ŠILDYMAS IR VĖDINIMAS',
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
    title: 'Apsauga', eyebrow: 'SIGNALIZACIJA',
    fields: [
      ['sec_alarm', 'Signalizacija', ['alarm_control_panel'], ''],
      ['sec_garage', 'Garažo vartai', ['switch', 'cover', 'button'], ''],
    ],
  },
  ventilation: {
    title: 'Vėdinimas', eyebrow: 'REKUPERATORIUS',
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

/* --------------------------------------------- defaults for Nojus' house */
const DEFAULTS = {
  title: 'Namai',
  subtitle: 'Viena vieta suprasti savo namus.',
  slots: {
    solar_power: 'sensor.inverteris_ac_output_total_power',
    solar_today: 'sensor.inverteris_energy_today',
    solar_energy: 'sensor.inverteris_energy_total',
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
    hp_heat_heating: 'sensor.vitocal_heat_heating',
    hp_heat_dhw: 'sensor.vitocal_heat_dhw',
    hp_el_heating_total: 'sensor.e3_vitocal_heating_electricity_consumption_this_year',
    hp_el_dhw_total: 'sensor.e3_vitocal_dhw_electricity_consumption_this_year',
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
    hp_dhw_heater: 'water_heater.e3_vitocal_domestic_hot_water',
    hp_dhw_mode: 'select.e3_vitocal_dhw_operating_mode',
    hp_dhw_once: 'button.e3_vitocal_activate_one_time_charge',
    hrv_mode: 'select.tamburas_katiline_rekupas_modbus_valdymo_rezimas',
    hrv_script_panel: 'script.rekupas_modbus_srautas_duplicate',
    hrv_script_step: 'script.modbus_srautas_duplicate',
    hrv_script_flow: 'script.modbus_srautas',
    hrv_level: 'number.tamburas_katiline_rekupas_modbus_lygis',
    hrv_flow_set: 'number.tamburas_katiline_rekupas_modbus_srautas',
    hrv_bypass_mode: 'select.tamburas_katiline_rekupas_bypass_rezimas',
    hrv_boost30: 'input_button.rekuperatorius_30min',
    hrv_timer: 'timer.rekuperatoriaus_timeout',
    hrv_filter_reset: 'switch.tamburas_katiline_rekupas_filtro_perspejimo_reset',
    sec_alarm: 'alarm_control_panel.namas_mu_namas',
    sec_garage: 'switch.shellyplus1_e465b842d590',
  },
  pv: [
    { label: 'Vakarai', entity: 'sensor.inverteris_dc_power_pv1' },
    { label: 'Pietūs', entity: 'sensor.inverteris_dc_power_pv2' },
  ],
  rooms: [
    // A light may be one entity or a group ['a', 'b'] = several outputs of one fixture, switched together.
    { name: 'Svetainė', group: 'light.svetaines_sviesos', lights: [['light.didelis_kvadratas_1', 'light.didelis_kvadratas_2'], ['light.mazas_kvadratas_1', 'light.mazas_kvadratas_2'], 'light.iejimo_apsvietimas', ['light.svetaines_nisa_1_rgbw_light_0', 'light.svetaines_didzioji_nisa_rgbw_light_0'], 'light.indauja'],
      power: ['sensor.mazas_kvadratas_1_power', 'sensor.mazas_kvadratas_2_power', 'sensor.didelis_kvadratas_1_power', 'sensor.didelis_kvadratas_2_power', 'sensor.virtuves_sviesos_light_2_power', 'sensor.svetaines_nisa_1_rgbw_light_0_power', 'sensor.svetaines_didzioji_nisa_rgbw_light_0_power'],
      temperature: '', humidity: '', motion: '', extras: ['media_player.xiaomi_tv_box_adb', 'vacuum.robotukas'] },
    { name: 'Virtuvė', group: 'light.virtuves_sviesos', lights: ['light.rgbw_miegamasis_light_0', 'light.rgbw_miegamasis_light_1', 'light.virtuves_nisa', ['light.virtuves_stalvirsis_light_0', 'light.virtuves_stalvirsis_light_1']],
      power: ['sensor.virtuves_sviesos_light_0_power', 'sensor.virtuves_sviesos_light_1_power', 'sensor.virtuves_nisa_power'],
      temperature: '', humidity: '', motion: '', extras: ['sensor.dukofki_operation_state', 'sensor.indaplove_operation_state'] },
    { name: 'Vaiko kambarys', group: 'light.1miegamojo_sviesos', lights: ['light.1_miegamojo_nisa', ['light.1_miegamojo_sviesos_light_0', 'light.1_miegamojo_sviesos_light_1']],
      power: ['sensor.1_miegamojo_nisa_power', 'sensor.1_miegamojo_sviesos_light_0_power', 'sensor.1_miegamojo_sviesos_light_1_power'],
      temperature: '', humidity: '', motion: '', extras: [] },
    { name: 'Tėvų miegamasis', group: 'light.2miegamojo_sviesos', lights: ['light.2_miegamojo_nisa', 'light.2_miegamojo_sviesos_light_0', 'light.2_miegamojo_sviesos_light_1', 'light.2_miegamojo_bra_kaire', 'light.2_miegamojo_bra_desine'],
      power: ['sensor.2_miegamojo_nisa_power', 'sensor.2_miegamojo_sviesos_light_0_power', 'sensor.2_miegamojo_sviesos_light_1_power'],
      temperature: '', humidity: '', motion: '', extras: ['media_player.miegamojo_tv'] },
    { name: 'Darbo kambarys', group: 'light.darbo_kambario_sviesos', lights: ['light.darbo_kambario_nisa', ['light.darbo_kambario_sviesos_light_0', 'light.darbo_kambario_sviesos_light_1']],
      power: ['sensor.darbo_kambario_nisa_power', 'sensor.darbo_kambario_sviesos_light_0_power', 'sensor.darbo_kambario_sviesos_light_1_power'],
      temperature: '', humidity: '', motion: '', extras: [] },
    { name: 'Vonia', group: 'light.vonios_sviesos', switches: ['switch.vonios_grindinis_sildymas'], lights: [['light.vonios_sviesos_light_0', 'light.vonios_sviesos_light_1'], 'light.vonios_nisa', 'light.vonios_veidrodis'],
      power: ['sensor.vonios_sviesos_light_0_power', 'sensor.vonios_sviesos_light_1_power', 'sensor.vonios_nisa_power', 'sensor.vonios_grindinis_sildymas_power'],
      temperature: 'sensor.vonios_temperatura_ir_dregme_temperature', humidity: 'sensor.vonios_temperatura_ir_dregme_humidity', motion: '', extras: [] },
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
  actions: [
    { label: 'Žiūrim filmą', entity: 'input_button.ziurim_filma', icon: 'mdi:movie-open-outline' },
    { label: 'Vėdinimas MAX 30 min', entity: 'input_button.rekuperatorius_30min', icon: 'mdi:fan-plus' },
    { label: 'Robotukas', entity: 'vacuum.robotukas', icon: 'mdi:robot-vacuum', more: true },
    { label: 'Garažo vartai', entity: 'switch.shellyplus1_e465b842d590', icon: 'mdi:garage-variant', more: true },
  ],
  alerts_builtin: true,
  alerts: [
    { entity: 'sensor.tamburas_katiline_rekupas_filtro_statusas', op: '=', value: 'Filtras nešvarus', title: 'Rekuperatoriaus filtras nešvarus', sub: 'naudojamas {sensor.tamburas_katiline_rekupas_filtro_naudojimo_dienos}', icon: 'mdi:air-filter', level: 'warn', anim: 'pulse' },
    { entity: 'input_boolean.ar_veikia_rekupo_boost_vonios', op: '=', value: 'on', title: 'Rekuperatorius pagreitintas', sub: 'dėl didelės drėgmės vonioje', icon: 'mdi:fan', anim: 'spin' },
    { entity: 'select.tamburas_katiline_rekupas_modbus_valdymo_rezimas', op: '!=', value: 'Pultelis', title: 'Rekuperatorius valdomas ne pulteliu', sub: 'režimas: {state}', icon: 'mdi:fan', anim: 'spin' },
    { entity: 'timer.rekuperatoriaus_timeout', op: '!=', value: 'idle', title: 'Rekuperatoriaus BOOST', sub: 'liko {timer}', icon: 'mdi:timer-sand', anim: 'flip', action: { service: 'timer.finish', label: 'Baigti' } },
    { entity: 'select.skalbimo_masina', op: '=', value: 'run', title: 'Vyksta skalbimas', sub: '{sensor.skalbimo_masina_pazanga} · baigs {time:sensor.skalbimo_masina_completion_time}', icon: 'mdi:washing-machine', anim: 'shake', progress: 'sensor.skalbimo_masina_pazanga' },
  ],
  security: {
    cameras: [],
    power: ['light.terasos_pakalimas', 'light.namo_priekio_pakalimas'],
  },
  tiles: [
    { label: 'Proxmox CPU', entity: 'sensor.pve_cpu_usage', color: 'sage' },
    { label: 'Proxmox RAM', entity: 'sensor.pve_memory_usage_percentage', color: 'blue' },
    { label: 'Filmų saugykla', entity: 'sensor.storage_smb_movies_storage_usage_percentage', color: 'gold' },
    { label: 'Robotukas', entity: 'sensor.xiaomi_d109gl_603d_battery_level', color: 'orange' },
  ],
};

const VIEWS = [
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
const MDI = { energy: 'mdi:lightning-bolt-outline', overview: 'mdi:home-outline', plan: 'mdi:floor-plan', heating: 'mdi:heat-pump-outline', ventilation: 'mdi:fan', rooms: 'mdi:sofa-outline', history: 'mdi:chart-timeline-variant', labs: 'mdi:flask-outline', security: 'mdi:shield-home-outline', settings: 'mdi:tune-variant' };
const TITLES = {
  plan: 'Planas',
  heating: 'Šildymas', ventilation: 'Vėdinimas', rooms: 'Kambariai',
  history: 'Istorija', settings: 'Nustatymai', labs: 'Labs', security: 'Apsauga', energy: 'Energija',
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
const PERIODS = [['today', 'Šiandien'], ['yesterday', 'Vakar'], ['week', '7 dienos'], ['month', 'Šis mėnuo'], ['last_month', 'Praėjęs mėnuo'], ['year', 'Šie metai']];
const PREV = { today: 'vakar tuo pačiu metu', yesterday: 'užvakar', week: 'ankstesnės 7 dienos', month: 'praėjęs mėnuo tuo pačiu metu', last_month: 'užpraėjęs mėnuo', year: 'pernai tuo pačiu metu' };
/** Lithuanian plural: pl(5, 'šviesa', 'šviesos', 'šviesų') → 'šviesos'. */
const pl = (n, one, few, many) => { const a = Math.abs(Math.round(n)) % 100, b = a % 10; return b === 1 && a !== 11 ? one : b >= 2 && (a < 10 || a > 20) ? few : many; };
function periodRange(k, now = new Date()) {
  const Y = now.getFullYear(), M = now.getMonth(), D = now.getDate(), h = now.getHours(), mi = now.getMinutes(), se = now.getSeconds();
  const at = (y, m, d, hh = 0, mm = 0, ss = 0) => new Date(y, m, d, hh, mm, ss);
  let s, e, ps, pe, bucket;
  if (k === 'yesterday') { s = at(Y, M, D - 1); e = at(Y, M, D); ps = at(Y, M, D - 2); pe = s; bucket = 'hour'; }
  else if (k === 'week') { s = at(Y, M, D - 6); e = now; ps = at(Y, M, D - 13); pe = at(Y, M, D - 7, h, mi, se); bucket = 'day'; }
  else if (k === 'month') { s = at(Y, M, 1); e = now; ps = at(Y, M - 1, 1); pe = new Date(Math.min(+at(Y, M - 1, D, h, mi, se), +s)); bucket = 'day'; }
  else if (k === 'last_month') { s = at(Y, M - 1, 1); e = at(Y, M, 1); ps = at(Y, M - 2, 1); pe = s; bucket = 'day'; }
  else if (k === 'year') { s = at(Y, 0, 1); e = now; ps = at(Y - 1, 0, 1); pe = at(Y - 1, M, D, h, mi, se); bucket = 'month'; }
  else { k = 'today'; s = at(Y, M, D); e = now; ps = at(Y, M, D - 1); pe = at(Y, M, D - 1, h, mi, se); bucket = 'hour'; }
  return { k, s: +s, e: +e, ps: +ps, pe: +pe, bucket };
}
function bucketStart(t, b) {
  const d = new Date(t);
  if (b === 'hour') return +new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours());
  if (b === 'day') return +new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return +new Date(d.getFullYear(), d.getMonth(), 1);
}
function bucketNext(t, b) {
  const d = new Date(t);
  if (b === 'hour') return +new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1);
  if (b === 'day') return +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return +new Date(d.getFullYear(), d.getMonth() + 1, 1);
}
function bucketList(s, e, b) { const out = []; for (let t = bucketStart(s, b); t < e; t = bucketNext(t, b)) out.push(t); return out; }
/** Statistics granularity for a window: 5-minute rows are kept ~10 days, hourly forever. */
const granOf = (s, e) => (e - s <= 2.1 * 864e5 && s > Date.now() - 9.5 * 864e5 ? '5minute' : e - s <= 40 * 864e5 ? 'hour' : 'day');
function relT(t) {
  const d = (Date.now() - t) / 1000, a = Math.abs(d);
  if (a < 90) return 'ką tik';
  const f = a < 3600 ? `${Math.round(a / 60)} min.` : a < 172800 ? `${Math.round(a / 3600)} val.` : `${Math.round(a / 86400)} d.`;
  return (d >= 0 ? 'prieš ' : 'po ') + f;
}
function durT(ms) { const m = Math.max(0, Math.round(ms / 60000)); const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60; return d ? `${d} d. ${h} val.` : h ? `${h} val. ${mm} min.` : `${mm} min.`; }
const LT_MON = ['saus.', 'vas.', 'kov.', 'bal.', 'geg.', 'birž.', 'liep.', 'rugp.', 'rugs.', 'spal.', 'lapkr.', 'gruod.'];
const LT_MONTH = ['sausis', 'vasaris', 'kovas', 'balandis', 'gegužė', 'birželis', 'liepa', 'rugpjūtis', 'rugsėjis', 'spalis', 'lapkritis', 'gruodis'];
const LT_WD = ['sk', 'pr', 'an', 'tr', 'kt', 'pn', 'št'];
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
/** Compact Lithuanian dates: 'day' → "gruod. 2", 'wday' → "tr, gruod. 2", 'time' → "tr 14:05", 'dt' → "gruod. 2 14:05", 'month' → "gruodis 2026". */
function ltD(t, f = 'day') {
  const d = new Date(t);
  if (f === 'time') return `${LT_WD[d.getDay()]} ${hhmm(d)}`;
  if (f === 'wday') return `${LT_WD[d.getDay()]}, ${LT_MON[d.getMonth()]} ${d.getDate()}`;
  if (f === 'dt') return `${LT_MON[d.getMonth()]} ${d.getDate()} ${hhmm(d)}`;
  if (f === 'month') return `${LT_MONTH[d.getMonth()]} ${d.getFullYear()}`;
  return `${LT_MON[d.getMonth()]} ${d.getDate()}`;
}
const fmtS = (v, u) => { const f = fmtVal(v, u); return f.n + (f.u ? ' ' + f.u : ''); };

function getPath(o, p) { return p.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
function setPath(o, p, v) { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; }
function fmtVal(v, unit) {
  if (unit === 'm3/h') unit = 'm³/h';
  if (unit === 'm3') unit = 'm³';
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
  const m = { ...c, ...stored, slots: { ...c.slots, ...(stored.slots || {}) }, security: { ...c.security, ...(stored.security || {}) } };
  const away = (x) => JSON.stringify(x || '').includes('ar_yra_ijungtas_away');
  m.actions = (m.actions || []).filter((a) => !away(a)).map((a) => (/^(vacuum|switch\.shellyplus1)/.test(a.entity || '') && a.more === undefined ? { ...a, more: true, confirm: false } : a));
  m.alerts = (m.alerts || []).filter((a) => !away(a)).map((a) => (a.action?.label === 'Pulteliui' ? (({ action, ...r }) => r)(a) : a));
  if (m.slots.sec_away !== undefined) delete m.slots.sec_away;
  // rooms saved before v0.6 have no group/switches: take them from the defaults by name
  m.rooms = (m.rooms || []).map((r) => { const d = c.rooms.find((x) => x.name === r.name); return { group: d?.group || '', switches: d?.switches || [], ...r }; });
  return m;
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
main{flex:1;min-width:0;padding:36px 38px 22px;max-width:2200px;overflow-x:clip}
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
.spark svg.reveal{animation:reveal 1.4s cubic-bezier(.4,0,.2,1) both}
@keyframes reveal{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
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
.chart .empty,.empty{display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center;height:100%;min-height:80px;border:1px dashed var(--line);color:var(--muted);font-size:12px;border-radius:5px;text-align:center;padding:10px}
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
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:20px}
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
.chip{display:flex;align-items:center;gap:8px;font-size:12px;padding:7px 11px;border-radius:20px;background:#272a34;border-color:#414659;max-width:100%;transition:background .2s ease,border-color .2s ease,box-shadow .25s ease,color .2s ease,transform .16s var(--ease-out);user-select:none;-webkit-user-select:none;touch-action:manipulation}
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
@media(max-width:870px){.wrap{display:block}aside{width:auto;height:auto;position:static;padding:16px 15px 10px;border-right:0;border-bottom:1px solid var(--line)}.brand{font-size:17px}.brand span,.edition,.sidebar-note{display:none}aside nav{margin-top:12px;grid-template-columns:repeat(8,1fr);gap:4px}aside nav button{padding:8px 2px;font-size:10px;display:block;text-align:center}aside nav button span{display:block;font-size:9px}main{padding:20px 15px}.menu{display:inline-block}header{align-items:start}h1{font-size:28px}.energy-cards{grid-template-columns:1fr 1fr}.scene svg{height:230px}.three{grid-template-columns:1fr}.scene-caption{padding:14px 16px}.scene-caption h2{font-size:16px}.card{padding:18px}.scene{padding:0}footer{display:block}footer span{display:block}.mode #clock{display:none}.mode .badge{font-size:8px}header>div:first-child{min-width:0}.tilerow{grid-template-columns:1fr 1fr}.savebar{margin:20px -15px -22px;padding:12px 15px}.mode .badge{padding:5px 8px}}
@media(prefers-reduced-motion:reduce){*,.flow,.spin{animation:none!important;transition:none!important}}

/* ---- minimal Material skin ---- */
:host{interpolate-size:allow-keywords;--ease-out:cubic-bezier(.23,1,.32,1);--ease-io:cubic-bezier(.77,0,.175,1);--ease-drawer:cubic-bezier(.32,.72,0,1);font-family:'Google Sans','Google Sans Text',Roboto,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;--panel-hi:var(--md-sys-color-surface-container-high,#272a34);--outline:var(--md-sys-color-outline,#8b90a5);--primary-c:var(--md-sys-color-primary-container,#004e61);--on-primary-c:var(--md-sys-color-on-primary-container,#b7eaff)}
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
#view{animation:viewIn .45s ease both}
@keyframes viewIn{from{opacity:0}}
.card{animation:rise .55s cubic-bezier(.2,.7,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}
.bar{background:var(--panel-hi);height:6px;border-radius:3px}
.bar i{border-radius:3px}
@media(max-width:870px){aside{padding:12px}.brand{font-size:16px}aside nav{margin-top:10px}aside nav button{display:flex;flex-direction:column;gap:2px;padding:8px 2px;font-size:10px;border-radius:16px}aside nav button span{font-size:10px}h1{font-size:24px}main{padding:16px 14px}}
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

/* ---- periods, KPIs, bars ---- */
.pbar{display:inline-flex;gap:2px;margin:0 0 20px;padding:4px;background:var(--panel);border-radius:999px;max-width:100%;position:relative;overflow-x:auto;scrollbar-width:none;animation:rise .5s cubic-bezier(.2,.7,.2,1) both}
.pbar::-webkit-scrollbar{display:none}
.pbar button{border:0;background:transparent;color:var(--muted);border-radius:999px;padding:8px 16px;font-size:13px;position:relative;z-index:1;white-space:nowrap;transition:color .35s}
.pbar button:hover{background:transparent;color:var(--text)}
.pbar button[aria-pressed=true]{color:var(--on-primary-c)}
.pbar .pill{position:absolute;top:4px;bottom:4px;left:4px;width:0;border-radius:999px;background:var(--primary-c);box-shadow:0 4px 18px -6px var(--primary);transition:left .45s cubic-bezier(.2,.7,.2,1),width .45s cubic-bezier(.2,.7,.2,1)}
.sumhead{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:28px 4px 12px;flex-wrap:wrap}
.sumhead h2{font-size:18px;margin:0}.sumhead>span{font-size:12px;color:var(--outline)}
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.lower-grid>.chart-card{display:flex;flex-direction:column}.lower-grid>.chart-card>.chart{flex:1;min-height:205px;max-height:300px}
.lower-grid>.chart-card{margin-top:0}
.mix{margin-top:auto;padding-top:14px}.mixbar{display:flex;gap:3px;height:8px}.mixbar i{border-radius:4px;min-width:4px;transition:flex .8s cubic-bezier(.2,.7,.2,1)}.mixl{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 10px;margin-top:8px;font-size:11.5px;color:var(--muted)}.mixl span{white-space:nowrap}.mixl span:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--c);margin-right:6px;vertical-align:1px}.lower-grid>.chart-card .chart{max-height:none;min-height:260px}
.kpi{padding:16px 18px;min-height:122px;display:flex;flex-direction:column;cursor:default}
.kpi[data-more]{cursor:pointer}
.kpi .kv{font-size:30px;letter-spacing:-1px;line-height:1.15;margin:10px 0 6px;white-space:nowrap;transition:opacity .4s}
.kpi .kv small,.sumrow .kv small{font-size:12px;color:var(--muted);margin-left:4px;letter-spacing:0}
.kpi .ks{font-size:12px;color:var(--muted);margin-top:auto;display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;min-height:20px}
.kpi.loading .kv,.sumrow.loading .kv{opacity:.3;animation:breathe 1.4s ease-in-out infinite}
@keyframes breathe{50%{opacity:.12}}
.dchip{display:inline-flex;align-items:center;gap:3px;font-size:11px;padding:2px 8px;border-radius:999px;background:var(--panel-hi);color:var(--muted);white-space:nowrap}
.dchip.good{color:#9ee6b0;background:color-mix(in srgb,#9ee6b0 14%,var(--panel-hi))}
.dchip.bad{color:var(--orange);background:color-mix(in srgb,var(--orange) 14%,var(--panel-hi))}
.sumrow{gap:10px}.sumrow>span:first-child{display:flex;align-items:center;gap:10px}
.sumrow>span:first-child:before{content:'';width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c);flex:none}
.sumrow .rv{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:end}
.sumrow .ks{display:flex;gap:6px;font-size:11px;color:var(--outline)}
.sumrow .kv{color:var(--text)!important;font-size:15px}
.sumcard .heading{align-items:baseline}
.barsvg rect.b{transform-box:fill-box;transform-origin:50% 100%;animation:grow .8s cubic-bezier(.2,.7,.2,1) both}
.barsvg rect.b.neg{transform-origin:50% 0}
@keyframes grow{from{transform:scaleY(0);opacity:.4}}
.hint{font-size:12px;color:var(--outline);margin:12px 4px 0;line-height:1.6}
.stack{display:grid;gap:20px;align-content:start}
/* ---- labs ---- */
.labs-top{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
.labs-top .kv{font-size:28px}
.labs-top [data-state=warn] .kv{color:var(--gold)}.labs-top [data-state=bad] .kv{color:var(--orange)}
.nodecard .node{display:grid;grid-template-columns:auto minmax(0,1fr);gap:28px;align-items:center;margin-top:6px}
.rings{display:flex;gap:14px}
.ring{width:118px;text-align:center}.ring svg{width:118px;height:118px;display:block}
.ring small{font-size:11px;color:var(--muted)}
.rtrack{fill:none;stroke:var(--panel-hi);stroke-width:9}
.rarc{fill:none;stroke:var(--primary);stroke-width:9;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset 1.4s cubic-bezier(.2,.7,.2,1),stroke .6s;filter:drop-shadow(0 0 5px color-mix(in srgb,var(--primary) 45%,transparent))}
.rt{fill:var(--text);font:400 22px 'Google Sans',Roboto,sans-serif}.rl{fill:var(--muted);font:12px 'Google Sans',Roboto,sans-serif}
.nodespark .spark.big{height:54px;margin:4px 0 12px}
.guests{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.guest{padding:18px 20px;cursor:pointer}
.guest.stopped{opacity:.55}
.gh{display:flex;align-items:center;gap:10px}.gh h2{margin:0;font-size:16px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gup{font-size:11px;color:var(--outline);white-space:nowrap}
.dot{width:9px;height:9px;border-radius:50%;background:var(--outline);flex:none;transition:background .4s,box-shadow .4s}
.dot.ok{background:#9ee6b0;box-shadow:0 0 10px #9ee6b0;animation:blink 3s infinite}.dot.warn{background:var(--gold);box-shadow:0 0 10px var(--gold)}.dot.bad{background:var(--orange);box-shadow:0 0 10px var(--orange)}.dot.off{background:#5b5f73}
.mbar{display:grid;grid-template-columns:52px 1fr 42px;align-items:center;gap:10px;font-size:12px;color:var(--muted);margin-top:12px}
.mbar .bar{margin:0}.mbar b{font-weight:500;color:var(--text);text-align:right}
.gnet{font-size:11px;color:var(--outline);margin-top:12px;min-height:14px}
.upd{display:flex;align-items:center;gap:12px;padding:11px 4px;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);cursor:pointer;border-radius:10px;transition:background .25s}
.upd:hover{background:var(--panel-hi)}
.upd:last-child{border-bottom:0}
.upd .un{flex:1;min-width:0;display:flex;flex-direction:column}.upd .un b{font-weight:500;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.upd .un small{font-size:11px;color:var(--outline)}
.ver{font:12px ui-monospace,monospace;color:var(--muted);white-space:nowrap}.ver b{color:var(--primary);font-weight:500}
.upd.pending{background:color-mix(in srgb,var(--gold) 7%,transparent)}
button.mini{font-size:12px;padding:6px 12px;border:0;background:var(--primary-c);color:var(--on-primary-c)}
button.mini.armed{background:var(--gold);color:#1d1f29}
button.mini:disabled{opacity:.55}
button.mini.ghost{background:transparent;color:var(--primary);margin-top:8px}
.upd.tool{cursor:default}.upd.tool:hover{background:transparent}
.tools .hint{margin:10px 4px 0}
/* sub-pages inside a view */
.vtabs{position:relative;display:flex;gap:22px;margin:0 0 20px;border-bottom:1px solid color-mix(in srgb,var(--line,#414659) 60%,transparent);overflow-x:auto;scrollbar-width:none}
.vtabs::-webkit-scrollbar{display:none}
.vtabs button,.vtabs button:hover{background:transparent!important;border:0;border-radius:0;padding:10px 0 12px;font:inherit;font-size:15px;color:var(--muted);cursor:pointer;flex:none;-webkit-tap-highlight-color:transparent;transition:color .2s ease}
.vtabs button[aria-selected=true]{color:var(--text)}
@media (hover:hover) and (pointer:fine){.vtabs button:hover{color:var(--text)}}
.vtabs button[hidden]{display:none}
.vtbar{position:absolute;left:0;bottom:0;height:2px;width:0;border-radius:2px;background:var(--primary);transition:transform .3s var(--ease-io),width .3s var(--ease-io)}
.vtabs.noanim .vtbar{transition:none}
section[data-tab][hidden]{display:none}
.card.wide{max-width:none}
.devgrid{margin-top:0}
/* COP actions menu, opens from its ⋯ button */
.copt .heading{position:relative}
.menuwrap{position:relative}
.mbtn{width:34px;height:34px;font-size:18px;line-height:1}
.menu{position:absolute;right:0;top:calc(100% + 6px);z-index:5;min-width:250px;display:grid;gap:2px;padding:6px;background:var(--panel-hi);border-radius:16px;box-shadow:0 18px 40px -14px #000c;transform-origin:top right;transition:opacity .15s var(--ease-out),transform .15s var(--ease-out)}
@starting-style{.menu{opacity:0;transform:scale(.97) translateY(-4px)}}
.menu[hidden]{display:none}
.menu button{display:grid;gap:2px;text-align:left;border:0;background:transparent;border-radius:12px;padding:10px 12px;font:inherit;color:var(--text);cursor:pointer;transition:background .15s ease,transform .16s var(--ease-out)}
.menu button b{font-size:14px!important;font-weight:500!important;line-height:1.3!important;font-family:inherit!important;font-variation-settings:normal!important;letter-spacing:0!important;color:inherit}.menu button small{color:var(--muted);font-size:11.5px;line-height:1.3}
.menu button:active{transform:scale(.97)}
.menu button:disabled{opacity:.5}
.menu button.armed{background:var(--gold)!important;color:#241a00!important}.menu button.armed small{color:#241a00}
@media (hover:hover) and (pointer:fine){.menu button:hover{background:color-mix(in srgb,var(--text) 8%,transparent)}}
.tools .hint,#boostRow{transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)}
@starting-style{.tools .hint,#boostRow{opacity:0;transform:translateY(4px)}}.tools .hint.bad{color:var(--orange)}
.tools .stack{display:grid;gap:20px;align-content:start}
.allgood{display:flex;align-items:center;gap:10px;padding:14px 4px;color:var(--muted)}.allgood span{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,#9ee6b0 20%,transparent);color:#9ee6b0}
details.grp{border-top:1px solid color-mix(in srgb,var(--line) 55%,transparent)}
details.grp summary{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 4px;cursor:pointer;list-style:none;font-size:13px}
details.grp summary::-webkit-details-marker{display:none}
.grp::details-content{height:0;overflow:clip;transition:height .25s var(--ease-out),content-visibility .25s allow-discrete}
.grp[open]::details-content{height:auto}
details.grp summary:after{content:'›';color:var(--muted);transition:transform .3s;font-size:18px;margin-left:6px}
details.grp[open] summary:after{transform:rotate(90deg)}
details.grp summary small{color:var(--outline);font-size:11px;margin-left:auto}
details.grp .upd{padding-left:12px}
@media(max-width:870px){.upd{flex-wrap:wrap}.upd .un{flex:1 1 60%}.upd .ver{order:3;width:100%;padding-left:21px;white-space:normal}}
@media(max-width:1150px){.labs-top{grid-template-columns:repeat(2,1fr)}.nodecard .node{grid-template-columns:1fr}}
@media(max-width:870px){.rings{justify-content:space-between}.ring{width:30%}.ring svg{width:100%;height:auto}.kpis{grid-template-columns:1fr 1fr}.kpi .kv{font-size:24px}.pbar{display:flex}.pbar button{padding:7px 12px;font-size:12px}}

/* ---- notifications ---- */
.icon-btn.bell{position:relative}
.icon-btn.bell i{position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;border-radius:9px;background:var(--primary);color:var(--on-primary);font:600 10px/18px 'Google Sans',Roboto,sans-serif;font-style:normal;padding:0 5px;animation:pop .4s cubic-bezier(.2,.7,.2,1.4)}
.icon-btn.bell i.warn{background:var(--gold);color:#241a00}.icon-btn.bell i.bad{background:var(--orange);color:#2b1200;animation:pop .4s,blink 1.2s infinite}
@keyframes pop{from{transform:scale(.6);opacity:0}}
.notes{width:344px;flex:none;box-sizing:border-box;padding:28px 24px 24px 12px;position:sticky;top:0;height:100vh;overflow-y:auto;scrollbar-width:thin}
.notes .nh{display:flex;align-items:center;gap:10px;margin:6px 4px 16px}
.notes .nh h2{margin:0;font-size:16px;flex:1}
.notes .nh>span{min-width:22px;height:22px;border-radius:11px;background:var(--panel-hi);color:var(--muted);font-size:11px;display:grid;place-items:center;padding:0 6px}
.notes .nh>span:empty{display:none}
.nclose{display:none}
#notesList{display:grid;gap:10px}
.note-card{display:flex;gap:12px;align-items:center;background:var(--panel);border-radius:20px;padding:12px 12px 12px 12px;cursor:pointer;position:relative;overflow:hidden;transition:opacity .3s var(--ease-out),transform .3s var(--ease-out),background .2s ease;transition:background .25s,transform .25s}
.note-card:hover{background:var(--panel-hi);transform:translateX(-2px)}
.note-card:before{content:'';position:absolute;left:0;top:14px;bottom:14px;width:3px;border-radius:0 3px 3px 0;background:var(--primary)}
.note-card.lvl-warn:before{background:var(--gold)}.note-card.lvl-bad:before{background:var(--orange)}
.note-card.lvl-bad{background:color-mix(in srgb,var(--orange) 14%,var(--panel))}
@keyframes slidein{from{opacity:0;transform:translateX(24px)}}
.ni{width:42px;height:42px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--panel-hi);color:var(--primary)}
.lvl-warn .ni{color:var(--gold);background:color-mix(in srgb,var(--gold) 14%,var(--panel-hi))}.lvl-bad .ni{color:var(--orange);background:color-mix(in srgb,var(--orange) 18%,var(--panel-hi))}
.ni ha-icon{--mdc-icon-size:22px}.gl{font-size:15px}
.a-spin .ni ha-icon,.a-spin .ni .gl{animation:spin 1.6s linear infinite;display:inline-block}
.a-pulse .ni,.note-card.hot .ni{animation:npulse 1.8s ease-in-out infinite}
.lvl-bad.hot .ni{animation-duration:1s}
.ngroup{display:flex;align-items:center;gap:8px;margin:8px 6px -2px;font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:var(--outline)}
.ngroup:first-child{margin-top:0}
.ngroup i{font-style:normal;min-width:18px;height:18px;border-radius:9px;background:var(--panel-hi);display:grid;place-items:center;font-size:10px;padding:0 5px;letter-spacing:0}
.ngroup:after{content:'';flex:1;height:1px;background:color-mix(in srgb,var(--line) 60%,transparent)}
@keyframes npulse{50%{box-shadow:0 0 0 8px transparent,0 0 18px currentColor}0%{box-shadow:0 0 0 0 color-mix(in srgb,currentColor 40%,transparent)}}
.a-shake .ni ha-icon,.a-shake .ni .gl{animation:shake .5s ease-in-out infinite;display:inline-block}
@keyframes shake{25%{transform:translate(-1px,1px) rotate(-3deg)}75%{transform:translate(1px,-1px) rotate(3deg)}}
.a-flip .ni ha-icon,.a-flip .ni .gl{animation:flip 2.4s ease-in-out infinite;display:inline-block}
@keyframes flip{0%,40%{transform:rotate(0)}50%,90%{transform:rotate(180deg)}100%{transform:rotate(360deg)}}
.nb{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.nb b{font-weight:500;font-size:13px;line-height:1.3}
.nb small{font-size:12px;color:var(--muted)}
.nprog{height:4px;border-radius:2px;background:var(--panel-hi);margin-top:6px;overflow:hidden}.nprog i{display:block;height:100%;width:0;background:var(--primary);border-radius:2px;transition:width 1s linear}
.lvl-warn .nprog i{background:var(--gold)}
.note-card .mini{flex:none}
.calm{display:flex;flex-direction:column;align-items:center;gap:4px;padding:30px 10px;color:var(--muted);text-align:center;background:var(--panel);border-radius:20px}
.calm span{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,#9ee6b0 16%,transparent);color:#9ee6b0;margin-bottom:6px}
.calm b{font-weight:500;color:var(--text)}.calm small{font-size:12px}
.nscrim{display:none}
@media(min-width:1500px){.icon-btn.bell{display:none}}
.toasts{position:fixed;top:14px;right:14px;z-index:20;display:grid;gap:10px;width:min(360px,calc(100vw - 28px))}
.note-card.toast{box-shadow:0 16px 40px -12px #000c;background:var(--panel-hi)}
.note-card.toast.out{opacity:0;transform:translateX(24px);transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)}
.note-card .nx{border:0;background:transparent;color:var(--muted);padding:4px 6px;flex:none}
@media(max-width:1499px){
 .notes{position:fixed;top:0;right:0;bottom:0;height:auto;z-index:15;background:var(--bg);padding:max(64px,calc(env(safe-area-inset-top,0px) + 24px)) 20px calc(100px + env(safe-area-inset-bottom,0px));box-sizing:border-box;transform:translateX(105%);transition:transform .4s var(--ease-drawer);box-shadow:-20px 0 50px -20px #000a;width:min(360px,92vw)}
 .notes.open{transform:none}
 .nclose{display:inline-grid}
 .nscrim{display:block;position:fixed;inset:0;background:#0008;z-index:14;opacity:0;pointer-events:none;transition:opacity .35s}
 .nscrim.on{opacity:1;pointer-events:auto}
}
/* ---- controls ---- */
.ctlgrid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px}
.ctl h2{margin-bottom:10px}
.crow{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);font-size:13px;flex-wrap:wrap}
.crow:last-child{border-bottom:0}
.crow>span{color:var(--muted)}.crow>span b{color:var(--text);font-weight:500}
.seg{display:inline-flex;position:relative;background:var(--panel-hi);border-radius:999px;padding:3px;gap:2px;flex-wrap:wrap}
.seg button{position:relative;z-index:1;border:0;background:transparent;border-radius:999px;padding:7px 14px;font-size:12px;color:var(--muted);transition:color .3s}
.seg button:hover{background:transparent;color:var(--text)}
.seg button.on{color:var(--on-primary-c)}
.segpill{position:absolute;border-radius:999px;background:var(--primary-c);transition:left .3s var(--ease-io),top .3s var(--ease-io),width .3s var(--ease-io),height .3s var(--ease-io),opacity .2s;opacity:0}
.step{display:inline-flex;align-items:center;gap:6px;background:var(--panel-hi);border-radius:999px;padding:3px}
.step button{width:34px;height:34px;border-radius:50%;padding:0;border:0;background:var(--panel);font-size:18px;line-height:1}
.step b{min-width:72px;text-align:center;font-weight:500;font-size:15px;transition:color .3s}
.step.dirty b{color:var(--gold)}
.rng{display:flex;align-items:center;gap:10px;flex:1;max-width:340px}
.rng b{min-width:34px;text-align:right;font-weight:500}.rng small{color:var(--muted);font-size:11px;min-width:30px}
input[type=range]{-webkit-appearance:none;appearance:none;flex:1;height:6px;border-radius:3px;background:var(--panel-hi);border:0;padding:0;cursor:pointer}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:var(--primary);box-shadow:0 0 0 5px color-mix(in srgb,var(--primary) 20%,transparent);transition:transform .2s}
input[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--primary);border:0}
input[type=range]:active::-webkit-slider-thumb{transform:scale(1.15)}
.pillbtn{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:9px 16px;background:var(--primary-c);color:var(--on-primary-c);font-size:13px;transition:transform .2s,background .3s}
.pillbtn:hover{transform:translateY(-1px);background:var(--primary-c)}
.pillbtn.ghost{background:var(--panel-hi);color:var(--text)}
.pillbtn.armed,.qa.armed,.sectile.armed{background:var(--gold)!important;color:#241a00!important}
/* how long the confirmation stays armed */
.armed{position:relative;overflow:hidden}.armed:after{content:'';position:absolute;left:0;right:0;bottom:0;height:2px;background:currentColor;opacity:.55;animation:armline 3.5s linear forwards}
@starting-style{.note-card.enter{opacity:0;transform:translateX(16px)}.note-card.toast{opacity:0;transform:translateX(24px)}}
@keyframes armline{from{clip-path:inset(0 0 0 0)}to{clip-path:inset(0 100% 0 0)}}
.mini,.qa,.sectile{transition:background .2s ease,color .2s ease,transform .16s var(--ease-out)}
.pillbtn.done,.qa.done{animation:done .9s}
@keyframes done{30%{transform:scale(.94)}60%{transform:scale(1.04)}}
.pillbtn ha-icon{--mdc-icon-size:18px}
/* quick actions */
.qacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
.qa,.sectile{display:flex;align-items:center;gap:12px;text-align:left;border:0;border-radius:22px;padding:12px 16px 12px 12px;background:var(--panel);transition:background .3s,transform .25s,box-shadow .3s;animation:rise .55s cubic-bezier(.2,.7,.2,1) both}
.qa:hover,.sectile:hover{background:var(--panel-hi);transform:translateY(-2px)}
.qa:disabled{opacity:.4}
.qi{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--panel-hi);flex:none;transition:background .3s,color .3s}
.qa.on .qi,.sectile.on .qi{background:var(--primary);color:var(--on-primary);box-shadow:0 0 18px -4px var(--primary)}
.ql{display:flex;flex-direction:column;min-width:0}.ql b{font-weight:500;font-size:13px}.ql small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* room slider */
.rslider{--p:0%;position:relative;height:44px;border-radius:14px;background:var(--panel-hi);margin:2px 0 14px;overflow:hidden;cursor:ew-resize;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font-size:12px;color:var(--muted);touch-action:none;user-select:none}
.rslider .rfill{position:absolute;inset:0 auto 0 0;width:var(--p);background:linear-gradient(90deg,color-mix(in srgb,#ffd58a 30%,var(--panel-hi)),color-mix(in srgb,#ffd58a 55%,var(--panel-hi)));transition:width .5s cubic-bezier(.2,.7,.2,1);border-radius:14px 0 0 14px}
.rslider.drag .rfill{transition:none}
.rslider span,.rslider b{position:relative;display:flex;align-items:center;gap:6px}.rslider b{color:var(--text);font-weight:500}
.rslider.on span{color:var(--text)}
.rslider ha-icon{--mdc-icon-size:16px}
.chip.sw{border:1px dashed color-mix(in srgb,var(--outline) 50%,transparent)}
/* security */
.secgrid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:20px}
.alarm{display:flex;gap:24px;align-items:center;padding:24px 28px}
.ashield{width:150px;flex:none}.ashield svg{width:100%;display:block}
.aring{fill:none;stroke:var(--panel-hi);stroke-width:6}
.aring.a2{stroke:var(--a,#9ee6b0);stroke-dasharray:4 10;transform-origin:70px 70px;animation:spin 18s linear infinite;opacity:.6}
.ash{fill:color-mix(in srgb,var(--a,#9ee6b0) 16%,var(--panel-hi));stroke:var(--a,#9ee6b0);stroke-width:2.5;transition:fill .6s ease,stroke .6s ease}
.alock{fill:none;stroke:var(--a,#9ee6b0);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.alarm{--a:var(--outline)}
.alarm[data-state^=armed]{--a:#9ee6b0}.alarm[data-state=disarmed]{--a:var(--outline)}.alarm[data-state=arming],.alarm[data-state=pending],.alarm[data-state=disarming]{--a:var(--gold)}
.alarm[data-state=triggered]{--a:var(--orange);background:color-mix(in srgb,var(--orange) 14%,var(--panel))}
.alarm[data-state=triggered] .ashield{animation:npulse 1s infinite;border-radius:50%;color:var(--orange)}
.alarm[data-state^=armed] .ash{filter:drop-shadow(0 0 12px #9ee6b0)}
.alarm[data-state=disarmed] .aring.a2{animation:none;opacity:.2}
.ainfo{flex:1;min-width:0}.ainfo h2{font-size:26px;font-weight:400;margin:6px 0 2px}.ainfo>small{color:var(--muted);font-size:12px}
.aact{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.aact button{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:9px 14px;background:var(--panel-hi);font-size:13px;transition:background .3s,color .3s}
.aact button.cur{background:var(--primary-c);color:var(--on-primary-c)}
.aact button.dis.cur{background:var(--panel-hi);color:var(--muted)}
.aact button.sel{outline:2px solid var(--gold);outline-offset:2px}
.aact ha-icon{--mdc-icon-size:18px}
.keypad{margin-top:14px;max-width:260px;transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)}
@starting-style{.keypad{opacity:0;transform:translateY(6px) scale(.98)}}
.keypad.out{opacity:0;transform:translateY(6px) scale(.98);transition-duration:.15s}
#kpDots{display:inline-block;transition:color .2s ease}#kpDots.bad{color:var(--orange)}
.kpd{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted);margin-bottom:8px}.kpd b{font-size:22px;letter-spacing:4px;color:var(--text);min-height:24px}
.kpg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.kpg button{height:48px;border-radius:16px;border:0;background:var(--panel-hi);font-size:18px}
.kpg .kok{background:var(--primary);color:var(--on-primary);font-size:14px}.kpg .kx{font-size:14px;color:var(--muted)}
.sectiles{display:grid;gap:12px;align-content:start}
.cams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.cam{padding:0;overflow:hidden}
.cam.alert{box-shadow:0 0 0 2px var(--gold),0 0 28px -6px var(--gold)}
.camimg{position:relative;aspect-ratio:16/9;background:linear-gradient(135deg,#191b25,#272a34);cursor:pointer;overflow:hidden}
.camimg img{width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .6s}
.camimg img.ok{opacity:1}
.camimg:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,#0006 0,transparent 30%,transparent 65%,#000a);pointer-events:none}
.live{position:absolute;top:12px;left:12px;z-index:1;display:flex;align-items:center;gap:6px;font:600 10px/1 'Google Sans',Roboto,sans-serif;letter-spacing:1px;padding:6px 9px;border-radius:999px;background:#0007;color:#fff;backdrop-filter:blur(6px)}
.live i{width:7px;height:7px;border-radius:50%;background:#9ee6b0}.live.rec i{background:#ff6b6b;animation:blink 1.4s infinite}
.camname{position:absolute;left:14px;bottom:12px;z-index:1;color:#fff;font-weight:500;font-size:15px;text-shadow:0 1px 6px #000}
.camtags{position:absolute;top:12px;right:12px;z-index:1;display:flex;gap:6px}
.ctag{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:5px 9px;border-radius:999px;background:var(--gold);color:#241a00;transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)}
@starting-style{.ctag{opacity:0;transform:scale(.9)}}
.ctag.car,.ctag.dog{background:color-mix(in srgb,#0b0d14 62%,transparent);color:#e8e9f2;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.ctag ha-icon{--mdc-icon-size:14px}
.camfoot{display:flex;align-items:center;gap:8px;padding:10px 12px;flex-wrap:wrap}
.mini-chip{font-size:11px;padding:5px 10px}
.camlast{margin-left:auto;font-size:11px;color:var(--outline)}
.snaps{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
@media(max-width:560px){.snaps{grid-template-columns:1fr 1fr;gap:10px}.snap b{font-size:13px}.snap small{font-size:11px}}
.snap{border:0;padding:0;border-radius:18px;overflow:hidden;background:var(--panel);text-align:left;animation:rise .55s cubic-bezier(.2,.7,.2,1) both;transition:transform .25s}
.snap:hover{transform:translateY(-3px);background:var(--panel)}
.snap img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:var(--panel-hi)}
.snap span{display:flex;flex-direction:column;padding:8px 12px 10px}.snap b{font-weight:500;font-size:13px;text-transform:capitalize}.snap small{font-size:11px;color:var(--muted)}
.alertrow{grid-template-columns:1.4fr .8fr .9fr 1.3fr 1.6fr .9fr auto}
@media(max-width:1150px){.secgrid,.ctlgrid{grid-template-columns:1fr}.alertrow{grid-template-columns:1fr 1fr}}
@media(max-width:870px){.cams{grid-template-columns:1fr}.alarm{flex-direction:column;align-items:stretch;text-align:center}.ashield{width:120px;margin:0 auto}.aact{justify-content:center}.keypad{margin:14px auto 0}.qacts{grid-template-columns:1fr 1fr}.qa{padding:10px}.qi{width:36px;height:36px}
 aside nav{display:flex!important;overflow-x:auto;scrollbar-width:none;gap:2px}aside nav::-webkit-scrollbar{display:none}aside nav button{flex:0 0 64px}}

/* ---- mobile ---- */
@media(max-width:870px){
 .wrap{display:block}
 aside:not(.notes){position:sticky;top:0;z-index:6;width:auto;height:auto;padding:8px 0;border:0;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
 aside:not(.notes) .brand{display:none}
 aside nav{display:flex!important;margin:0;gap:6px;overflow-x:auto;padding:0 12px;scroll-snap-type:x proximity;scrollbar-width:none;-webkit-mask:linear-gradient(90deg,transparent 0,#000 12px,#000 calc(100% - 24px),transparent)}
 aside nav::-webkit-scrollbar{display:none}
 aside nav button{flex:none!important;display:flex!important;flex-direction:row!important;align-items:center;gap:7px!important;padding:8px 14px!important;border-radius:999px!important;font-size:13px!important;background:var(--panel);scroll-snap-align:center}
 aside nav button span{font-size:13px!important;display:inline!important}
 aside nav ha-icon{--mdc-icon-size:18px}
 main{padding:12px 12px 16px}
 header{margin-bottom:14px;gap:10px;align-items:center}
 .ht{min-width:0;flex:1}
 h1{font-size:22px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .mode{gap:8px}.mode #clock{display:none}
 .icon-btn{width:38px;height:38px}
 .card{padding:16px;border-radius:20px}
 .scene{padding:0}
 .overview-grid,.lower-grid,.copgrid,.ctlgrid,.secgrid{gap:12px}
 .lower-grid,.copgrid,.ctlgrid,.cams{margin-top:12px}
 .energy-cards{gap:10px}.energy-card{padding:14px}
 .reading{font-size:26px!important}
 .pbar{margin-bottom:14px;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}
 .isoscene svg{height:300px}
 .scene-caption{padding:2px 16px 14px}.scene-caption h2{font-size:15px}
 .sumhead{margin:20px 2px 10px}
 .kpis{gap:10px}.kpi{padding:14px;min-height:108px}
 .four{gap:10px;margin-bottom:12px}
 .crow{flex-direction:column;align-items:stretch;gap:8px}.crow>.seg,.crow>.step,.crow>.rng,.crow>.pillbtn{align-self:flex-start;max-width:100%}
 .seg{overflow-x:auto;flex-wrap:nowrap;max-width:100%}
 .rooms{grid-template-columns:1fr;gap:12px}
 .tiles{grid-template-columns:1fr 1fr}
 footer{margin-top:12px}
 .diagram{padding:10px}
 .diagram text{font-size:17px;letter-spacing:0}.diagram text.lbl{font-size:15px;letter-spacing:.5px}.diagram text.big{font-size:28px}
}

/* ---- energy ---- */
.egrid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px}
.flowsvg{width:100%;max-height:340px;display:block;margin:4px auto 0}
.efl{fill:none;stroke:var(--panel-hi);stroke-width:10;stroke-linecap:round}
.efa{fill:none;stroke-linecap:round;stroke-dasharray:2 14;animation:dash var(--dur,1.6s) linear infinite;transition:opacity .6s,stroke-width .6s}
.efa.off{opacity:0}.efa.sol{stroke:var(--gold)}.efa.grid{stroke:var(--blue)}
.enode circle{fill:var(--panel-hi);stroke-width:4}
.enode.solar circle{stroke:var(--gold);filter:drop-shadow(0 0 10px color-mix(in srgb,var(--gold) 45%,transparent))}
.enode.gridn circle{stroke:var(--blue)}
.enode.home .hbase{stroke:#414659}
.hring{fill:none!important;stroke-width:5;stroke-dasharray:0 100;transition:stroke-dasharray 1.2s,stroke-dashoffset 1.2s}
.hring.sol{stroke:var(--gold)}.hring.grid{stroke:var(--blue)}
.enode text{text-anchor:middle;font-family:'Google Sans',Roboto,sans-serif}
.en{fill:var(--muted);font-size:13px}.ev{fill:var(--text);font-size:17px;font-weight:500}.ev.sm{font-size:13px}.ev.out{fill:#c9a7ff}.en.sm{font-size:10.5px;fill:var(--outline)}
.efv{fill:var(--muted);font:12px 'Google Sans',Roboto,sans-serif}
.egauges{display:flex;flex-direction:column}.egs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px;flex:1;align-items:center}
.eg{text-align:center;display:flex;flex-direction:column;align-items:center}
.eg svg{width:100%;max-width:220px}.eg b{font-weight:500;font-size:13px;margin-top:2px}.eg small{font-size:11px;color:var(--outline);line-height:1.35;margin-top:3px}
.gval.sm{font-size:30px}
.edev{padding:10px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);cursor:pointer}
.edev:last-child{border-bottom:0}
.edev.un{cursor:default;opacity:.75}
.edh{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;margin-bottom:7px}
.edh>span{display:flex;align-items:center;gap:8px}.edh i{width:9px;height:9px;border-radius:50%}
.edh b{font-weight:500}.edh small{color:var(--outline);font-size:11px;min-width:32px;text-align:right}
@media(max-width:1150px){.egrid{grid-template-columns:1fr}}
@media(max-width:870px){.egs{grid-template-columns:repeat(3,1fr);gap:4px}.eg small{display:none}.gval.sm{font-size:34px}}

/* =================== look: quieter chrome, one living sky =================== */
:host{font-family:'Roboto Flex','Google Sans',Roboto,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-optical-sizing:auto;--num:'Roboto Flex','Google Sans',Roboto,sans-serif;--r-hero:30px;--r-card:22px;--r-in:12px}
.sky{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:
 radial-gradient(120% 70% at var(--sx,50%) calc(var(--sy,0%) - 10%), color-mix(in srgb,#ffb38a calc(var(--golden,0)*26%),transparent), transparent 60%),
 linear-gradient(180deg, color-mix(in srgb,#1b2a4a calc(var(--day,0)*55%),var(--bg)) 0%, var(--bg) 62%);transition:background 4s}
.sky .glow{position:absolute;width:70vmax;height:70vmax;left:calc(var(--sx,50%) - 35vmax);top:calc(var(--sy,0%) - 35vmax);border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,#f5c56b calc(var(--day,0)*12% + var(--golden,0)*14%),transparent),transparent);transition:left 6s,top 6s;filter:blur(10px)}
.sky .stars{position:absolute;inset:-50% 0 0 0;opacity:calc(var(--night,0)*.9);transition:opacity 5s;background-repeat:repeat}
.sky .s1{background-image:radial-gradient(1px 1px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 130px 80px,#dfe6ff,transparent),radial-gradient(1.4px 1.4px at 250px 160px,#fff,transparent),radial-gradient(1px 1px at 330px 40px,#cfd8ff,transparent),radial-gradient(1px 1px at 90px 210px,#fff,transparent);background-size:380px 260px;animation:twinkle 7s ease-in-out infinite alternate}
.sky .s2{background-image:radial-gradient(1px 1px at 60px 120px,#fff,transparent),radial-gradient(1.6px 1.6px at 300px 230px,#fff8e8,transparent),radial-gradient(1px 1px at 190px 20px,#dfe6ff,transparent);background-size:520px 340px;animation:twinkle 11s ease-in-out infinite alternate-reverse,drift 240s linear infinite}
@keyframes twinkle{from{filter:brightness(.45)}to{filter:brightness(1.25)}}
@keyframes drift{to{transform:translateY(50%)}}
:host{background:var(--bg);isolation:isolate}
.wrap{background:transparent;position:relative;z-index:1}
.toasts{z-index:30}
main,aside:not(.notes){background:transparent}
/* type: readouts in a narrow, light cut; labels plain sentence case */
.reading,.kpi .kv,.gval,.big,.rt,.ainfo h2,.ev,.labs-top .kv,.qa b{font-family:var(--num);font-variant-numeric:tabular-nums}
.reading,.kpi .kv,.labs-top .kv{font-variation-settings:'wdth' 72,'wght' 330,'opsz' 96;letter-spacing:-.5px}
.gval{font-variation-settings:'wdth' 70,'wght' 300}
h1{font-variation-settings:'wdth' 88,'wght' 480,'opsz' 72;letter-spacing:-.6px}
h2{font-variation-settings:'wght' 520;letter-spacing:-.1px}
.label{font-size:13px;font-weight:450;color:var(--muted);text-transform:none;letter-spacing:0}
.c-gold .label:before,.c-orange .label:before,.c-sage .label:before,.c-blue .label:before,.c-rose .label:before{display:none}
.sumrow>span:first-child:before{display:none}
.unit,.ver,.meta,.mode,.field small,.msg,footer,.tip,table,.edition,.eyebrow{font-family:inherit;font-variant-numeric:tabular-nums;letter-spacing:0}
.unit{font-size:12px;color:var(--outline)}
.chart text{font:11px var(--num);font-variant-numeric:tabular-nums}
.diagram text{font-family:var(--num);letter-spacing:0}
.diagram text.lbl{font-size:12px;letter-spacing:0;fill:var(--muted)}
.diagram text.big{font-variation-settings:'wdth' 75,'wght' 380}
.eyebrow{display:none}
.ngroup{text-transform:none;letter-spacing:0;font-size:12px;font-weight:500;color:var(--muted)}
.live{letter-spacing:0;font-weight:500;font-size:11px}
/* hierarchy through radius and surface instead of identical boxes */
.card{border-radius:var(--r-card)}
.scene,.diagram,.alarm,.eflow{border-radius:var(--r-hero)}
.chip,.pbar,.seg,.pillbtn{border-radius:999px}
.mbar .bar,.bar,.rslider{border-radius:var(--r-in)}
.scenes{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.scenes::-webkit-scrollbar{display:none}
.scn{flex:none;border:0;border-radius:999px;padding:8px 14px;background:transparent;box-shadow:inset 0 0 0 1px #414659;color:var(--muted);font:inherit;font-size:12.5px;cursor:pointer;transition:background .2s ease,color .2s ease,box-shadow .2s ease,transform .16s var(--ease-out);-webkit-tap-highlight-color:transparent}
.scn:hover{color:var(--text)}.scn.on{background:var(--primary-c,#004f5d);box-shadow:none;color:var(--md-sys-color-on-primary-container,#b4ebff)}
/* KPI ledger: one surface, hairline columns – reads as a single report, not eight tiles */
.kpis{gap:0;background:var(--panel);border-radius:var(--r-card);overflow:hidden}
.kpis>.kpi{background:transparent;border-radius:0;box-shadow:none;animation:none;border-left:1px solid color-mix(in srgb,var(--line) 55%,transparent);border-top:1px solid color-mix(in srgb,var(--line) 55%,transparent);margin:-1px 0 0 -1px}
.kpis>.kpi:hover{background:color-mix(in srgb,var(--panel-hi) 60%,transparent)}
.kpis{animation:rise .6s cubic-bezier(.2,.7,.2,1) both}
/* motion that answers an action */
#view.enter{animation:viewin .26s cubic-bezier(.2,.7,.2,1) both}
@keyframes viewin{from{opacity:.55;transform:translateX(calc(var(--dir,1) * 14px))}}
/* after a page switch the content is already there: no fade from blank, no staggered card entrances */
#view.vswap,#view.vswap .card,#view.vswap .pbar,#view.vswap .kpis,#view.vswap .qa,#view.vswap .sectile,#view.vswap .snap
#view.vswap.enter{animation-name:viewin}
.chip,.qa,.pillbtn,.sectile,.seg button,.aact button{transition:transform .18s cubic-bezier(.2,.7,.2,1),background .3s,color .3s}
.chip:active,.qa:active,.pillbtn:active,.sectile:active,.aact button:active,.kpg button:active,.scn:active,.mini:active,.bpanel button:active{transform:scale(.97)}
.chip.on i{animation:lampOn .5s cubic-bezier(.2,.7,.2,1.6)}
@keyframes lampOn{from{transform:scale(.3)}}
.reading b,.kv b{display:inline-block;transition:transform .35s}
.card:hover{transform:none}
/* live things breathe – only while they are actually running */
.qa.on .qi,.sectile.on .qi{animation:breathe2 3.2s ease-in-out infinite}
@keyframes breathe2{50%{box-shadow:0 0 26px -2px var(--primary)}}
@media(prefers-reduced-motion:reduce){.keypad,.keypad.out,.tools .hint,#boostRow{transform:none!important}.armed:after{animation:none}.grp::details-content{transition:none}}
@media(prefers-reduced-motion:reduce){.sky .stars,.sky .glow{animation:none!important;transition:none!important}.qa.on .qi,.sectile.on .qi{animation:none}}
@media(max-width:870px){.kpis{grid-template-columns:1fr 1fr}.sky .glow{width:110vmax;height:110vmax;left:calc(var(--sx,50%) - 55vmax);top:calc(var(--sy,0%) - 55vmax)}}
 aside:not(.notes){overflow:hidden}
nav{display:flex;flex-direction:column;flex:1;min-height:0}
.navgap{flex:1;min-height:16px;display:block}
.navgap+button{position:relative}
.navgap+button:before{content:'';position:absolute;left:16px;right:16px;top:-6px;height:1px;background:color-mix(in srgb,var(--line) 50%,transparent)}
@media(max-width:870px){nav{flex-direction:row}.navgap{flex:none;min-height:0;width:1px;align-self:stretch;margin:6px 4px;background:color-mix(in srgb,var(--line) 70%,transparent)}.navgap+button:before{display:none}}
/* ---- bottom navigation (phones), like the HA app ---- */
.bnav,.bsheet{display:none}
@media(max-width:870px){
 aside:not(.notes){display:none!important}
 main{padding-bottom:calc(96px + env(safe-area-inset-bottom))}
 .bnav{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:12;padding:8px 6px calc(10px + env(safe-area-inset-bottom));background:color-mix(in srgb,var(--panel) 88%,transparent);backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2);border-top:1px solid color-mix(in srgb,var(--line) 45%,transparent)}
 .bnav button{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;border:0;background:transparent;padding:4px 0;color:var(--muted);font-size:11px;font-weight:500;min-width:0}
 .bnav button,.bnav button:hover,.bnav button:active,.bnav button:focus,.bnav button[aria-current=page],.bnav button.cur{background:transparent!important;border:0!important;box-shadow:none!important;outline:0;transform:none!important;-webkit-tap-highlight-color:transparent}
 .bnav button:focus-visible .bi{outline:2px solid var(--primary);outline-offset:2px}
 .bi{width:56px;height:30px;border-radius:15px;display:grid;place-items:center;transition:background .2s ease}
 .bi ha-icon{--mdc-icon-size:22px}
 .bnav button[aria-current=page],.bnav button.cur{color:var(--text)}
 .bnav button[aria-current=page] .bi,.bnav button.cur .bi{background:var(--primary-c);color:var(--on-primary-c);animation:bpop .3s var(--ease-out)}
 @keyframes bpop{from{transform:scaleX(.55);opacity:.5}}
 .bnav span{display:block;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
 .bsheet{display:block;position:fixed;inset:0;z-index:11}
 .bpanel button{transition:transform .16s var(--ease-out)}
 .bsheet[hidden]{display:none}
 .bscrim{position:absolute;inset:0;background:#0009;opacity:0;transition:opacity .3s}
 .bpanel{position:absolute;left:0;right:0;bottom:0;background:var(--panel);border-radius:28px 28px 0 0;padding:10px 16px calc(96px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(3,1fr);gap:8px;transform:translateY(100%);transition:transform .35s cubic-bezier(.2,.7,.2,1)}
 .bsheet.open .bscrim{opacity:1}.bsheet.open .bpanel{transform:none}
 .grab{grid-column:1/-1;justify-self:center;width:36px;height:4px;border-radius:2px;background:var(--outline);opacity:.5;margin-bottom:8px}
 .bpanel button{display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:var(--panel-hi);border-radius:18px;padding:14px 4px;font-size:12px;color:var(--text)}
 .bpanel button[aria-current=page]{background:var(--primary-c);color:var(--on-primary-c)}
 .bpanel .bi{width:auto;height:auto;background:none!important;animation:none!important}
 .toasts{top:auto;bottom:calc(92px + env(safe-area-inset-bottom))}
}
/* touch screens: a tap leaves :hover stuck, so no lift / nudge there */
@media (hover:none),(pointer:coarse){
 .icon-btn:hover,.card:hover,.tile:hover,.room:hover,.note-card:hover,.pillbtn:hover,.qa:hover,.sectile:hover,.snap:hover{transform:none;box-shadow:none}
 .note-card:hover,.sectile:hover{background:var(--panel)}.upd:hover{background:transparent}
 .snap:hover{background:var(--panel)}
 .chip,.qa,.sectile,.scn,.mini,.bpanel button{-webkit-tap-highlight-color:transparent}
}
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
<g font-family="'Roboto Flex','Google Sans',Roboto,sans-serif" letter-spacing="0" class="isolbl">
 <text x="60" y="62" fill="#e1e1ef" font-size="15" letter-spacing="0" font-weight="500">Namai dabar</text>
 <text id="tLine" x="60" y="86" fill="#c1c5dd" font-size="12" opacity=".75">—</text>
 <text x="560" y="152" fill="#c1c5dd" font-size="12">Saulė</text>
 <text id="tSolar" x="560" y="172" fill="#f0e2bd" font-size="17" letter-spacing="0">—</text>
 <text x="990" y="232" fill="#c1c5dd" font-size="12" text-anchor="end">Tinklas</text>
 <text id="tGrid" x="990" y="252" fill="#e1e1ef" font-size="15" letter-spacing="0" text-anchor="end">—</text>
 <text x="990" y="498" fill="#c1c5dd" font-size="12" text-anchor="end">Šilumos siurblys</text>
 <text id="tHp" x="990" y="516" fill="#e1e1ef" font-size="13" letter-spacing="0" text-anchor="end">—</text>
 <text x="410" y="535" fill="#c1c5dd" font-size="12">Namai</text>
 <text id="tHome" x="470" y="535" fill="#e1e1ef" font-size="13" letter-spacing="0">—</text>
</g>
</svg>`;

/* --------------------------------------------------------------- element */
/** Document-level bits a shadow root cannot hold: the variable font and the view-transition animation. */
function ensureDocAssets() {
  if (document.getElementById('obs-doc-assets')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wdth,wght@8..144,25..151,100..1000&display=swap';
  document.head.append(l);
  const st = document.createElement('style');
  st.id = 'obs-doc-assets';
  st.textContent = `
::view-transition-old(root),::view-transition-new(root){animation-duration:.42s;animation-timing-function:cubic-bezier(.2,.7,.2,1)}
::view-transition-old(root){animation-name:obs-out}
::view-transition-new(root){animation-name:obs-in}
@keyframes obs-out{to{opacity:0;transform:translateX(calc(var(--obs-dir,1) * -28px))}}
@keyframes obs-in{from{opacity:0;transform:translateX(calc(var(--obs-dir,1) * 28px))}}
@media(prefers-reduced-motion:reduce){::view-transition-old(root),::view-transition-new(root){animation:none}}`;
  document.head.append(st);
}

class NamuObservatorijaPanel extends HTMLElement {
  constructor() {
    super();
    this._view = (location.hash || '').slice(1) || 'overview';
    this._histCache = new Map();
    this._pCache = new Map();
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
  connectedCallback() {
    ensureDocAssets(); if (this.config) { this._start(); this._render(); } }

  /* --------------------------------------------------------- state utils */
  _st(id) { return id ? this._hass.states[id] : undefined; }
  _num(id) { const s = this._st(id); if (!s) return NaN; const v = parseFloat(s.state); return Number.isFinite(v) ? v : NaN; }
  _unit(id) { return this._st(id)?.attributes?.unit_of_measurement || ''; }
  _name(id) { return this._st(id)?.attributes?.friendly_name || id; }
  _slot(k) { return this.config.slots[k] || ''; }
  _cop(k) {
    // the vitocal_cop package sensors come first; own statistics only fill the gaps
    const v = this._num(this._slot(k));
    if (v >= 1 && v <= 7) return v;
    this._loadCop();
    return this._copStat?.v[k] ?? NaN;
  }

  /** COP = heat ÷ electricity from recorder statistics, counted only over hours where both meters have data. */
  async _loadCop() {
    if (this._copBusy || (this._copStat && Date.now() - this._copStat.t < 600e3)) return;
    const ids = { hh: this._slot('hp_heat_heating'), hd: this._slot('hp_heat_dhw'), eh: this._slot('hp_el_heating_total'), ed: this._slot('hp_el_dhw_total') };
    if (!ids.hh || !ids.eh) return;
    this._copBusy = true;
    try {
      const now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const m0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), lm0 = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      const y0 = new Date(now.getFullYear(), 0, 1).getTime(), s0 = Math.min(lm0, y0);
      const list = Object.values(ids).filter(Boolean);
      const st = await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(s0).toISOString(), end_time: now.toISOString(), statistic_ids: list, period: 'hour', types: ['change'] });
      const rows = {};
      for (const id of list) rows[id] = (st[id] || []).map((r) => [typeof r.start === 'number' ? r.start : Date.parse(r.start), r.change]).filter(([, c]) => Number.isFinite(c));
      const first = (id) => (rows[id]?.length ? rows[id][0][0] : Infinity);
      const sum = (id, a, b) => (rows[id] || []).reduce((x, [t, c]) => (t >= a && t < b ? x + c : x), 0);
      const kinds = { heating: [[ids.hh], [ids.eh]], dhw: [[ids.hd], [ids.ed]], system: [[ids.hh, ids.hd], [ids.eh, ids.ed]] };
      const win = { today: [d0, Infinity], yesterday: [d0 - 864e5, d0], month: [m0, Infinity], last: [lm0, m0], year: [y0, Infinity] };
      const v = {}, info = {};
      for (const [kind, [heat, el]] of Object.entries(kinds)) {
        if (heat.some((x) => !x) || el.some((x) => !x)) continue;
        for (const [w, [a, b]] of Object.entries(win)) {
          const start = Math.max(a, ...heat.map(first), ...el.map(first));
          const key = w === 'year' ? (kind === 'system' ? 'hp_scop_year' : `hp_scop_${kind}_year`) : `hp_cop_${kind}_${w}`;
          let cop = NaN, H = 0, E = 0;
          if (start < b) {
            H = heat.reduce((x, id) => x + sum(id, start, b), 0); E = el.reduce((x, id) => x + sum(id, start, b), 0);
            // ViCare reports electricity late and in coarse steps: too little of it means the ratio is not meaningful yet
            // (same limits as the vitocal_cop package)
            const minE = w === 'year' ? 10 : w === 'month' || w === 'last' ? (kind === 'dhw' ? 3 : 5) : w === 'yesterday' ? (kind === 'dhw' ? 1 : 3) : (kind === 'dhw' ? 1 : 2);
            if (E >= minE && H > 0) { const c = H / E; if (c >= 1 && c <= 7) cop = c; }
          }
          v[key] = cop; info[key] = { H, E, from: start };
        }
      }
      this._copStat = { t: Date.now(), v, info };
      this._refresh?.();
    } catch { this._copStat = { t: Date.now() - 480e3, v: {}, info: {} }; } finally { this._copBusy = false; }
  }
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
    const map = { on: 'įjungta', off: 'išjungta', docked: 'stotelėje', cleaning: 'valo', returning: 'grįžta', idle: 'laukia', playing: 'groja', paused: 'pristabdyta', standby: 'budi', heat: 'šildymas', heating: 'šildo', cool: 'vėsinimas', auto: 'automatinis', ready: 'pasiruošęs', inactive: 'neaktyvi', recording: 'įrašo', streaming: 'transliuoja', closed: 'uždaryta', open: 'atidaryta', running: 'veikia', stopped: 'sustabdyta', online: 'prisijungęs', offline: 'neprisijungęs', efficient: 'taupus', efficient_with_min_comfort: 'taupus su min. komfortu', comfort: 'komfortas', eco: 'ekonomiškas', home: 'namie', not_home: 'išvykęs' };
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
  <nav aria-label="Skydelis">${VIEWS.map(([k, ic, l]) => (k === 'settings' && !admin) ? '' : `${k === 'labs' ? '<i class="navgap" aria-hidden="true"></i>' : ''}<button data-view="${k}" ${k === v ? 'aria-current="page"' : ''}>${customElements.get('ha-icon') ? `<ha-icon icon="${MDI[k]}"></ha-icon>` : `<b class="ic">${ic}</b>`}<span>${l}</span></button>`).join('')}</nav>
 </aside>
 <main>
  <header><div class="ht"><button class="menu" id="menu" aria-label="Meniu">☰</button><h1>${esc(title)}</h1></div>
   <div class="mode"><span id="clock"></span><button id="bell" class="icon-btn bell" title="Pranešimai" aria-label="Pranešimai">${this._ic('mdi:bell-outline', '◔')}<i id="bellN" hidden></i></button>${admin && v !== 'settings' ? `<button id="editBtn" class="icon-btn ${this._editing ? 'on' : ''}" title="${this._editing ? 'Baigti redaguoti' : 'Redaguoti'}">${this._editing ? '✓' : '✎'}</button>` : ''}</div></header>
  ${this._loadError ? `<div class="card" style="border-color:#ffb38a;margin-bottom:20px">Nepavyko nuskaityti išsaugotos konfigūracijos (${esc(this._loadError)}). Rodomi numatytieji nustatymai.</div>` : ''}
  <section id="view">${this['_v_' + v] ? this['_v_' + v]() : ''}</section>
  <footer><span id="footTime"></span><span>v${VERSION}</span></footer>
 </main>
 <aside class="notes ${this._notesOpen ? 'open' : ''}" id="notes" aria-label="Pranešimai"><div class="nh"><h2>Pranešimai</h2><span id="notesCount"></span><button class="icon-btn nclose" id="notesClose" aria-label="Uždaryti">✕</button></div><div id="notesList"></div></aside>
 <div class="nscrim" id="nscrim"></div>
</div>
<nav class="bnav" aria-label="Skydelis">${['overview', 'energy', 'rooms', 'security', 'plan'].map((k) => { const x = VIEWS.find((q) => q[0] === k); return `<button data-view="${k}" ${k === v ? 'aria-current="page"' : ''}><i class="bi">${customElements.get('ha-icon') ? `<ha-icon icon="${MDI[k]}"></ha-icon>` : `<b class="ic">${x[1]}</b>`}</i><span>${x[2]}</span></button>`; }).join('')}<button id="bmore" class="${['overview', 'energy', 'rooms', 'security', 'plan'].includes(v) ? '' : 'cur'}"><i class="bi">${customElements.get('ha-icon') ? '<ha-icon icon="mdi:dots-grid"></ha-icon>' : '<b class="ic">⋯</b>'}</i><span>Daugiau</span></button></nav>
<div class="bsheet" id="bsheet" hidden><div class="bscrim" id="bscrim"></div><div class="bpanel"><i class="grab"></i>${VIEWS.filter(([k]) => !['overview', 'energy', 'rooms', 'security', 'plan'].includes(k) && (k !== 'settings' || admin)).map(([k, ic, l]) => `<button data-view="${k}" ${k === v ? 'aria-current="page"' : ''}><i class="bi">${customElements.get('ha-icon') ? `<ha-icon icon="${MDI[k]}"></ha-icon>` : `<b class="ic">${ic}</b>`}</i><span>${l}</span></button>`).join('')}</div></div>
<div class="toasts" id="toasts"></div>
<div class="sky" id="sky" aria-hidden="true"><i class="glow"></i><i class="stars s1"></i><i class="stars s2"></i></div>`;
    this._wire();
    this._clock();
    this._refresh(true);
    this._drawCharts(false);
    this._fillPeriod();
  }

  _swapView() {
    const root = this.shadowRoot, v = this._view;
    const h1 = root.querySelector('header h1');
    if (h1) h1.textContent = v === 'overview' ? this.config.title : TITLES[v];
    root.querySelectorAll('[data-view]').forEach((b) => { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    root.getElementById('bmore')?.classList.toggle('cur', !['overview', 'energy', 'rooms', 'security', 'plan'].includes(v));
    const sheet = root.getElementById('bsheet');
    if (sheet && !sheet.hidden) { sheet.classList.remove('open'); setTimeout(() => { sheet.hidden = true; }, 300); }
    const sec = root.getElementById('view');
    sec.innerHTML = this['_v_' + v] ? this['_v_' + v]() : '';
    this._wireView(sec);
    this._refresh(true);
    this._drawCharts(false);
    this._fillPeriod();
  }

  /** Wiring of everything inside #view (used after swapping only the content). */
  _wireView(sec) {
    sec.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => this._go(b.dataset.go));
    sec.querySelectorAll('[data-edit]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); this._focusField = b.dataset.edit; this._go('settings'); });
    sec.querySelectorAll('[data-more]').forEach((el) => el.addEventListener('click', () => this._more(el.dataset.more)));
    sec.querySelectorAll('[data-toggle]').forEach((el) => this._press(el, () => this._toggle(el.dataset.toggle), () => this._more(el.dataset.toggle.split(',')[0])));
    sec.querySelectorAll('[data-roomoff]').forEach((b) => b.onclick = () => {
      const r = this.config.rooms[+b.dataset.roomoff];
      const ids = (r.lights || []).flatMap(ents).filter((l) => this._on(l));
      if (ids.length) this._hass.callService('light', 'turn_off', { entity_id: ids });
    });
    sec.querySelectorAll('select[data-range]').forEach((x) => x.onchange = () => this._drawCharts(false));
    if (this._view === 'plan') this._mountPlan();
    if (this._view === 'history') this._wireHistory();
    if (this._view === 'labs') this._wireLabs();
    if (this._view === 'security') this._wireSecurity();
    this._wirePeriod();
    this._wireControls();
  }

  _wire() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => { this._go(b.dataset.view); });
    const sheet = root.getElementById('bsheet');
    const openSheet = (on) => { if (!sheet) return; if (on) { sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('open')); } else { sheet.classList.remove('open'); setTimeout(() => { sheet.hidden = true; }, 300); } };
    root.getElementById('bmore')?.addEventListener('click', () => openSheet(sheet.hidden));
    root.getElementById('bscrim')?.addEventListener('click', () => openSheet(false));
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
    if (this._view === 'labs') this._wireLabs();
    if (this._view === 'security') this._wireSecurity();
    this._wirePeriod();
    this._wireNotes();
    this._wireControls();
  }

  _go(v) {
    if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
    const order = VIEWS.map((x) => x[0]), dir = order.indexOf(v) >= order.indexOf(this._view) ? 1 : -1;
    // Only the content slides in. A document-level view transition snapshots the whole HA window, and on phones the
    // browser bar resizing between the two snapshots made the entire dashboard jump up and down.
    const same = this._view === v, prev = this._view;
    this._toTop();
    this._view = v;
    // keep the shell (styles, sky, menus, icons) and swap only the content – rebuilding it all made the whole UI blink
    if (!same && this.shadowRoot.getElementById('view') && prev !== 'settings' && v !== 'settings') this._swapView(); else this._render();
    const sec = this.shadowRoot.getElementById('view');
    if (sec && !same) sec.classList.add('vswap');
    if (sec && !same && !matchMedia('(prefers-reduced-motion: reduce)').matches) { sec.style.setProperty('--dir', dir); sec.classList.add('enter'); sec.addEventListener('animationend', () => sec.classList.remove('enter'), { once: true }); }
  }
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
    this._tickNotes();
    this._sky();
    if (this._view === 'security' && !document.hidden) { this._camTick = (this._camTick || 0) + 1; if (this._camTick % 3 === 0) this._camImages(); }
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
    return `${this._periodBar()}
<div class="overview-grid">
 <article class="card scene ${this.config.floorplan ? 'isoscene' : ''}" id="scene">${this._edit('slots.solar_power')}${this.config.floorplan ? isoScene(this.config.floorplan, this.config.iso || {}) : SCENE}
  <div class="scene-caption"><span id="capSmall"></span><h2 id="capBig">Kas vyksta namuose?</h2></div></article>
 <div class="energy-cards">
  <article class="card energy-card c-gold d1" data-more="${esc(s('solar_power'))}">${this._edit('slots.solar_power')}<div class="label">Saulės gamyba</div><div class="reading" data-calc="solar"><b>—</b><small></small></div><p id="solarNote">Tik elektrinės gamyba.</p><div class="spark" data-spark="solar_power" data-color="#f5c56b"></div></article>
  <article class="card energy-card c-orange d2" ${s('home_power') ? `data-more="${esc(s('home_power'))}"` : ''}>${this._edit('slots.home_power')}<div class="label">Namų suvartojimas</div><div class="reading" data-calc="home"><b>—</b><small></small></div><p id="homeNote">${s('home_power') ? 'Viso namo poreikis.' : s('grid_power') ? 'Skaičiuojama: saulė + tinklas.' : ''}</p><div class="spark" data-spark="home_power" data-color="#ffb38a"></div></article>
  <article class="card energy-card c-sage d3" ${s('grid_power') ? `data-more="${esc(s('grid_power'))}"` : ''}>${this._edit('slots.grid_power')}<div class="label" id="gridLabel">Tinklas / importas</div><div class="reading" data-calc="gridAbs"><b>—</b><small></small></div><p id="gridNote">${s('grid_power') ? 'Teigiama – perkama, neigiama – atiduodama.' : ''}</p><div class="spark" data-spark="grid_power" data-color="#5dd5fb"></div></article>
  <article class="card energy-card c-blue d4" data-more="${esc(s('hp_today'))}">${this._edit('slots.hp_today')}<div class="label">Šilumos siurblys šiandien</div>${this._bind(s('hp_today'))}<p id="hpNote">—</p><div class="spark" data-spark="hp_supply" data-color="#b5c4ff"></div></article>
 </div>
</div>
<div class="lower-grid">
 <article class="card chart-card d2">${this._edit('slots.solar_energy')}<div class="heading"><h2>Energija</h2><span class="unit" data-bunit="energy"></span></div>
  <div class="legend"><span style="--c:var(--gold)">Saulė pagamino</span><span style="--c:var(--blue)">Šilumos siurblys suvartojo</span></div>
  <div class="chart" data-chart="energy"></div></article>
 <article class="card d3 sumcard"><div class="heading"><h2 data-plabel="cur">${esc(this._pLabel())}</h2><span class="unit" data-plabel="prev"></span></div>
  ${this._sumRow('o_solar', 'Saulė pagamino', 'gold')}
  <div class="row" style="display:block" data-pshow="today" ${this._period === 'today' ? '' : 'hidden'}><div style="display:flex;justify-content:space-between"><span>Pagaminta / prognozė</span><b id="todayVsFc">—</b></div><div class="bar"><i id="fcBar"></i></div></div>
  ${this._sumRow('o_hp', 'Šilumos siurblys suvartojo', 'blue')}
  ${this._sumRow('o_heat', 'Pagaminta šilumos', 'orange')}
  ${this._sumRow('o_cop', 'Efektyvumas (COP)', 'sage')}
  ${this._sumRow('o_out', 'Vidutinė lauko temperatūra', 'blue')}
  <div data-pshow="today" ${this._period === 'today' ? '' : 'hidden'}>
  ${pvRows}
  <div class="row"><span>Dega šviesų</span><b id="lightsOn">—</b></div>
  <div class="row"><span>Apšvietimo galia</span><b data-calc="lightW" class="val"><b>—</b><small></small></b></div>
  </div>
  ${s('battery') ? `<div class="row" data-more="${esc(s('battery'))}" style="cursor:pointer"><span>${esc(this._name(s('battery')))}</span><b data-ent="${esc(s('battery'))}" class="val"><b>—</b><small></small></b></div>` : ''}
</article>
</div>
${(this.config.actions || []).length ? `<div class="sumhead"><h2>Greiti veiksmai</h2></div><div class="qacts">${this.config.actions.map((a, i) => `<button class="qa d${(i % 6) + 1}" data-qa="${i}" ${this._st(a.entity) ? '' : 'disabled'}><span class="qi">${this._ic(a.icon || 'mdi:gesture-tap', '●')}</span><span class="ql"><b>${esc(a.label || this._name(a.entity))}</b><small data-qas="${i}"></small></span></button>`).join('')}</div>` : ''}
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
    const HT = ['ctl', 'stats'];
    return `${this._tabs('heating', [['ctl', 'Valdymas'], ['stats', 'Statistika']])}
<section data-tab="ctl" ${this._subTab('heating', HT) === 'ctl' ? '' : 'hidden'}>
<article class="card diagram" data-more="${esc(s('hp_climate'))}">${this._edit('slots.hp_supply')}
<svg viewBox="0 0 800 250">
 <rect x="40" y="55" width="160" height="150" rx="8" fill="#272a34" stroke="#414659"/>
 <circle cx="120" cy="130" r="50" fill="#191b25" stroke="#414659"/>
 <g id="hFan" class="spin" style="transform-origin:120px 130px;--dur:.8s"><path d="M120 130 L120 88 M120 130 L156 151 M120 130 L84 151" stroke="#5dd5fb" stroke-width="5" stroke-linecap="round"/></g>
 <circle cx="120" cy="130" r="6" fill="#5dd5fb"/>
 <text x="40" y="40" class="lbl">Lauko blokas</text>
 <text x="40" y="232" class="lbl" id="hCompTxt">Kompresorius</text>
 <path d="M200 95 H560" stroke="#3a2a24" stroke-width="10" stroke-linecap="round"/>
 <path d="M560 165 H200" stroke="#26304a" stroke-width="10" stroke-linecap="round"/>
 <path id="hSup" class="flow off" d="M200 95 H560" stroke="#ffb38a" stroke-width="4"/>
 <path id="hRet" class="flow off" d="M560 165 H200" stroke="#b5c4ff" stroke-width="4"/>
 <text x="250" y="80" class="lbl">Tiekimas</text><text x="350" y="80" class="big" data-ent="${esc(s('hp_supply'))}" data-plain="1">—</text>
 <text x="250" y="195" class="lbl">Grįžimas</text><text x="350" y="195" class="big" data-ent="${esc(s('hp_return'))}" data-plain="1">—</text>
 <text x="460" y="138" class="lbl" text-anchor="middle" id="hDelta"></text>
 <rect x="560" y="55" width="200" height="150" rx="8" fill="#272a34" stroke="#414659"/>
 <text x="580" y="88" class="lbl">Grindinis šildymas</text>
 <text x="760" y="40" class="big" text-anchor="end" data-ent="${esc(s('hp_thermal'))}" data-plain="1"></text>
 <path d="M580 110 q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#ffb38a" stroke-width="2" fill="none" opacity=".7"/>
 <rect x="580" y="125" width="40" height="60" rx="5" fill="#191b25" stroke="#414659"/>
 <rect id="tankFill" x="582" y="183" width="36" height="0" rx="3" fill="#ffb38a" opacity=".75" style="transition:all 1.5s"/>
 <text x="636" y="143" class="lbl">Karštas vanduo</text>
 <text x="636" y="168" class="big" data-ent="${esc(s('hp_hot_water'))}" data-plain="1">—</text>
 <text x="636" y="185" class="lbl" id="tankMax"></text>
</svg></article>
<div class="four" style="margin-top:20px">
 ${this._stat('Karštas vanduo', 'hp_hot_water', 'orange', '', 'd1')}
 ${this._stat('Lauke', 'hp_outdoor', 'blue', '', 'd2')}
 ${this._stat('Vandens srautas', 'hp_flow', 'sage', '', 'd3')}
 ${this._stat('Sistemos slėgis', 'hp_pressure', 'rose', '', 'd4')}
</div>
${this._heatCtl()}
</section>
<section data-tab="stats" ${this._subTab('heating', HT) === 'stats' ? '' : 'hidden'}>
${this._periodBar()}
${this._sumHead()}
<div class="kpis">
 ${this._kpiCard('h_el', 'Suvartota elektros', 'gold', 'd1', 'hp_today')}
 ${this._kpiCard('h_heat', 'Pagaminta šilumos', 'orange', 'd2', 'hp_heat_heating')}
 ${this._kpiCard('h_cop', 'Efektyvumas (COP)', 'sage', 'd3', 'hp_cop_system_month')}
 ${this._kpiCard('h_comp', 'Kompresorius dirbo', 'blue', 'd4', 'hp_compressor_hours')}
 ${this._kpiCard('h_rod', 'Tenas dirbo', 'rose', 'd5', 'hp_rod_hours')}
 ${this._kpiCard('h_out', 'Lauke vidutiniškai', 'blue', 'd6', 'hp_outdoor')}
 ${this._kpiCard('h_dhw', 'Karštas vanduo vidutiniškai', 'orange', 'd1', 'hp_hot_water')}
 ${this._kpiCard('h_sup', 'Tiekimas vidutiniškai', 'gold', 'd2', 'hp_supply')}
</div>
<article class="card chart-card" style="margin-top:20px">${this._edit('slots.hp_heating_today')}<div class="heading"><h2>Elektra ir šiluma</h2><span class="unit" data-bunit="hp"></span></div>
 <div class="legend"><span style="--c:var(--gold)">Elektra šildymui</span><span style="--c:var(--orange)">Elektra karštam vandeniui</span><span style="--c:var(--primary)">Pagaminta šiluma</span></div>
 <div class="chart" data-chart="hpbars"></div></article>
<div class="copgrid">
 <article class="card copcard d1" data-more="${esc(s('hp_cop_system_month'))}">${this._edit('slots.hp_cop_system_month')}
  <div class="label">COP · <span data-plabel="cur">${esc(this._pLabel())}</span></div>
  <svg viewBox="0 0 200 120" class="gauge"><path class="gtrack" d="M20 110 A80 80 0 0 1 180 110"/><path id="copArc" class="garc" d="M20 110 A80 80 0 0 1 180 110" pathLength="100"/><text id="copVal" x="100" y="98" text-anchor="middle" class="gval">—</text></svg>
  <div class="gsub" id="copSub">skaičiuojama…</div></article>
 <article class="card c-orange d2" data-more="${esc(s('hp_thermal'))}">${this._edit('slots.hp_thermal')}
  <div class="label">Šiluminė galia dabar</div>${s('hp_thermal') ? this._bind(s('hp_thermal')) : '<div class="reading">—</div>'}
  <div class="split"><span>Šildymas <b data-ent="${esc(s('hp_thermal_heating'))}" class="val"><b>—</b><small></small></b></span><span>Karštas vanduo <b data-ent="${esc(s('hp_thermal_dhw'))}" class="val"><b>—</b><small></small></b></span></div>
  <div class="spark" data-spark="hp_thermal" data-color="#ffb38a"></div></article>
 <article class="card d3 copt">${this._edit('slots.hp_cop_heating_month')}<div class="heading"><h2>COP pagal laikotarpį</h2>${this._copMenu()}</div>
  <div class="cmp head"><span></span><span>šiandien</span><span>vakar</span><span>šis mėn.</span><span>praėjęs</span></div>
  ${['heating', 'dhw', 'system'].map((k, i) => `<div class="cmp" data-cmp="hp_cop_${k}_month|hp_cop_${k}_last" data-day="hp_cop_${k}_today|hp_cop_${k}_yesterday" data-more="${esc(s('hp_cop_' + k + '_today'))}"><span>${['Šildymas', 'Karštas vanduo', 'Sistema'][i]}</span><span class="d t">—</span><span class="d y">—</span><b class="now">—</b><span class="prev">—</span></div>`).join('')}
  <p class="hint" id="toolMsg" hidden></p>
  <div class="cmp yr"><span>SCOP šiais metais</span><b id="scopYear">—</b><span class="prev" title="Viessmann skaičiuotas sezoninis koeficientas">${(() => { const v = this._num(s('hp_scop')); return Number.isFinite(v) ? 'Viessmann ' + nf(v, 1) : ''; })()}</span></div></article>
</div>
<article class="card chart-card" style="margin-top:20px">${this._edit('slots.hp_hot_water')}<div class="heading"><h2>Temperatūros</h2><span class="unit" data-plabel="cur">${esc(this._pLabel())}</span></div>
 <div class="legend"><span style="--c:var(--orange)">Karštas vanduo</span><span style="--c:var(--gold)">Tiekimas</span><span style="--c:var(--blue)">Lauke</span><span style="--c:#5dd5fb">Kompresorius veikia</span></div>
 <div class="chart tall" data-chart="heat"></div></article>
<article class="card chart-card">${this._edit('slots.hp_thermal')}<div class="heading"><h2>Šiluminė galia</h2><span class="unit" data-plabel="cur">${esc(this._pLabel())}</span></div>
 <div class="legend"><span style="--c:var(--orange)">Šildymas</span><span style="--c:var(--blue)">Karštas vanduo</span><span style="--c:#5dd5fb">Kompresorius veikia</span></div>
 <div class="chart" data-chart="thermal"></div></article>
</section>`;
  }

  _v_ventilation() {
    const s = (k) => this._slot(k);
    return `${this._periodBar()}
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
 <text x="40" y="22" class="lbl">Lauko oras</text><text x="40" y="56" class="big" data-ent="${esc(s('hrv_outdoor'))}" data-plain="1">—</text>
 <text x="760" y="22" class="lbl" text-anchor="end">Iš kambarių</text><text x="760" y="56" class="big" text-anchor="end" data-ent="${esc(s('hrv_exhaust_flow'))}" data-plain="1">—</text>
 <text x="760" y="256" class="lbl" text-anchor="end">Į kambarius</text><text x="760" y="292" class="big" text-anchor="end" id="vSupTxt">—</text>
 <text x="40" y="256" class="lbl">Laukan</text><text x="40" y="292" class="big" id="vExhTxt">—</text>
 <text x="400" y="232" class="lbl" text-anchor="middle" id="vBypass">APĖJIMAS —</text>
 <text x="400" y="22" class="lbl" text-anchor="middle">Atgaunama šilumos</text><text x="400" y="56" class="big" text-anchor="middle" id="vRec">—</text>
</svg></article>
<div class="four" style="margin-top:20px">
 ${this._stat('Tiekiamas srautas', 'hrv_supply_flow', 'gold', '', 'd1')}
 ${this._stat('Šalinamas srautas', 'hrv_exhaust_flow', 'orange', '', 'd2')}
 ${this._stat('Tiekiamo oro drėgmė', 'hrv_supply_hum', 'blue', '', 'd3')}
 ${this._stat('Filtras', 'hrv_filter_days', 'rose', '<span id="filterTxt"></span>', 'd4')}
</div>
${this._ventCtl()}
${this._sumHead()}
<div class="kpis">
 ${this._kpiCard('v_out', 'Lauke vidutiniškai', 'blue', 'd1', 'hrv_outdoor')}
 ${this._kpiCard('v_sup', 'Į kambarius', 'gold', 'd2', 'hrv_supply_temp')}
 ${this._kpiCard('v_exh', 'Laukan išmetama', 'sage', 'd3', 'hrv_exhaust_temp')}
 ${this._kpiCard('v_eff', 'Šilumos atgavimas', 'orange', 'd4', 'hrv_supply_temp')}
 ${this._kpiCard('v_rec', 'Atgauta šilumos', 'orange', 'd5', 'hrv_supply_flow')}
 ${this._kpiCard('v_flow', 'Vidutinis srautas', 'gold', 'd6', 'hrv_supply_flow')}
 ${this._kpiCard('v_hum', 'Tiekiamo oro drėgmė', 'blue', 'd1', 'hrv_supply_hum')}
</div>
<p class="hint" id="vHint" hidden></p>
<div class="lower-grid">
 <article class="card chart-card">${this._edit('slots.hrv_supply_temp')}<div class="heading"><h2>Temperatūros</h2><span class="unit" data-plabel="cur">${esc(this._pLabel())}</span></div>
  <div class="legend"><span style="--c:var(--gold)">Į kambarius</span><span style="--c:var(--blue)">Lauko oras</span><span style="--c:#88d1ec">Laukan</span></div>
  <div class="chart" data-chart="vent"></div></article>
 <article class="card"><h2>Ventiliatoriai</h2>
  <div class="row"><span>Tiekimo ventiliatorius</span><b data-ent="${esc(s('hrv_supply_rpm'))}" class="val"><b>—</b><small></small></b></div>
  <div class="row"><span>Šalinimo ventiliatorius</span><b data-ent="${esc(s('hrv_exhaust_rpm'))}" class="val"><b>—</b><small></small></b></div>
  <div class="row"><span>Išmetamo oro drėgmė</span><b data-ent="${esc(s('hrv_exhaust_hum'))}" class="val"><b>—</b><small></small></b></div>
  ${s('hrv_boost') ? `<div class="row"><span>Intensyvus vėdinimas</span><button class="chip" data-toggle="${esc(s('hrv_boost'))}" id="boostChip"><i></i><span>—</span></button></div>` : ''}
 </article>
</div>`;
  }

  _v_rooms() {
    const rooms = this.config.rooms.map((r, i) => {
      const chips = (r.lights || []).map((l) => `<button class="chip" data-toggle="${esc(ents(l).join(','))}" data-light="${esc(ents(l).join(','))}"><i></i><span>${esc(this._lightName(l, r.name))}</span>${ents(l).length > 1 ? `<small style="color:var(--muted)">×${ents(l).length}</small>` : ''}</button>`).join('');
      const sws = (r.switches || []).map((x) => `<button class="chip sw" data-toggle="${esc(x)}" data-light="${esc(x)}"><i></i><span>${esc(this._short(x, r.name))}</span></button>`).join('');
      const extras = (r.extras || []).filter((x) => !(r.switches || []).includes(x)).map((x) => `<button class="chip extra" data-more="${esc(x)}" data-extra="${esc(x)}"><span>${esc(this._short(x, r.name))}</span><small style="color:var(--muted)" data-xs="${esc(x)}"></small></button>`).join('');
      return `<article class="card room d${(i % 6) + 1}">${this._edit('rooms')}<h2>${esc(r.name)}</h2>
 <div class="meta"><span>Šviesos <b data-roomcount="${i}">—</b></span><span>Galia <b data-roompower="${i}">—</b></span>${r.temperature ? `<span>Temp. <b data-ent="${esc(r.temperature)}" class="val"><b>—</b><small></small></b></span>` : ''}${r.humidity ? `<span>Drėgmė <b data-ent="${esc(r.humidity)}" class="val"><b>—</b><small></small></b></span>` : ''}${r.motion ? `<span data-motion="${esc(r.motion)}">Judesys <b>—</b></span>` : ''}</div>
 ${r.group && this._st(r.group) ? `<div class="rslider" data-rslider="${esc(r.group)}" role="slider" aria-label="${esc(r.name)} ryškumas" tabindex="0"><i class="rfill"></i><span>${this._ic('mdi:brightness-6', '☼')} Ryškumas</span><b>—</b></div>` : ''}
 ${this._sceneRow(r)}
 <div class="chips">${chips || '<span class="note" style="margin:0">Šviesų nepriskirta.</span>'}${sws}${extras}</div>
 <div class="room-foot"><span></span>${(r.lights || []).length ? `<button class="icon-btn" data-roomoff="${i}" title="Išjungti visas šviesas">⏻</button>` : ''}</div></article>`;
    }).join('');
    return `<div class="rooms">${rooms}</div>`;
  }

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
  }

  _sceneLabel(id) {
    const n = this._hass.states[id]?.attributes.friendly_name || id;
    return n.includes(' - ') || n.includes(' – ') ? n.split(/ [-–] /).slice(1).join(' – ') : n;
  }

  _sceneRow(r) {
    const sc = this._roomScenes(r);
    if (!sc.length) return '';
    return `<div class="scenes" data-scenes="${esc(sc.join(','))}">${sc.map((id) => `<button class="scn" data-scene="${esc(id)}">${esc(this._sceneLabel(id))}</button>`).join('')}</div>`;
  }

  /** The scene of a group that was activated last (and within 12 h) is shown as current. */
  _refreshScenes(root) {
    root.querySelectorAll('[data-scenes]').forEach((row) => {
      let best = null, bt = 0;
      for (const id of row.dataset.scenes.split(',')) { const t = Date.parse(this._hass.states[id]?.state); if (t > bt) { bt = t; best = id; } }
      if (Date.now() - bt > 12 * 3600e3) best = null;
      row.querySelectorAll('[data-scene]').forEach((b) => b.classList.toggle('on', b.dataset.scene === best));
    });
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
<article class="card chart-card"><div class="heading"><h2>Sensoriaus istorija</h2>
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
 <div class="field" style="margin-top:12px"><span>Jungikliai (bakstelėjus įjungia/išjungia, pvz. grindinis šildymas)</span>${list(`rooms.${i}.switches`, ['light', 'switch'])}</div>
 <div class="grid2">${field(`rooms.${i}.group`, 'Kambario šviesų grupė (ryškumo slankikliui)', ['light'])}${field(`rooms.${i}.temperature`, 'Temperatūra', ['sensor'])}${field(`rooms.${i}.humidity`, 'Drėgmė', ['sensor'])}${field(`rooms.${i}.motion`, 'Judesio daviklis', ['binary_sensor'])}</div>
 <div class="field" style="margin-top:12px"><span>Kiti įrenginiai (bakstelėjus atsidaro informacija)</span>${list(`rooms.${i}.extras`, ['any'])}</div>
</div>`).join('');
    const tiles = (d.tiles || []).map((t, i) => `<div class="tilerow"><input data-path="tiles.${i}.label" value="${esc(t.label)}" placeholder="Pavadinimas"><input data-path="tiles.${i}.entity" list="dl-any" value="${esc(t.entity)}"><select data-path="tiles.${i}.color">${Object.keys(COLORS).map((c) => `<option ${t.color === c ? 'selected' : ''}>${c}</option>`).join('')}</select><button data-del="tiles" data-i="${i}">Šalinti</button></div>`).join('');
    return `
${this._datalists()}
<div class="form">
<article class="card"><div class="eyebrow">BENDRA</div><h2>Antraštė</h2><div class="fields">
 <label class="field"><span>Pavadinimas</span><input data-path="title" value="${esc(d.title)}"></label>
 <label class="field"><span>Paantraštė</span><input data-path="subtitle" value="${esc(d.subtitle)}"></label></div></article>
${sections}
<article class="card" data-field="rooms"><div class="eyebrow">KAMBARIAI</div><h2>Kas kuriame kambaryje</h2>
 <p style="font-size:13px">Gali sugeneruoti kambarius iš Home Assistant zonų (Areas) – šviesos, temperatūra, drėgmė ir judesys bus priskirti automatiškai. Esami kambariai bus pakeisti.</p>
 <div class="actions"><button id="fromAreas">↻ Sugeneruoti iš HA zonų</button><button data-new="rooms">+ Naujas kambarys</button></div>
 ${rooms}</article>
<article class="card" data-field="tiles"><div class="eyebrow">PAPILDOMOS PLYTELĖS</div><h2>Bet kas, ką nori matyti apžvalgoje</h2>
 ${tiles}<button data-new="tiles" style="margin-top:12px;font-size:11px">+ Plytelė</button></article>
<article class="card" data-field="alerts"><div class="eyebrow">PRANEŠIMAI</div><h2>Kada rodyti pranešimą</h2>
 <p style="font-size:13px">Pranešimas rodomas, kai objekto būsena atitinka sąlygą. Antrinėje eilutėje galima naudoti {state}, {sensor.x}, {time:sensor.x}.</p>
 ${(d.alerts || []).map((a, i) => `<div class="tilerow alertrow"><input data-path="alerts.${i}.entity" list="dl-any" value="${esc(a.entity)}" placeholder="objektas"><select data-path="alerts.${i}.op">${[['=', 'lygu'], ['!=', 'nelygu'], ['>', 'daugiau nei'], ['<', 'mažiau nei']].map(([v, l]) => `<option value="${v}" ${a.op === v ? 'selected' : ''}>${l}</option>`).join('')}</select><input data-path="alerts.${i}.value" value="${esc(a.value)}" placeholder="reikšmė"><input data-path="alerts.${i}.title" value="${esc(a.title)}" placeholder="Pavadinimas"><input data-path="alerts.${i}.sub" value="${esc(a.sub || '')}" placeholder="Antrinė eilutė"><select data-path="alerts.${i}.level">${[['info', 'informacija'], ['warn', 'dėmesio'], ['bad', 'svarbu']].map(([v, l]) => `<option value="${v}" ${(a.level || 'info') === v ? 'selected' : ''}>${l}</option>`).join('')}</select><button data-del="alerts" data-i="${i}">Šalinti</button></div>`).join('')}
 <div class="actions" style="margin-top:12px"><button data-new="alerts">+ Pranešimas</button><label class="chip" style="cursor:pointer"><input type="checkbox" id="builtinAlerts" ${d.alerts_builtin !== false ? 'checked' : ''} style="width:auto"> Automatiniai (signalizacija, žmogus kameroje, atnaujinimai, atsarginės kopijos)</label></div></article>
<article class="card" data-field="actions"><div class="eyebrow">GREITI VEIKSMAI</div><h2>Mygtukai apžvalgoje</h2>
 ${(d.actions || []).map((a, i) => `<div class="tilerow"><input data-path="actions.${i}.label" value="${esc(a.label)}" placeholder="Pavadinimas"><input data-path="actions.${i}.entity" list="dl-any" value="${esc(a.entity)}" placeholder="objektas"><input data-path="actions.${i}.icon" value="${esc(a.icon || '')}" placeholder="mdi:…"><button data-del="actions" data-i="${i}">Šalinti</button></div>`).join('')}
 <button data-new="actions" style="margin-top:12px;font-size:11px">+ Veiksmas</button></article>
<article class="card"><div class="eyebrow">ATSARGINĖ KOPIJA</div><h2>Eksportas ir atkūrimas</h2>
 <div class="actions"><button id="exportBtn">Eksportuoti JSON</button><label class="button" style="font-size:11px;padding:7px 10px">Importuoti JSON<input type="file" id="importBtn" accept=".json" hidden></label><button id="resetBtn">Atkurti numatytuosius</button></div></article>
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
      d[k].push(k === 'rooms' ? { name: 'Naujas kambarys', group: '', lights: [], switches: [], power: [], temperature: '', humidity: '', motion: '', extras: [] } : k === 'pv' ? { label: 'Styga', entity: '' } : k === 'alerts' ? { entity: '', op: '=', value: 'on', title: '', icon: 'mdi:bell-outline', level: 'info' } : k === 'actions' ? { label: '', entity: '', icon: 'mdi:gesture-tap' } : { label: '', entity: '', color: 'sage' });
      rerender();
    });
    root.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; [d.rooms[i - 1], d.rooms[i]] = [d.rooms[i], d.rooms[i - 1]]; rerender(); });
    root.querySelectorAll('[data-down]').forEach((b) => b.onclick = () => { const i = +b.dataset.down; [d.rooms[i + 1], d.rooms[i]] = [d.rooms[i], d.rooms[i + 1]]; rerender(); });
    root.getElementById('fromAreas').onclick = () => {
      const rooms = this._roomsFromAreas();
      if (!rooms.length) { msg('Nepavyko nuskaityti zonų (reikia naujesnės HA versijos).'); return; }
      d.rooms = rooms; rerender();
    };
    const bi = root.getElementById('builtinAlerts');
    if (bi) bi.onchange = () => { d.alerts_builtin = bi.checked; msg('Yra neišsaugotų pakeitimų.'); };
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
    root.querySelectorAll('[data-calc]').forEach((el) => { if (el.dataset.fb) return; const [v, u] = calcs[el.dataset.calc] || [NaN, '']; if (Number.isFinite(v)) this._tween(el, v, u, false); else this._setText(el, '—', false); });
    const set = (id, t) => { const el = root.getElementById(id); if (el) el.textContent = t; };
    const fv = (v, u) => { const f = fmtVal(v, u); return f.n + (f.u ? ' ' + f.u : ''); };

    if (this._view === 'overview') this._refreshOverview(c, set, fv);
    if (this._view === 'heating') this._refreshHeating(set);
    if (this._view === 'ventilation') this._refreshVent(set);
    if (this._view === 'labs') this._refreshLabs();
    if (this._view === 'security') this._refreshSecurity();
    this._refreshControls();
    this._renderNotes();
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
    this._refreshScenes(root);
    root.querySelectorAll('[data-roomcount]').forEach((el) => { const r = this.config.rooms[+el.dataset.roomcount]; el.textContent = `${c.roomOn[+el.dataset.roomcount]}/${(r.lights || []).length}`; });
    root.querySelectorAll('[data-roompower]').forEach((el) => {
      const r = this.config.rooms[+el.dataset.roompower];
      const ws = (r.power || []).map((p) => this._watts(p)).filter(Number.isFinite);
      el.textContent = ws.length ? fv(ws.reduce((a, b) => a + b, 0), 'W') : '—';
    });
    root.querySelectorAll('[data-motion]').forEach((el) => { const on = this._on(el.dataset.motion); el.classList.toggle('motion', on); el.querySelector('b').textContent = on ? 'aptiktas' : 'nėra'; });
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
    root.getElementById('pvGlow').setAttribute('opacity', solar > 20 ? (iso ? 1 : (0.18 + 0.6 * ratio).toFixed(2)) : 0);
    if (iso) root.querySelectorAll('[data-pvs]').forEach((pg) => { const st = (this.config.pv || [])[+pg.dataset.pvs]; const w = st ? this._watts(st.entity) : solar / 2; pg.setAttribute('opacity', Number.isFinite(w) && w > 10 ? (0.12 + 0.7 * Math.min(1, w / 2500)).toFixed(2) : 0); });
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
    const wxt = wx ? (WEATHER_LT[wx] || wx) : '';
    set('tLine', [Number.isFinite(ot) ? `Lauke ${nf(ot, 1)} °C${wxt ? ', ' + wxt : ''}` : wxt ? wxt.charAt(0).toUpperCase() + wxt.slice(1) : null, c.lightsOn ? `dega ${c.lightsOn} ${pl(c.lightsOn, 'šviesa', 'šviesos', 'šviesų')}` : 'šviesos išjungtos'].filter(Boolean).join(', '));
    // caption
    let big = 'Kas vyksta namuose?';
    if (Number.isFinite(c.home) && c.home > 0 && solar > 20) { const pct = Math.min(100, Math.round(solar / c.home * 100)); big = pct >= 100 ? 'Namai veikia saulės energija.' : `Saulė padengia ${pct} % namų poreikio.`; }
    else if (solar > 20) big = `Elektrinė gamina ${fv(solar, 'W')}.`;
    else if (c.lightsOn) big = `Dega ${c.lightsOn} ${pl(c.lightsOn, 'šviesa', 'šviesos', 'šviesų')}, ${fv(c.lightW, 'W')}.`;
    else if (night) big = 'Namuose ramu, visos šviesos išjungtos.';
    else if (this._on(this._slot('hp_compressor'))) big = 'Šilumos siurblys šildo namus.';
    set('capBig', big);
    // notes
    const th = this._watts(this._slot('hp_thermal')), copm = Number.isFinite(this._cop('hp_cop_system_today')) ? this._cop('hp_cop_system_today') : this._cop('hp_cop_system_month');
    set('hpNote', [comp ? 'Veikia ●' : 'Stovi ○', Number.isFinite(th) && th > 0 ? `${fv(th, 'W')} šilumos` : null, Number.isFinite(copm) ? `COP ${nf(copm, 1)}` : null].filter(Boolean).join(' · '));
    const gl = root.getElementById('gridLabel');
    if (gl && !gl.dataset.fb) gl.textContent = Number.isFinite(c.grid) && c.grid < 0 ? 'Tinklas / eksportas' : 'Tinklas / importas';
    set('lightsOn', `${c.lightsOn} iš ${c.lightsTotal}`);
    root.querySelectorAll('[data-plabel=prev]').forEach((el) => { el.textContent = 'lyginant su: ' + PREV[this._period]; });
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
    set('hCompTxt', 'Kompresorius ' + (comp ? 'veikia' : 'stovi'));
    const t = this._num(this._slot('hp_hot_water')), mx = this._num(this._slot('hp_hot_water_max')) || 60;
    const fill = root.getElementById('tankFill');
    if (fill && Number.isFinite(t)) { const h = Math.max(2, Math.min(56, ((t - 10) / (mx - 10)) * 56)); fill.setAttribute('height', h); fill.setAttribute('y', 183 - h); }
    set('tankMax', Number.isFinite(mx) ? `iki ${nf(mx, 0)} °C` : '');
    const sup = this._num(this._slot('hp_supply')), ret = this._num(this._slot('hp_return'));
    set('hDelta', Number.isFinite(sup) && Number.isFinite(ret) ? `ΔT ${nf(sup - ret, 1)} K` : '');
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
      const inf = this._copStat?.info || {};
      row.querySelectorAll('.t,.y,.now,.prev').forEach((el, i) => { const k = (i < 2 ? row.dataset.day.split('|')[i] : row.dataset.cmp.split('|')[i - 2]); const sv = this._num(this._slot(k)), o = inf[k]; el.title = sv >= 1 && sv <= 7 ? 'iš vitocal_cop paketo' : o ? (Number.isFinite(this._copStat.v[k]) ? `šiluma ${nf(o.H, 1)} kWh ÷ elektra ${nf(o.E, 1)} kWh` : 'per mažai elektros duomenų – ViCare juos pateikia vėluodamas') : ''; });
      row.classList.toggle('up', Number.isFinite(a) && Number.isFinite(b) && a > b + 0.05);
      row.classList.toggle('down', Number.isFinite(a) && Number.isFinite(b) && a < b - 0.05);
    });
    const sy = this._cop('hp_scop_year'); set('scopYear', Number.isFinite(sy) ? nf(sy, 1) : '—');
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
    set('vBypass', 'Apėjimas ' + String(this._text(this._slot('hrv_bypass'))).toLowerCase());
    const to = this._num(this._slot('hrv_outdoor')), ts = this._num(this._slot('hrv_supply_temp')), te = this._num(this._slot('hrv_exhaust_temp'));
    const rec = 0.335 * sf * (ts - to), den = ts + te - 2 * to;
    set('vRec', Number.isFinite(rec) && rec > 0 ? `≈ ${fmtS(rec, 'W')}${den > 3 ? ' · ' + nf(Math.min(99, ((ts - to) / den) * 100), 0) + ' %' : ''}` : '—');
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

  /* ------------------------------------------------------------- periods */
  get _period() {
    if (!this.__period) { try { this.__period = localStorage.getItem('observatorija-period') || 'today'; } catch { this.__period = 'today'; } }
    return this.__period;
  }
  set _period(v) { this.__period = v; try { localStorage.setItem('observatorija-period', v); } catch { /* private mode */ } }
  _P() { return periodRange(this._period); }
  _pLabel(k = this._period) { return (PERIODS.find((x) => x[0] === k) || PERIODS[0])[1]; }
  /** Sub-pages inside one view. The chosen tab is remembered per view. */
  _subTab(view, keys) {
    this._sub ||= (() => { try { return JSON.parse(localStorage.getItem('obs-sub') || '{}'); } catch { return {}; } })();
    return keys.includes(this._sub[view]) ? this._sub[view] : keys[0];
  }
  _tabs(view, list) {
    const cur = this._subTab(view, list.map((t) => t[0]));
    return `<div class="vtabs" role="tablist" data-tabs="${view}">${list.map(([k, l, id]) => `<button role="tab" data-t="${k}" ${id ? `id="${id}"` : ''} aria-selected="${k === cur}">${l}</button>`).join('')}<i class="vtbar"></i></div>`;
  }
  _sec(view, k, keys, html) { return `<section data-tab="${k}" ${this._subTab(view, keys) === k ? '' : 'hidden'}>${html}</section>`; }
  _placeTabBar(bar) {
    const b = bar.querySelector('[aria-selected="true"]'), i = bar.querySelector('.vtbar');
    if (b && i) { i.style.width = b.offsetWidth + 'px'; i.style.transform = `translateX(${b.offsetLeft}px)`; }
  }
  _wireTabs() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-tabs]').forEach((bar) => {
      const view = bar.dataset.tabs;
      requestAnimationFrame(() => { bar.classList.add('noanim'); this._placeTabBar(bar); requestAnimationFrame(() => bar.classList.remove('noanim')); });
      bar.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {
        if (b.getAttribute('aria-selected') === 'true') return;
        bar.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-selected', x === b));
        this._placeTabBar(bar);
        this._sub[view] = b.dataset.t; try { localStorage.setItem('obs-sub', JSON.stringify(this._sub)); } catch { /* private mode */ }
        // switching tabs is frequent: the content swaps instantly, only the indicator moves
        root.querySelectorAll('#view section[data-tab]').forEach((sec) => { sec.hidden = sec.dataset.tab !== b.dataset.t; });
        this._toTop();
        this._wirePeriod(); this._drawCharts(false); this._fillPeriod();
        if (view === 'labs') this._refreshLabs?.();
      });
    });
  }

  _periodBar() {
    return `<div class="pbar" role="tablist" aria-label="Laikotarpis"><i class="pill"></i>${PERIODS.map(([k, l]) => `<button role="tab" data-period="${k}" aria-pressed="${k === this._period}">${l}</button>`).join('')}</div>`;
  }
  _sumHead() {
    return `<div class="sumhead"><h2>Suvestinė · <span data-plabel="cur">${esc(this._pLabel())}</span></h2><span data-plabel="prev">lyginant su: ${esc(PREV[this._period])}</span></div>`;
  }
  _kpiCard(key, label, color = 'sage', d = '', slotKey = '') {
    const id = slotKey ? this._slot(slotKey) : '';
    return `<article class="card kpi c-${color} ${d} loading" data-kpi="${key}" ${id ? `data-more="${esc(id)}"` : ''}>${slotKey ? this._edit('slots.' + slotKey) : ''}<div class="label">${esc(label)}</div><div class="kv"><b>—</b><small></small></div><div class="ks"></div></article>`;
  }
  _sumRow(key, label, color = 'sage') {
    return `<div class="row sumrow" data-kpi="${key}" style="--c:var(--${color === 'sage' ? 'primary' : color})"><span>${esc(label)}</span><span class="rv"><span class="ks"></span><b class="kv val"><b>—</b><small></small></b></span></div>`;
  }
  _wirePeriod() {
    const bar = this.shadowRoot.querySelector('.pbar');
    if (!bar) return;
    const place = () => {
      const b = bar.querySelector('[aria-pressed=true]'), pill = bar.querySelector('.pill');
      if (b && pill) { pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px'; }
    };
    requestAnimationFrame(place);
    setTimeout(place, 400);
    bar.querySelectorAll('[data-period]').forEach((b) => b.onclick = () => {
      if (b.dataset.period === this._period) return;
      this._period = b.dataset.period;
      bar.querySelectorAll('[data-period]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      place();
      bar.scrollTo?.({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
      this._onPeriod();
    });
  }
  _onPeriod() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-plabel]').forEach((el) => { el.textContent = el.dataset.plabel === 'prev' ? 'lyginant su: ' + PREV[this._period] : this._pLabel(); });
    root.querySelectorAll('[data-pshow]').forEach((el) => { el.hidden = !el.dataset.pshow.split(' ').includes(this._period); });
    root.querySelectorAll('[data-kpi]').forEach((el) => el.classList.add('loading'));
    this._drawCharts(false);
    this._fillPeriod();
  }

  /**
   * Statistics for a window, aggregated per bucket. Sensors with a state_class come from the recorder's
   * long-term statistics (kept forever); the rest fall back to the state history (kept ~10 days).
   * → { [id]: { src, from, change, mean, min, max, rows: [[t, mean]], b: Map(bucket → {change, mean}) } }
   */
  async _pfetch(ids, s0, e0, bucket) {
    ids = [...new Set(ids.filter((id) => id && (this._st(id) || id.includes(':'))))];
    const out = {};
    if (!ids.length || e0 <= s0) return out;
    const gran = granOf(s0, e0);
    const key = [ids.join(','), s0, e0, gran, bucket].join('|');
    const hit = this._pCache.get(key);
    const ttl = e0 > Date.now() - 120e3 ? 240e3 : 6 * 3600e3;
    if (hit && Date.now() - hit.t < ttl) return hit.d;
    let st = {};
    try {
      st = await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(s0).toISOString(), end_time: new Date(e0).toISOString(), statistic_ids: ids, period: gran, types: ['change', 'mean', 'min', 'max'] });
    } catch (e) { st = {}; }
    // imported (external) statistics such as ESO have hourly rows only – no 5-minute table
    if (gran === '5minute') {
      const empty = ids.filter((id) => !(st[id] || []).some((r) => Number.isFinite(r.change) || Number.isFinite(r.mean)));
      if (empty.length) {
        try {
          const h = await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(s0).toISOString(), end_time: new Date(e0).toISOString(), statistic_ids: empty, period: 'hour', types: ['change', 'mean', 'min', 'max'] });
          for (const id of empty) if (h[id]?.length) st[id] = h[id];
        } catch { /* keep what we have */ }
      }
    }
    const miss = [];
    for (const id of ids.filter((x) => !x.includes(':') || st[x])) {
      // energy counters glitch: a meter reset shows up as a negative step, a re-added sensor as its whole lifetime
      // in one row (e.g. inverter 24 206 kWh in January). Drop rows that a house cannot physically produce.
      const unit = id.includes(':') ? 'kWh' : this._st(id)?.attributes?.unit_of_measurement || '';
      const perH = { Wh: 40000, kWh: 40, MWh: 0.04 }[unit];
      const rows = (st[id] || []).map((r) => {
        const t = typeof r.start === 'number' ? r.start : Date.parse(r.start), en = typeof r.end === 'number' ? r.end : Date.parse(r.end);
        const h = Math.max(1, ((Number.isFinite(en) ? en : t + 3600e3) - t) / 3600e3);
        const bad = Number.isFinite(r.change) && (r.change < -1e-6 || (perH && r.change > perH * h));
        return { ...r, t, change: bad ? NaN : r.change, bad };
      }).filter((r) => r.t >= s0 - 1 && r.t < e0);
      const hasData = rows.some((r) => Number.isFinite(r.change) || Number.isFinite(r.mean));
      if (!hasData) { if (this._st(id)) miss.push(id); continue; }
      const o = { src: 'stats', glitch: rows.filter((r) => r.bad).length, from: rows[0].t, change: NaN, mean: NaN, min: NaN, max: NaN, rows: [], b: new Map() };
      let ch = 0, nc = 0, ms = 0, nm = 0, lo = Infinity, hi = -Infinity;
      for (const r of rows) {
        const k = bucketStart(r.t, bucket);
        const b = o.b.get(k) || { change: 0, nc: 0, ms: 0, nm: 0 };
        if (Number.isFinite(r.change)) { ch += r.change; nc++; b.change += r.change; b.nc++; const en = typeof r.end === 'number' ? r.end : Date.parse(r.end); o.last = Math.max(o.last || 0, Number.isFinite(en) ? en : r.t); }
        if (Number.isFinite(r.mean)) { ms += r.mean; nm++; b.ms += r.mean; b.nm++; o.rows.push([r.t, r.mean]); }
        if (Number.isFinite(r.min)) lo = Math.min(lo, r.min);
        if (Number.isFinite(r.max)) hi = Math.max(hi, r.max);
        o.b.set(k, b);
      }
      if (nc) o.change = ch;
      if (nm) o.mean = ms / nm;
      if (lo !== Infinity) o.min = lo;
      if (hi !== -Infinity) o.max = hi;
      for (const b of o.b.values()) { b.mean = b.nm ? b.ms / b.nm : NaN; if (!b.nc) b.change = NaN; }
      out[id] = o;
    }
    if (miss.length && s0 > Date.now() - 400 * 864e5) {
      let hist = {};
      try { hist = await this._historyRange(miss, s0, e0); } catch { hist = {}; }
      for (const id of miss) {
        const pts = (hist[id] || []).map(([t, v]) => [t, parseFloat(v)]).filter(([, v]) => Number.isFinite(v));
        if (!pts.length) continue;
        const o = { src: 'history', from: Math.max(pts[0][0], s0), change: 0, mean: NaN, min: Infinity, max: -Infinity, rows: pts, b: new Map() };
        let wsum = 0, wt = 0;
        for (let i = 0; i < pts.length; i++) {
          const [t, v] = pts[i];
          const a = Math.max(t, s0), z = i + 1 < pts.length ? Math.min(pts[i + 1][0], e0) : Math.min(Date.now(), e0);
          const dt = Math.max(0, z - a);
          wsum += v * dt; wt += dt;
          o.min = Math.min(o.min, v); o.max = Math.max(o.max, v);
          const k = bucketStart(a, bucket);
          const b = o.b.get(k) || { change: 0, nc: 0, ws: 0, wt: 0 };
          b.ws += v * dt; b.wt += dt;
          if (i && v > pts[i - 1][1]) { o.change += v - pts[i - 1][1]; b.change += v - pts[i - 1][1]; b.nc++; }
          o.b.set(k, b);
        }
        o.mean = wt ? wsum / wt : NaN;
        for (const b of o.b.values()) b.mean = b.wt ? b.ws / b.wt : NaN;
        out[id] = o;
      }
    }
    this._pCache.set(key, { t: Date.now(), d: out });
    return out;
  }

  async _two(ids, P) {
    const [cur, prev] = await Promise.all([this._pfetch(ids, P.s, P.e, P.bucket), this._pfetch(ids, P.ps, P.pe, P.bucket)]);
    return { cur, prev };
  }

  /** Change of a counter over the period; for "today" a live daily counter wins (no 5-minute lag). */
  _chg(o, id, P, liveSlot) {
    if (P && P.k === 'today' && liveSlot) { const v = this._num(this._slot(liveSlot)); if (Number.isFinite(v)) return v; }
    return o?.[id]?.change ?? NaN;
  }

  _covNote(o, P) {
    if (!o || o.from <= P.s + 3600e3) return '';
    return 'duomenys nuo ' + (P.e - P.s > 2 * 864e5 ? ltD(o.from) : hhmm(new Date(o.from)));
  }

  _setKpi(key, v, unit, prev, opts = {}) {
    const el = this.shadowRoot.querySelector(`[data-kpi="${key}"]`);
    if (!el) return;
    el.classList.remove('loading');
    const kv = el.querySelector('.kv'), ks = el.querySelector('.ks');
    if (Number.isFinite(v)) this._tween(kv, v, unit, false); else this._setText(kv, '—', false);
    let chip = '';
    if (Number.isFinite(v) && Number.isFinite(prev) && opts.delta !== false) {
      const title = esc(PREV[this._period] + ': ' + fmtS(prev, unit));
      if (opts.diff) {
        const d = v - prev, dir = Math.abs(d) < 0.15 ? 0 : d > 0 ? 1 : -1;
        chip = `<span class="dchip" title="${title}">${dir > 0 ? '▲' : dir < 0 ? '▼' : '▶'} ${nf(Math.abs(d), 1)} ${esc(unit)}</span>`;
      } else if (Math.abs(prev) > 1e-9) {
        const pct = ((v - prev) / Math.abs(prev)) * 100, dir = Math.abs(pct) < 2 ? 0 : pct > 0 ? 1 : -1;
        const cls = !opts.better || !dir ? '' : (dir > 0) === (opts.better === 'up') ? 'good' : 'bad';
        chip = `<span class="dchip ${cls}" title="${title}">${dir > 0 ? '▲' : dir < 0 ? '▼' : '▶'} ${Math.abs(pct) >= 999 ? '>999' : nf(Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)} %</span>`;
      }
    }
    if (ks) ks.innerHTML = chip + (opts.sub ? `<span>${esc(opts.sub)}</span>` : '');
  }

  /** COP for the period; for today/yesterday ViCare's electricity counters lag, so use the month while they are implausible. */
  _copShown(P, kind, heat, el) {
    const v = this._copFor(P, kind, heat, el);
    if (Number.isFinite(v) || !['today', 'yesterday', 'week'].includes(P.k)) return { v, fb: false };
    const m = this._cop(`hp_cop_${kind}_month`);
    return { v: m, fb: Number.isFinite(m) };
  }
  _copFor(P, kind, heat, el) {
    const key = { today: 'today', yesterday: 'yesterday', month: 'month', last_month: 'last' }[P.k];
    let v = key ? this._cop(`hp_cop_${kind}_${key}`) : NaN;
    if (!Number.isFinite(v) && P.k === 'year' && kind === 'system') v = this._cop('hp_scop_year');
    if (!Number.isFinite(v) && heat > 0 && el > 0.3) { const c = heat / el; if (c > 0.5 && c < 9) v = c; }
    return v;
  }

  async _fillPeriod() {
    const v = this._view;
    if (!['overview', 'heating', 'ventilation', 'energy'].includes(v)) return;
    const P = this._P();
    const tok = this._ptok = (this._ptok || 0) + 1;
    try {
      if (v === 'overview') await this._fillOverview(P, tok);
      if (v === 'heating') await this._fillHeating(P, tok);
      if (v === 'ventilation') await this._fillVent(P, tok);
      if (v === 'energy') await this._fillEnergy(P, tok);
    } catch (e) { console.warn('[observatorija] laikotarpis', e); }
  }

  async _fillOverview(P, tok) {
    const s = (k) => this._slot(k);
    const solarId = s('solar_energy') || s('solar_today');
    const pr = await this._energyPrefs().catch(() => null), E = pr ? this._energyIds(pr) : null;
    const ids = [solarId, s('hp_today'), s('hp_heat_heating'), s('hp_heat_dhw'), s('outdoor_temp'), ...(E ? [...E.gin, ...E.gout, ...E.solar] : [])];
    const { cur, prev } = await this._two(ids, P);
    if (tok !== this._ptok) return;
    // no live grid meter: the two power tiles show the period's energy from the Energy dashboard (ESO) instead of “—”
    if (E && E.gin.length && !Number.isFinite(this._num(s('grid_power'))) && !Number.isFinite(this._num(s('home_power')))) {
      const root = this.shadowRoot, sum = (o, l) => { const v = l.map((id) => o[id]?.change).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) : NaN; };
      const G = sum(cur, E.gin), X = sum(cur, E.gout), S = sum(cur, E.solar), Gp = sum(prev, E.gin);
      const home = Number.isFinite(G) ? G + Math.max(0, (Number.isFinite(S) ? S : 0) - (Number.isFinite(X) ? X : 0)) : NaN;
      const lastG = Math.max(0, ...E.gin.map((id) => cur[id]?.last || 0));
      const lag = P.e > Date.now() - 3600e3 && lastG && lastG < Date.now() - 3 * 3600e3 ? ` · ESO iki ${hhmm(new Date(lastG))}` : '';
      const put = (calc, v, note, noteId) => {
        const el = root.querySelector(`[data-calc="${calc}"]`); if (!el) return;
        el.dataset.fb = '1';
        if (Number.isFinite(v)) this._tween(el, v, 'kWh', false); else this._setText(el, '—', false);
        const n = root.getElementById(noteId); if (n) n.textContent = note;
        const sp = el.closest('.card')?.querySelector('.spark'); if (sp) sp.hidden = true;
      };
      put('home', home, this._pLabel() + lag, 'homeNote');
      put('gridAbs', G, (Number.isFinite(X) ? `atiduota ${nf(X, 1)} kWh` : this._pLabel()) + lag, 'gridNote');
      // a split bar where the spark would be: where the energy came from / went
      const mix = (calc, parts) => {
        const card = root.querySelector(`[data-calc="${calc}"]`)?.closest('.card'); if (!card) return;
        let m = card.querySelector('.mix'); if (!m) { m = document.createElement('div'); m.className = 'mix'; card.append(m); }
        const tot = parts.reduce((x, [, v]) => x + (v > 0 ? v : 0), 0);
        m.innerHTML = tot > 0 ? `<div class="mixbar">${parts.map(([, v, c]) => (v > 0 ? `<i style="flex:${v};background:${c}"></i>` : '')).join('')}</div><div class="mixl">${parts.map(([l, v, c]) => `<span style="--c:${c}">${l} ${nf((Math.max(0, v || 0) / tot) * 100, 0)} %</span>`).join('')}</div>` : '';
      };
      const sh = Math.max(0, (Number.isFinite(S) ? S : 0) - (Number.isFinite(X) ? X : 0));
      mix('home', [['saulė', sh, 'var(--gold)'], ['tinklas', G, 'var(--blue)']]);
      mix('gridAbs', [['paimta', G, 'var(--blue)'], ['atiduota', X, '#c9a7ff']]);
      const gl = root.getElementById('gridLabel'); if (gl) { gl.dataset.fb = '1'; gl.textContent = 'Iš tinklo'; }
      const ge = root.querySelector('[data-calc="gridAbs"]')?.closest('.card'); if (ge && Number.isFinite(G) && Number.isFinite(Gp) && Gp > 0) ge.querySelector('.reading')?.setAttribute('title', `${PREV[this._period]}: ${nf(Gp, 1)} kWh`);
    }
    const add = (a, b) => (Number.isFinite(a) || Number.isFinite(b) ? (Number.isFinite(a) ? a : 0) + (Number.isFinite(b) ? b : 0) : NaN);
    let solar = this._chg(cur, solarId, P);
    if (P.k === 'today') { const l = this._num(s('solar_today')); if (Number.isFinite(l)) solar = l; }
    const hp = this._chg(cur, s('hp_today'), P, 'hp_today'), hpP = prev[s('hp_today')]?.change;
    const heat = add(cur[s('hp_heat_heating')]?.change, cur[s('hp_heat_dhw')]?.change);
    const heatP = add(prev[s('hp_heat_heating')]?.change, prev[s('hp_heat_dhw')]?.change);
    this._setKpi('o_solar', solar, 'kWh', prev[solarId]?.change);
    this._setKpi('o_hp', hp, 'kWh', hpP);
    this._setKpi('o_heat', heat, 'kWh', heatP, { sub: this._covNote(cur[s('hp_heat_heating')], P) });
    const c = this._copShown(P, 'system', heat, hp);
    this._setKpi('o_cop', c.v, '', c.fb ? NaN : heatP > 0 && hpP > 0.3 ? heatP / hpP : NaN, { better: 'up', sub: c.fb ? 'šio mėnesio' : '' });
    const out = cur[s('outdoor_temp')];
    this._setKpi('o_out', out?.mean, '°C', prev[s('outdoor_temp')]?.mean, { diff: true, sub: out && Number.isFinite(out.min) ? `${nf(out.min, 1)}…${nf(out.max, 1)}` : '' });
  }

  async _fillHeating(P, tok) {
    const s = (k) => this._slot(k);
    const ids = ['hp_today', 'hp_heating_today', 'hp_dhw_today', 'hp_heat_heating', 'hp_heat_dhw', 'hp_compressor_hours', 'hp_compressor_starts', 'hp_rod_hours', 'hp_outdoor', 'hp_hot_water', 'hp_supply'].map(s);
    const { cur, prev } = await this._two(ids, P);
    if (tok !== this._ptok) return;
    const add = (a, b) => (Number.isFinite(a) || Number.isFinite(b) ? (Number.isFinite(a) ? a : 0) + (Number.isFinite(b) ? b : 0) : NaN);
    const elH = this._chg(cur, s('hp_heating_today'), P, 'hp_heating_today'), elD = this._chg(cur, s('hp_dhw_today'), P, 'hp_dhw_today');
    let el = this._chg(cur, s('hp_today'), P, 'hp_today');
    if (!Number.isFinite(el)) el = add(elH, elD);
    const elP = Number.isFinite(prev[s('hp_today')]?.change) ? prev[s('hp_today')].change : add(prev[s('hp_heating_today')]?.change, prev[s('hp_dhw_today')]?.change);
    const hH = cur[s('hp_heat_heating')]?.change, hD = cur[s('hp_heat_dhw')]?.change, heat = add(hH, hD);
    const heatP = add(prev[s('hp_heat_heating')]?.change, prev[s('hp_heat_dhw')]?.change);
    const f1 = (v) => (Number.isFinite(v) ? nf(v, 1) : '—');
    this._setKpi('h_el', el, 'kWh', elP, { sub: Number.isFinite(elH) || Number.isFinite(elD) ? `šildymui ${f1(elH)} · vandeniui ${f1(elD)}` : '' });
    this._setKpi('h_heat', heat, 'kWh', heatP, { sub: this._covNote(cur[s('hp_heat_heating')], P) || (Number.isFinite(hH) ? `šildymui ${f1(hH)} · vandeniui ${f1(hD)}` : '') });
    const cS = this._copShown(P, 'system', heat, el), cH = this._copShown(P, 'heating', hH, elH), cD = this._copShown(P, 'dhw', hD, elD);
    const cop = cS.v, copH = cH.v, copD = cD.v, isFb = cS.fb;
    this._setKpi('h_cop', cop, '', isFb ? NaN : heatP > 0 && elP > 0.3 ? heatP / elP : NaN, { better: 'up', sub: (isFb ? 'šio mėnesio: ' : '') + `šildymo ${f1(copH)}, vandens ${f1(copD)}` });
    const hrs = cur[s('hp_compressor_hours')]?.change, starts = cur[s('hp_compressor_starts')]?.change;
    this._setKpi('h_comp', hrs, 'val.', prev[s('hp_compressor_hours')]?.change, { sub: Number.isFinite(starts) ? `${nf(starts, 0)} ${pl(starts, 'paleidimas', 'paleidimai', 'paleidimų')}${starts > 0 && hrs > 0 ? ' · ciklas ~' + durT((hrs / starts) * 3600e3) : ''}` : '' });
    this._setKpi('h_rod', cur[s('hp_rod_hours')]?.change, 'val.', prev[s('hp_rod_hours')]?.change, { better: 'down' });
    const mm = (o) => (o && Number.isFinite(o.min) ? `${nf(o.min, 1)}…${nf(o.max, 1)} °C` : '');
    this._setKpi('h_out', cur[s('hp_outdoor')]?.mean, '°C', prev[s('hp_outdoor')]?.mean, { diff: true, sub: mm(cur[s('hp_outdoor')]) });
    this._setKpi('h_dhw', cur[s('hp_hot_water')]?.mean, '°C', prev[s('hp_hot_water')]?.mean, { diff: true, sub: mm(cur[s('hp_hot_water')]) });
    this._setKpi('h_sup', cur[s('hp_supply')]?.mean, '°C', prev[s('hp_supply')]?.mean, { diff: true, sub: mm(cur[s('hp_supply')]) });
    // gauge
    const root = this.shadowRoot, arc = root.getElementById('copArc');
    if (arc) {
      const fb = this._num(s('hp_scop')), v = Number.isFinite(cop) ? cop : NaN;
      const f = Number.isFinite(v) ? Math.max(0, Math.min(1, v / 6)) : 0;
      arc.style.strokeDashoffset = String(100 - f * 100);
      arc.style.stroke = !Number.isFinite(v) ? 'var(--line)' : v < 2.5 ? 'var(--orange)' : v < 3.5 ? 'var(--gold)' : 'var(--primary)';
      const cv = root.getElementById('copVal');
      if (Number.isFinite(v)) this._tween(cv, v, '', true); else { cv._v = undefined; cv.textContent = '—'; }
      const sub = root.getElementById('copSub');
      if (sub) sub.textContent = Number.isFinite(v) ? `${isFb ? 'šio mėnesio · ' : ''}šildymo ${f1(copH)}, karšto vandens ${f1(copD)}` : (Number.isFinite(fb) ? `kaupiami duomenys · Viessmann SCOP ${nf(fb, 1)}` : 'kaupiami duomenys…');
    }
  }

  async _fillVent(P, tok) {
    const s = (k) => this._slot(k);
    const ids = ['hrv_outdoor', 'hrv_supply_temp', 'hrv_exhaust_temp', 'hrv_supply_flow', 'hrv_exhaust_flow', 'hrv_supply_hum', 'hrv_exhaust_hum'].map(s);
    const { cur, prev } = await this._two(ids, P);
    if (tok !== this._ptok) return;
    const m = (o, id) => o[id]?.mean;
    const mm = (o) => (o && Number.isFinite(o.min) ? `${nf(o.min, 1)}…${nf(o.max, 1)} °C` : '');
    const calc = (o, from, to) => {
      const out = m(o, s('hrv_outdoor')), sup = m(o, s('hrv_supply_temp')), exh = m(o, s('hrv_exhaust_temp')), fl = m(o, s('hrv_supply_flow'));
      const den = sup + exh - 2 * out;
      const eff = den > 3 && sup > out ? Math.min(99, ((sup - out) / den) * 100) : NaN;
      const fromT = Math.max(from, o[s('hrv_supply_flow')]?.from ?? from);
      const hours = Math.max(0, (to - fromT) / 3600e3);
      const rec = Number.isFinite(fl) && sup > out ? (0.335 * fl * (sup - out) * hours) / 1000 : NaN;
      return { out, sup, exh, fl, eff, rec };
    };
    const a = calc(cur, P.s, Math.min(P.e, Date.now())), b = calc(prev, P.ps, P.pe);
    this._setKpi('v_out', a.out, '°C', b.out, { diff: true, sub: mm(cur[s('hrv_outdoor')]) });
    this._setKpi('v_sup', a.sup, '°C', b.sup, { diff: true, sub: mm(cur[s('hrv_supply_temp')]) });
    this._setKpi('v_exh', a.exh, '°C', b.exh, { diff: true, sub: mm(cur[s('hrv_exhaust_temp')]) });
    this._setKpi('v_eff', a.eff, '%', b.eff, { better: 'up', sub: 'apytikslis, iš temperatūrų' });
    this._setKpi('v_rec', a.rec, 'kWh', b.rec, { sub: 'apytiksliai, iš srauto ir ΔT' });
    this._setKpi('v_flow', a.fl, 'm³/h', b.fl, { sub: Number.isFinite(m(cur, s('hrv_exhaust_flow'))) ? `šalinama ${nf(m(cur, s('hrv_exhaust_flow')), 0)} m³/h` : '' });
    this._setKpi('v_hum', m(cur, s('hrv_supply_hum')), '%', m(prev, s('hrv_supply_hum')), { diff: true, sub: Number.isFinite(m(cur, s('hrv_exhaust_hum'))) ? `išmetamo ${nf(m(cur, s('hrv_exhaust_hum')), 0)} %` : '' });
    const o = cur[s('hrv_supply_temp')];
    const hint = this.shadowRoot.getElementById('vHint');
    if (hint) {
      const short = !o || (o.src === 'history' && o.from > P.s + 2 * 3600e3);
      hint.hidden = !short;
      hint.textContent = !o ? 'Šiam laikotarpiui rekuperatoriaus duomenų nėra.' : `Rodomi duomenys nuo ${ltD(o.from, 'dt')}: rekuperatoriaus sensoriai neturi „state_class“, todėl Home Assistant nekaupia jų ilgalaikės statistikos (istorija laikoma ~10 dienų). Kaip įjungti – README, skyrius „Ilgalaikė statistika“.`;
    }
  }

  /** Scroll back to the top on page change – the panel, HA's scroller or the window, whichever scrolls. */
  _toTop() {
    let n = this;
    while (n) { if (n.scrollTop > 0) n.scrollTop = 0; n = n.parentNode || n.host; if (n === document) break; }
    if (window.scrollY) window.scrollTo({ top: 0 });
  }

  /* ---------------------------------------------------------------- sky */
  /** The panel background follows the real sky: night with stars, blue hour, daylight, warm low sun. */
  _sky() {
    const el = this.shadowRoot?.getElementById('sky');
    if (!el) return;
    const sun = this._hass?.states['sun.sun'];
    let elev = parseFloat(sun?.attributes?.elevation), az = parseFloat(sun?.attributes?.azimuth);
    if (!Number.isFinite(elev)) { const h = new Date().getHours() + new Date().getMinutes() / 60; elev = 40 * Math.sin(((h - 6) / 12) * Math.PI) - 8; az = (h / 24) * 360; }
    const key = Math.round(elev * 2) + '|' + Math.round(az / 3);
    if (el._k === key) return;
    el._k = key;
    const night = Math.max(0, Math.min(1, (-elev - 2) / 10));        // 0 above −2°, 1 below −12°
    const day = Math.max(0, Math.min(1, (elev + 2) / 22));           // 0 at −2°, 1 above 20°
    const golden = Math.max(0, 1 - Math.abs(elev - 2) / 9);          // peaks around sunrise/sunset
    el.style.setProperty('--night', night.toFixed(2));
    el.style.setProperty('--day', day.toFixed(2));
    el.style.setProperty('--golden', golden.toFixed(2));
    // the glow sits where the sun is: east on the left, west on the right
    const x = Number.isFinite(az) ? Math.max(-10, Math.min(110, ((az - 90) / 180) * 100)) : 50;
    el.style.setProperty('--sx', x.toFixed(1) + '%');
    el.style.setProperty('--sy', (Math.max(-20, 30 - elev * 1.2)).toFixed(1) + '%');
  }

  /* -------------------------------------------------------------- icons */
  _ic(mdi, fb = '•') { return customElements.get('ha-icon') ? `<ha-icon icon="${esc(mdi)}"></ha-icon>` : `<span class="gl">${esc(fb)}</span>`; }

  /** Call "domain.service" (or the domain's default) for an entity. */
  _call(svc, entity, data = {}) {
    const [d, sv] = svc.includes('.') ? svc.split('.') : [entity.split('.')[0], svc];
    return this._hass.callService(d, sv, { entity_id: entity, ...data });
  }
  /** Default action for an entity: press buttons, run scripts, toggle switches, start/dock vacuums. */
  _act(entity) {
    const st = this._st(entity); if (!st) return;
    const dom = entity.split('.')[0];
    if (dom === 'input_button' || dom === 'button') return this._call('press', entity);
    if (dom === 'script' || dom === 'scene') return this._call('turn_on', entity);
    if (dom === 'vacuum') return this._call(['cleaning', 'returning'].includes(st.state) ? 'return_to_base' : 'start', entity);
    if (dom === 'cover') return this._call('toggle', entity);
    if (dom === 'lock') return this._call(st.state === 'locked' ? 'unlock' : 'lock', entity);
    if (['switch', 'light', 'input_boolean', 'fan', 'automation'].includes(dom)) return this._call('toggle', entity);
    this._more(entity);
  }
  /** Two-step confirm on a button: first tap arms ("Tikrai?"), second runs. */
  _confirm(btn, run, label) {
    if (!btn.classList.contains('armed')) {
      btn.classList.add('armed');
      const t = btn.querySelector('.cl') || btn; btn._old = t.textContent; t.textContent = label || 'Tikrai?'; this._blurSwap(t);
      clearTimeout(btn._t); btn._t = setTimeout(() => { btn.classList.remove('armed'); t.textContent = btn._old; this._blurSwap(t); }, 3500);
      return;
    }
    clearTimeout(btn._t); btn.classList.remove('armed'); const t = btn.querySelector('.cl') || btn; t.textContent = btn._old; run();
  }

  /** Text swap bridged with a short blur so it reads as one label changing, not two swapping. */
  _blurSwap(el) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate?.([{ filter: 'blur(2px)', opacity: 0.6 }, { filter: 'blur(0)', opacity: 1 }], { duration: 150, easing: 'ease' });
  }

  /* ---------------------------------------------------------- notifications */
  _fmtTpl(tpl, ent) {
    const S = this._hass.states;
    return String(tpl).replace(/\{(time:|rel:)?(timer|state|[a-z_]+\.[a-z0-9_]+)\}/g, (m, kind, id) => {
      if (id === 'timer') return `<span data-tleft="${esc(ent)}">${esc(this._timerLeft(ent))}</span>`;
      const eid = id === 'state' ? ent : id, st = S[eid];
      if (!st) return '—';
      const t = Date.parse(st.state);
      if (kind === 'time:') return Number.isFinite(t) ? hhmm(new Date(t)) : '—';
      if (kind === 'rel:') return Number.isFinite(t) ? relT(t) : '—';
      const v = parseFloat(st.state);
      return esc(Number.isFinite(v) && !/^\d{4}-\d\d-/.test(st.state) ? fmtS(v, st.attributes.unit_of_measurement || '') : this._text(eid));
    });
  }
  _timerLeft(id) {
    const st = this._st(id); if (!st) return '';
    let ms;
    if (st.state === 'active' && st.attributes.finishes_at) ms = Date.parse(st.attributes.finishes_at) - Date.now();
    else { const [h, m, sec] = String(st.attributes.remaining || '0:0:0').split(':').map(Number); ms = ((h * 60 + m) * 60 + sec) * 1000; }
    if (!Number.isFinite(ms)) return '';
    const t = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  }
  _timerFrac(id) {
    const st = this._st(id); if (!st || st.state !== 'active') return NaN;
    const [h, m, sec] = String(st.attributes.duration || '0:0:0').split(':').map(Number);
    const dur = ((h * 60 + m) * 60 + sec) * 1000, left = Date.parse(st.attributes.finishes_at) - Date.now();
    return dur > 0 ? Math.max(0, Math.min(1, 1 - left / dur)) : NaN;
  }

  _alerts() {
    const S = this._hass.states, out = [];
    (this.config.alerts || []).forEach((a, i) => {
      const st = a.entity && S[a.entity];
      if (!st || ['unavailable', 'unknown'].includes(st.state)) return;
      const v = st.state, n = parseFloat(v), nx = parseFloat(a.value);
      const hit = a.op === '!=' ? v !== String(a.value) : a.op === '>' ? n > nx : a.op === '<' ? n < nx : v === String(a.value);
      if (!hit) return;
      out.push({ id: 'u' + i, title: a.title || this._name(a.entity), sub: a.sub ? this._fmtTpl(a.sub, a.entity) : '', icon: a.icon || 'mdi:bell-outline', level: a.level || 'info', anim: a.anim || '', action: a.action, entity: a.entity, more: a.entity, timer: a.entity.startsWith('timer.') ? a.entity : '', progress: a.progress || '', since: Date.parse(st.last_changed) });
    });
    if (this.config.alerts_builtin !== false) {
      const al = S[this._slot('sec_alarm')];
      if (al && al.state.startsWith('armed')) out.push({ id: 'alarmon', title: 'Saugoma', sub: 'signalizacija įjungta nuo ' + (Date.now() - Date.parse(al.last_changed) > 864e5 ? ltD(Date.parse(al.last_changed), 'dt') : hhmm(new Date(al.last_changed))), icon: 'mdi:shield-lock', level: 'info', go: 'security', since: Date.parse(al.last_changed) });
      if (al && al.state === 'unavailable') out.push({ id: 'alarmna', title: 'Signalizacija nepasiekiama', sub: 'patikrink Protegus ryšį', icon: 'mdi:shield-alert-outline', level: 'warn', go: 'security', since: Date.parse(al.last_changed) });
      if (al && ['triggered', 'pending', 'arming'].includes(al.state)) out.push({ id: 'alarm', title: al.state === 'triggered' ? 'Suveikė signalizacija!' : al.state === 'arming' ? 'Signalizacija įjungiama' : 'Signalizacija laukia kodo', sub: '<span data-rel="' + Date.parse(al.last_changed) + '">' + relT(Date.parse(al.last_changed)) + '</span>', icon: 'mdi:alarm-light', level: al.state === 'triggered' ? 'bad' : 'warn', anim: 'pulse', go: 'security', since: Date.parse(al.last_changed) });
      for (const c of this._cameras()) {
        for (const [k, l] of [['person', 'žmogus'], ['car', 'automobilis']]) {
          const b = S[c[k]], id = k + c.entity;
          // Frigate flips a detection on/off every few seconds (e.g. a parked car) – keep it for 90 s so the card does not blink
          this._detHold ||= {};
          if (b?.state === 'on') this._detHold[id] = this._detHold[id] && Date.now() - this._detHold[id].last < 90e3 ? { ...this._detHold[id], last: Date.now() } : { since: Date.parse(b.last_changed), last: Date.now() };
          const h = this._detHold[id];
          if (h && Date.now() - h.last < 90e3) out.push({ id, title: `${c.name}: ${l}`, sub: 'aptikta ' + '<span data-rel="' + h.since + '">' + relT(h.since) + '</span>', icon: k === 'person' ? 'mdi:walk' : 'mdi:car', level: k === 'person' ? 'warn' : 'info', anim: k === 'person' ? 'pulse' : '', go: 'security', since: h.since });
        }
      }
      const g = S[this._slot('sec_garage')];
      if (g && ['on', 'open', 'opening'].includes(g.state)) out.push({ id: 'garage', title: 'Garažo vartai atidaryti', sub: '<span data-rel="' + Date.parse(g.last_changed) + '">' + relT(Date.parse(g.last_changed)) + '</span>', icon: 'mdi:garage-open-variant', level: 'warn', more: g.entity_id, since: Date.parse(g.last_changed) });
      const up = Object.keys(S).filter((k) => k.startsWith('update.') && S[k].state === 'on');
      if (up.length) out.push({ id: 'upd', title: `${up.length} ${pl(up.length, 'naujas atnaujinimas', 'nauji atnaujinimai', 'naujų atnaujinimų')}`, sub: up.slice(0, 2).map((k) => (S[k].attributes.friendly_name || k).replace(/\s*(Atnaujinimas|Programinė-techninė įranga)$/, '')).join(', ') + (up.length > 2 ? '…' : ''), icon: 'mdi:package-up', level: 'info', go: 'labs', since: Math.max(...up.map((k) => Date.parse(S[k].last_changed) || 0)) });
      const b = S['sensor.backup_last_successful_automatic_backup'];
      if (b) { const t = Date.parse(b.state); if (Number.isFinite(t) && Date.now() - t > 3 * 864e5) out.push({ id: 'bak', title: 'Seniai daryta atsarginė kopija', sub: 'paskutinė ' + relT(t), icon: 'mdi:backup-restore', level: 'warn', go: 'labs', since: t }); }
      for (const k of Object.keys(S)) {
        if (!/^sensor\..+_memory_usage_percentage$/.test(k)) continue;
        const v = parseFloat(S[k].state);
        if (v >= 92) out.push({ id: 'mem' + k, title: `${(S[k].attributes.friendly_name || k).replace(/\s*Atminties naudojimo procentas$/i, '')}: RAM ${v >= 100 ? 'pilna' : 'beveik pilna'}`, sub: `užimta ${nf(v, 0)} %`, icon: 'mdi:memory', level: 'warn', go: 'labs', since: Date.parse(S[k].last_changed) });
      }
    }
    // group (same device together), then most important first, newest first – inside groups and between them
    const rank = { bad: 0, warn: 1, info: 2 };
    const groupOf = (a) => {
      const k = `${a.id} ${a.entity || ''} ${a.more || ''} ${a.go || ''}`.toLowerCase();
      if (/rekup|rekuperator|modbus/.test(k)) return 'Rekuperatorius';
      if (/alarm|security|garage|camera|person|car/.test(k)) return 'Apsauga';
      if (/vitocal|heating|šildym|sildym|dhw/.test(k)) return 'Šildymas';
      if (/skalb|indaplov|dukofki|vacuum|robot/.test(k)) return 'Buitis';
      if (/upd|bak|mem|labs/.test(k)) return 'Sistema';
      return 'Kita';
    };
    out.forEach((a) => { a.group = groupOf(a); a.since = Number.isFinite(a.since) ? a.since : 0; });
    const cmp = (a, b) => (rank[a.level] - rank[b.level]) || (b.since - a.since);
    const groups = new Map();
    for (const a of out) (groups.get(a.group) || groups.set(a.group, []).get(a.group)).push(a);
    // security is always on top, the rest by importance and time
    const sorted = [...groups.values()].map((g) => g.sort(cmp)).sort((g1, g2) => ((g2[0].group === 'Apsauga') - (g1[0].group === 'Apsauga')) || cmp(g1[0], g2[0]));
    return sorted.flat();
  }

  _noteHtml(a, toast = false) {
    return `<div class="note-card lvl-${a.level} ${a.anim ? 'a-' + a.anim : ''} ${a.level !== 'info' ? 'hot' : ''} ${toast ? 'toast' : ''}" data-nid="${esc(a.id)}">
 <div class="ni">${this._ic(a.icon, a.level === 'bad' ? '!' : '●')}</div>
 <div class="nb"><b>${esc(a.title)}</b>${a.sub ? `<small>${a.sub}</small>` : ''}${a.timer || a.progress ? `<div class="nprog"><i data-ntimer="${esc(a.timer)}" data-nprog="${esc(a.progress)}"></i></div>` : ''}</div>
 ${a.action && !toast ? `<button class="mini" data-nact="${esc(a.id)}">${esc(a.action.label || 'Vykdyti')}</button>` : ''}${toast ? '<button class="nx" aria-label="Uždaryti">✕</button>' : ''}</div>`;
  }

  _renderNotes() {
    const root = this.shadowRoot, list = root?.getElementById('notesList');
    if (!list) return;
    const al = this._alerts();
    this._alertList = al;
    const sig = JSON.stringify(al.map((a) => [a.id, a.group, a.level, a.title, a.sub.replace(/(data-tleft|data-rel)="[^"]*">[^<]*/g, '')]));
    const bn = root.getElementById('bellN'), nc = root.getElementById('notesCount');
    if (bn) { bn.hidden = !al.length; bn.textContent = al.length; bn.className = al.some((a) => a.level === 'bad') ? 'bad' : al.some((a) => a.level === 'warn') ? 'warn' : ''; }
    if (nc) nc.textContent = al.length ? String(al.length) : '';
    if (list._sig !== sig) {
      list._sig = sig;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, shown = list.offsetParent !== null;
      const before = new Map([...list.querySelectorAll('.note-card[data-nid]')].map((el) => [el.dataset.nid, el.getBoundingClientRect().top]));
      const next = new Set(al.map((a) => a.id));
      const leaving = shown && !reduce ? [...list.querySelectorAll('.note-card[data-nid]')].filter((el) => !next.has(el.dataset.nid) && !el._gone) : [];
      if (leaving.length && !list._leaving) {
        // let the cards that are going leave first (same edge the drawer uses), then rebuild
        list._leaving = true; list._sig = null;
        Promise.all(leaving.map((el) => (el._gone = true) && el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(16px)' }], { duration: 200, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'forwards' }).finished))
          .finally(() => { list._leaving = false; this._renderNotes(); });
        return;
      }
      if (list._leaving) { list._sig = null; return; }
      list.innerHTML = al.length ? al.map((a, i) => (i === 0 || al[i - 1].group !== a.group ? `<div class="ngroup"><span>${esc(a.group)}</span><i>${al.filter((x) => x.group === a.group).length}</i></div>` : '') + this._noteHtml(a)).join('') : `<div class="calm"><span>${this._ic('mdi:check', '✓')}</span><b>Viskas ramu</b><small>Naujų pranešimų nėra.</small></div>`;
      if (before.size || list._painted) {
        list.querySelectorAll('.note-card[data-nid]').forEach((el) => {
          const top = before.get(el.dataset.nid);
          if (top === undefined) { el.classList.add('enter'); return; }
          const dy = top - el.getBoundingClientRect().top;
          if (dy && shown && !reduce) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 250, easing: 'cubic-bezier(.23,1,.32,1)' });
        });
      }
      list._painted = true;
      // toasts for new alerts when the rail is not visible
      const seen = this._seenAlerts;
      this._seenAlerts = new Set(al.map((a) => a.id));
      if (seen && !matchMedia('(min-width: 1500px)').matches && !this._notesOpen) {
        const tw = root.getElementById('toasts');
        for (const a of al) {
          if (seen.has(a.id) || !tw) continue;
          const d = document.createElement('div'); d.innerHTML = this._noteHtml(a, true); const el = d.firstElementChild;
          tw.append(el);
          el.querySelector('.nx').onclick = (e) => { e.stopPropagation(); el.remove(); };
          el.onclick = () => { el.remove(); this._openAlert(a); };
          setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 7000);
        }
      }
    }
    this._tickNotes();
  }

  _tickNotes() {
    const root = this.shadowRoot; if (!root) return;
    root.querySelectorAll('[data-tleft]').forEach((el) => { el.textContent = this._timerLeft(el.dataset.tleft); });
    root.querySelectorAll('[data-rel]').forEach((el) => { const t = relT(+el.dataset.rel); if (el.textContent !== t) el.textContent = t; });
    root.querySelectorAll('[data-ntimer],[data-nprog]').forEach((el) => {
      let f = NaN;
      if (el.dataset.ntimer) f = this._timerFrac(el.dataset.ntimer);
      else if (el.dataset.nprog) f = this._num(el.dataset.nprog) / 100;
      el.style.width = (Number.isFinite(f) ? Math.max(2, Math.min(100, f * 100)) : 0) + '%';
    });
  }

  _openAlert(a) { if (a.go) this._go(a.go); else if (a.more) this._more(a.more); }

  _wireNotes() {
    const root = this.shadowRoot;
    const open = (v) => { this._notesOpen = v; root.getElementById('notes')?.classList.toggle('open', v); root.getElementById('nscrim')?.classList.toggle('on', v); };
    const bell = root.getElementById('bell');
    if (bell) bell.onclick = () => { if (matchMedia('(min-width: 1500px)').matches) root.getElementById('notes')?.scrollIntoView({ behavior: 'smooth' }); else open(!this._notesOpen); };
    root.getElementById('notesClose')?.addEventListener('click', () => open(false));
    root.getElementById('nscrim')?.addEventListener('click', () => open(false));
    root.getElementById('notesList')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-nact]');
      const card = e.target.closest('[data-nid]');
      const a = (this._alertList || []).find((x) => x.id === (b?.dataset.nact || card?.dataset.nid));
      if (!a) return;
      if (b) { e.stopPropagation(); const ac = a.action; this._call(ac.service, ac.entity || a.entity, ac.data || {}); b.disabled = true; b.textContent = '…'; return; }
      open(false); this._openAlert(a);
    });
  }

  /* ------------------------------------------------------------- controls */
  _seg(key, entity, opts, label) {
    if (!entity || !this._st(entity)) return '';
    return `<div class="crow"><span>${esc(label)}</span><div class="seg" data-segk="${esc(key)}" data-segent="${esc(entity)}">${opts.map(([v, l]) => `<button data-v="${esc(v)}">${esc(l)}</button>`).join('')}<i class="segpill"></i></div></div>`;
  }
  _heatCtl() {
    const s = (k) => this._slot(k), cl = this._st(s('hp_climate')), wh = this._st(s('hp_dhw_heater')), dm = this._st(s('hp_dhw_mode'));
    if (!cl && !wh) return '';
    const HV = { off: 'Išjungta', auto: 'Automatiškai', heat: 'Šildymas', cool: 'Vėsinimas', heat_cool: 'Šild./vės.', dry: 'Sausinimas', fan_only: 'Ventiliacija' };
    const PR = { comfort: 'Komfortas', home: 'Namie', sleep: 'Miegas', eco: 'Eko', away: 'Išvykęs', boost: 'Intensyvus', none: 'Joks' };
    const DM = { efficient: 'Taupus', efficient_with_min_comfort: 'Taupus su min. komfortu', comfort: 'Komfortas', off: 'Išjungta', eco: 'Eko', performance: 'Galingas' };
    return `<div class="ctlgrid">
<article class="card ctl d1">${this._edit('slots.hp_climate')}<h2>Šildymo valdymas</h2>
 ${cl ? this._seg('hvac', s('hp_climate'), (cl.attributes.hvac_modes || []).map((m) => [m, HV[m] || m]), 'Režimas') : ''}
 ${cl && (cl.attributes.preset_modes || []).length ? this._seg('preset', s('hp_climate'), cl.attributes.preset_modes.map((m) => [m, PR[m] || m]), 'Programa') : ''}
 ${cl && cl.attributes.temperature != null ? `<div class="crow"><span>Norima temperatūra</span><div class="step" data-step="climate" data-stepent="${esc(s('hp_climate'))}" data-d="0.5"><button data-dd="-1">−</button><b>—</b><button data-dd="1">+</button></div></div>` : ''}
</article>
<article class="card ctl d2">${this._edit('slots.hp_dhw_heater')}<h2>Karštas vanduo</h2>
 ${wh ? `<div class="crow"><span>Norima temperatūra</span><div class="step" data-step="water" data-stepent="${esc(s('hp_dhw_heater'))}" data-d="1"><button data-dd="-1">−</button><b>—</b><button data-dd="1">+</button></div></div>` : ''}
 ${dm ? this._seg('dhwmode', s('hp_dhw_mode'), (dm.attributes.options || []).map((m) => [m, DM[m.replace(/-/g, '_')] || m.replace(/[_-]/g, ' ')]), 'Režimas') : ''}
 ${this._st(s('hp_dhw_once')) ? `<div class="crow"><span>Reikia karšto vandens dabar?</span><button class="pillbtn" data-press="${esc(s('hp_dhw_once'))}">${this._ic('mdi:water-boiler', '♨')}<span class="cl">Pašildyti dabar</span></button></div>` : ''}
</article></div>`;
  }
  _ventCtl() {
    const s = (k) => this._slot(k), md = this._st(s('hrv_mode')), bp = this._st(s('hrv_bypass_mode'));
    if (!md && !bp && !this._st(s('hrv_flow_set'))) return '';
    const scripts = [['Pultelis', s('hrv_script_panel')], ['Modbus Žingsnis', s('hrv_script_step')], ['Modbus Srautas', s('hrv_script_flow')]];
    const range = (key, id, label, unit) => { const st = this._st(id); if (!st) return ''; const a = st.attributes; return `<div class="crow"><span>${esc(label)}</span><div class="rng"><input type="range" data-range-ent="${esc(id)}" min="${a.min ?? 0}" max="${a.max ?? 100}" step="${a.step ?? 1}" value="${esc(st.state)}"><b data-rngv="${esc(id)}">${esc(st.state)}</b><small>${esc(unit)}</small></div></div>`; };
    return `<div class="ctlgrid">
<article class="card ctl d1">${this._edit('slots.hrv_mode')}<h2>Rekuperatoriaus valdymas</h2>
 ${md ? `<div class="crow"><span>Kas valdo</span><div class="seg" data-segk="hrvmode" data-segent="${esc(s('hrv_mode'))}">${scripts.map(([v, sc]) => `<button data-v="${esc(v)}" data-script="${esc(sc)}">${esc({ Pultelis: 'Pultelis', 'Modbus Žingsnis': 'Žingsnis', 'Modbus Srautas': 'Srautas' }[v])}</button>`).join('')}<i class="segpill"></i></div></div>` : ''}
 ${range('lvl', s('hrv_level'), 'Lygis (žingsnis)', '')}
 ${range('flow', s('hrv_flow_set'), 'Srautas', 'm³/h')}
 ${bp ? `<div class="crow"><span>Apėjimas</span><div class="seg" data-segk="bypass" data-segent="${esc(s('hrv_bypass_mode'))}">${(bp.attributes.options || []).map((o) => `<button data-v="${esc(o)}">${esc(o)}</button>`).join('')}<i class="segpill"></i></div></div>` : ''}
</article>
<article class="card ctl d2"><h2>Veiksmai</h2>
 ${this._st(s('hrv_boost30')) ? `<div class="crow"><span>Išvėdinti greitai</span><button class="pillbtn" data-press="${esc(s('hrv_boost30'))}">${this._ic('mdi:fan-plus', '✦')}<span class="cl">MAX 30 min</span></button></div>` : ''}
 ${this._st(s('hrv_timer')) ? `<div class="crow" id="boostRow"><span>Boost <b id="boostLeft"></b></span><button class="pillbtn ghost" id="boostStop">${this._ic('mdi:stop', '■')}<span class="cl">Baigti</span></button></div>` : ''}
 ${this._st(s('hrv_filter_reset')) ? `<div class="crow"><span>Pakeitei filtrą?</span><button class="pillbtn ghost" data-confirm-act="${esc(s('hrv_filter_reset'))}">${this._ic('mdi:air-filter', '↺')}<span class="cl">Nulinti priminimą</span></button></div>` : ''}
</article></div>`;
  }

  _wireControls() {
    this._wireTabs();
    const mb = this.shadowRoot.getElementById('copMenuBtn'), menu = this.shadowRoot.getElementById('copMenu');
    if (mb && menu) {
      const close = () => { menu.hidden = true; mb.setAttribute('aria-expanded', 'false'); };
      mb.onclick = (e) => { e.stopPropagation(); const open = menu.hidden; menu.hidden = !open; mb.setAttribute('aria-expanded', String(open)); };
      menu.onclick = (e) => e.stopPropagation();
      if (!this._menuDoc) { this._menuDoc = true; this.shadowRoot.addEventListener('click', () => { const m = this.shadowRoot.getElementById('copMenu'); if (m && !m.hidden) { m.hidden = true; this.shadowRoot.getElementById('copMenuBtn')?.setAttribute('aria-expanded', 'false'); } }); }
      menu.onkeydown = mb.onkeydown = (e) => { if (e.key === 'Escape') { close(); mb.focus(); } };
    }
    this.shadowRoot.querySelectorAll('[data-tool]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); if (b.dataset.confirm) this._confirm(b, () => this._tool(b.dataset.tool, b)); else this._tool(b.dataset.tool, b); });
    this.shadowRoot.querySelectorAll('[data-scene]').forEach((b) => b.onclick = () => {
      this._hass.callService('scene', 'turn_on', { entity_id: b.dataset.scene });
      // both rooms showing this scene light up right away
      this.shadowRoot.querySelectorAll('[data-scenes]').forEach((row) => row.querySelectorAll('[data-scene]').forEach((x) => { if (row.dataset.scenes.split(',').includes(b.dataset.scene)) x.classList.toggle('on', x.dataset.scene === b.dataset.scene); }));
    });
    const root = this.shadowRoot;
    root.querySelectorAll('[data-segk]').forEach((seg) => seg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      const ent = seg.dataset.segent, k = seg.dataset.segk, v = b.dataset.v;
      seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); this._placePill(seg);
      if (k === 'hvac') this._call('climate.set_hvac_mode', ent, { hvac_mode: v });
      else if (k === 'preset') this._call('climate.set_preset_mode', ent, { preset_mode: v });
      else if (k === 'hrvmode' && b.dataset.script && this._st(b.dataset.script)) this._call('script.turn_on', b.dataset.script);
      else this._call('select.select_option', ent, { option: v });
    }));
    root.querySelectorAll('[data-step]').forEach((st) => st.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-dd]'); if (!b) return;
      const ent = st.dataset.stepent, a = this._st(ent)?.attributes || {};
      const cur = st._v ?? a.temperature;
      const nv = Math.max(a.min_temp ?? -50, Math.min(a.max_temp ?? 100, Math.round((cur + (+b.dataset.dd) * (+st.dataset.d)) * 10) / 10));
      st._v = nv; st.querySelector('b').textContent = nf(nv, st.dataset.d < 1 ? 1 : 0) + ' °C'; st.classList.add('dirty');
      clearTimeout(st._t);
      st._t = setTimeout(() => { this._call(st.dataset.step === 'water' ? 'water_heater.set_temperature' : 'climate.set_temperature', ent, { temperature: nv }); st.classList.remove('dirty'); setTimeout(() => { st._v = undefined; }, 4000); }, 900);
    }));
    root.querySelectorAll('[data-range-ent]').forEach((r) => {
      const out = root.querySelector(`[data-rngv="${r.dataset.rangeEnt}"]`);
      r.addEventListener('input', () => { out.textContent = r.value; r._busy = true; });
      r.addEventListener('change', () => { this._call('number.set_value', r.dataset.rangeEnt, { value: +r.value }); setTimeout(() => { r._busy = false; }, 3000); });
    });
    root.querySelectorAll('[data-press]').forEach((b) => b.onclick = () => { this._act(b.dataset.press); b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1200); });
    root.querySelectorAll('[data-confirm-act]').forEach((b) => b.onclick = () => this._confirm(b, () => this._call('turn_on', b.dataset.confirmAct)));
    const stop = root.getElementById('boostStop');
    if (stop) stop.onclick = () => this._call('timer.finish', this._slot('hrv_timer'));
    root.querySelectorAll('[data-qa]').forEach((b) => b.onclick = () => {
      const a = this.config.actions[+b.dataset.qa];
      if (a.more) this._more(a.entity);
      else if (a.confirm) this._confirm(b, () => this._act(a.entity), 'Tikrai?'); else { this._act(a.entity); b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1200); }
    });
    root.querySelectorAll('[data-rslider]').forEach((el) => {
      const ent = el.dataset.rslider;
      const setV = (x) => { const r = el.getBoundingClientRect(); const pct = Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * 100); el._pct = pct; el.style.setProperty('--p', pct + '%'); el.querySelector('b').textContent = pct ? pct + ' %' : 'išjungta'; };
      let down = false, moved = false, x0 = 0;
      el.addEventListener('pointerdown', (e) => { down = true; moved = false; x0 = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add('drag'); });
      el.addEventListener('pointermove', (e) => { if (!down) return; if (Math.abs(e.clientX - x0) > 4) moved = true; if (moved) setV(e.clientX); });
      el.addEventListener('pointerup', (e) => {
        if (!down) return; down = false; el.classList.remove('drag');
        if (!moved) setV(e.clientX);
        el._hold = Date.now();
        if (el._pct > 0) this._hass.callService('light', 'turn_on', { entity_id: ent, brightness_pct: el._pct }); else this._hass.callService('light', 'turn_off', { entity_id: ent });
      });
      el.addEventListener('keydown', (e) => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); const cur = el._pct ?? 0; const nv = Math.max(0, Math.min(100, cur + (e.key === 'ArrowRight' ? 10 : -10))); el._pct = nv; el.style.setProperty('--p', nv + '%'); el._hold = Date.now(); this._hass.callService('light', nv ? 'turn_on' : 'turn_off', nv ? { entity_id: ent, brightness_pct: nv } : { entity_id: ent }); });
    });
    requestAnimationFrame(() => root.querySelectorAll('[data-segk]').forEach((sg) => this._placePill(sg)));
  }
  _placePill(seg) {
    const b = seg.querySelector('button.on'), p = seg.querySelector('.segpill');
    if (!p) return;
    if (!b) { p.style.opacity = 0; return; }
    p.style.opacity = 1; p.style.left = b.offsetLeft + 'px'; p.style.width = b.offsetWidth + 'px'; p.style.top = b.offsetTop + 'px'; p.style.height = b.offsetHeight + 'px';
  }
  _refreshControls() {
    const root = this.shadowRoot; if (!root) return;
    root.querySelectorAll('[data-segk]').forEach((seg) => {
      const st = this._st(seg.dataset.segent); if (!st) return;
      const k = seg.dataset.segk;
      const cur = k === 'preset' ? st.attributes.preset_mode : st.state;
      let changed = false;
      seg.querySelectorAll('button[data-v]').forEach((b) => { const on = b.dataset.v === cur; if (b.classList.contains('on') !== on) changed = true; b.classList.toggle('on', on); });
      if (changed) this._placePill(seg);
    });
    root.querySelectorAll('[data-step]').forEach((st) => {
      if (st._v !== undefined) return;
      const a = this._st(st.dataset.stepent)?.attributes || {};
      st.querySelector('b').textContent = a.temperature != null ? nf(+a.temperature, st.dataset.d < 1 ? 1 : 0) + ' °C' : '—';
    });
    root.querySelectorAll('[data-range-ent]').forEach((r) => { if (r._busy) return; const st = this._st(r.dataset.rangeEnt); if (st && r.value !== st.state) { r.value = st.state; const o = root.querySelector(`[data-rngv="${r.dataset.rangeEnt}"]`); if (o) o.textContent = nf(+st.state, 0); } });
    const br = root.getElementById('boostRow');
    if (br) { const t = this._st(this._slot('hrv_timer')); const on = t && t.state !== 'idle'; br.hidden = !on; const bl = root.getElementById('boostLeft'); if (bl) bl.innerHTML = on ? `· liko <span data-tleft="${esc(this._slot('hrv_timer'))}">${this._timerLeft(this._slot('hrv_timer'))}</span>` : ''; }
    root.querySelectorAll('[data-qa]').forEach((b) => {
      const a = this.config.actions[+b.dataset.qa]; const st = this._st(a.entity);
      const sm = b.querySelector('[data-qas]');
      if (!st) { if (sm) sm.textContent = 'nerasta'; return; }
      const dom = a.entity.split('.')[0];
      const on = ['on', 'open', 'opening', 'cleaning', 'returning', 'unlocked'].includes(st.state);
      b.classList.toggle('on', on);
      if (sm && !b.classList.contains('armed')) sm.textContent = ['input_button', 'button'].includes(dom) ? (Date.parse(st.state) ? 'paspausta ' + relT(Date.parse(st.state)) : '') : this._text(a.entity);
    });
    root.querySelectorAll('[data-rslider]').forEach((el) => {
      if (el.classList.contains('drag') || Date.now() - (el._hold || 0) < 2500) return;
      const st = this._st(el.dataset.rslider); if (!st) return;
      const pct = st.state === 'on' ? Math.max(1, Math.round(((st.attributes.brightness ?? 255) / 255) * 100)) : 0;
      el._pct = pct; el.style.setProperty('--p', pct + '%'); el.classList.toggle('on', pct > 0);
      el.querySelector('b').textContent = pct ? pct + ' %' : 'išjungta';
    });
  }

  /* ------------------------------------------------------------- security */
  _cameras() {
    const S = this._hass.states;
    const list = (this.config.security?.cameras || []).length ? this.config.security.cameras.map((c) => (typeof c === 'string' ? { entity: c } : c)) : Object.keys(S).filter((k) => k.startsWith('camera.')).sort().map((entity) => ({ entity }));
    return list.filter((c) => S[c.entity]).map((c) => {
      const o = c.entity.slice(7);
      const has = (x) => (S[x] ? x : '');
      return { ...c, name: c.name || this._name(c.entity), obj: o, person: has(`binary_sensor.${o}_person_occupancy`), car: has(`binary_sensor.${o}_car_occupancy`), dog: has(`binary_sensor.${o}_dog_occupancy`), detect: has(`switch.${o}_detect`), rec: has(`switch.${o}_recordings`), count: has(`sensor.${o}_all_active_count`) };
    });
  }

  _v_security() {
    const s = (k) => this._slot(k), al = this._st(s('sec_alarm'));
    const cams = this._cameras();
    this._cams = cams;
    const feat = al?.attributes?.supported_features || 0;
    const arm = [['arm_away', 'Išvykstu', 'mdi:shield-lock', 2], ['arm_home', 'Namie', 'mdi:shield-home', 1], ['arm_night', 'Naktis', 'mdi:shield-moon', 4]].filter((a) => feat & a[3]);
    const tile = (id, label, icon, confirm) => (this._st(id) ? `<button class="sectile" data-sectile="${esc(id)}" ${confirm ? `data-confirm="${confirm === 'more' ? 'more' : '1'}"` : ''}><span class="qi">${this._ic(icon, '●')}</span><span class="ql"><b class="cl">${esc(label)}</b><small data-xs="${esc(id)}"></small></span></button>` : '');
    return `
<div class="secgrid">
 ${al ? `<article class="card alarm d1" id="alarmCard" data-state="${esc(al.state)}">${this._edit('slots.sec_alarm')}
  <div class="ashield"><svg viewBox="0 0 140 140"><circle class="aring a1" cx="70" cy="70" r="60"/><circle class="aring a2" cx="70" cy="70" r="60"/><path class="ash" d="M70 26 L104 40 V66 C104 90 89 106 70 114 C51 106 36 90 36 66 V40Z"/><path class="alock" d="M58 68 h24 v18 h-24z M62 68 v-6 a8 8 0 0 1 16 0 v6" /></svg></div>
  <div class="ainfo"><div class="label">Signalizacija</div><h2 id="aState">—</h2><small id="aSince"></small>
   <div class="aact">${arm.map(([svc, l, ic]) => `<button data-arm="${svc}">${this._ic(ic, '◆')}<span>${l}</span></button>`).join('')}<button data-arm="disarm" class="dis">${this._ic('mdi:shield-off-outline', '◇')}<span>Išjungti</span></button></div>
   <div class="keypad" id="keypad" hidden><div class="kpd"><span id="kpTitle">Įvesk kodą</span><b id="kpDots"></b></div><div class="kpg">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="x" class="kx">✕</button><button data-k="0">0</button><button data-k="ok" class="kok">OK</button></div></div>
  </div></article>` : `<article class="card alarm"><div class="empty">Signalizacija nepasirinkta – Nustatymai → Apsauga.</div></article>`}
 <div class="sectiles">
  ${tile(s('sec_garage'), 'Garažo vartai', 'mdi:garage-variant', 'more')}
  ${(this.config.security?.power || []).map((id) => tile(id, this._name(id), 'mdi:power-socket-eu', true)).join('')}
 </div>
</div>
<div class="sumhead"><h2>Kameros</h2><span id="camSum"></span></div>
<div class="cams">${cams.map((c, i) => `<article class="card cam d${(i % 6) + 1}" data-camcard="${i}">
 <div class="camimg" data-more="${esc(c.entity)}"><img data-camimg="${esc(c.entity)}" alt="${esc(c.name)}"><span class="live" data-camlive="${i}"><i></i>Gyvai</span><div class="camtags" data-camtags="${i}"></div><div class="camname">${esc(c.name)}</div></div>
 <div class="camfoot">${c.detect ? `<button class="chip mini-chip" data-toggle="${esc(c.detect)}" data-light="${esc(c.detect)}"><i></i><span>Aptikimas</span></button>` : ''}${c.rec ? `<button class="chip mini-chip" data-toggle="${esc(c.rec)}" data-light="${esc(c.rec)}"><i></i><span>Įrašymas</span></button>` : ''}<span class="camlast" data-camlast="${i}"></span></div></article>`).join('') || '<div class="empty">Kamerų nerasta.</div>'}</div>
<div class="sumhead"><h2>Paskutiniai aptikimai</h2><span id="snapSum"></span></div>
<div class="snaps" id="snaps"></div>`;
  }

  _wireSecurity() {
    const root = this.shadowRoot;
    root.querySelectorAll('[data-sectile]').forEach((b) => b.onclick = () => { const id = b.dataset.sectile; if (b.dataset.confirm === 'more') this._more(id); else if (b.dataset.confirm) this._confirm(b, () => this._act(id)); else this._act(id); });
    const al = this._slot('sec_alarm'), kp = root.getElementById('keypad');
    let pending = null, code = '';
    const dots = () => { root.getElementById('kpDots').textContent = '•'.repeat(code.length) || ' '; };
    const run = (svc, c) => this._hass.callService('alarm_control_panel', svc, { entity_id: al, ...(c ? { code: c } : {}) });
    const fail = (e) => { root.getElementById('aSince').textContent = 'Nepavyko: ' + (e.message || e.code); };
    const unsel = () => root.querySelectorAll('[data-arm]').forEach((x) => x.classList.remove('sel'));
    const hideKp = () => { kp.classList.add('out'); setTimeout(() => { kp.hidden = true; kp.classList.remove('out'); }, 150); };
    // wrong code: the dots shake like an iOS passcode field, then clear for a new try
    const shake = () => {
      const d = root.getElementById('kpDots'); d.classList.add('bad');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.77,0,.175,1)' });
      setTimeout(() => d.classList.remove('bad'), 600);
    };
    root.querySelectorAll('[data-arm]').forEach((b) => b.onclick = () => {
      const st = this._st(al), svc = b.dataset.arm, a = st?.attributes || {};
      const needs = a.code_format && (svc === 'disarm' || a.code_arm_required !== false);
      if (!needs) { run(svc).catch(fail); return; }
      pending = svc; code = ''; dots(); kp.classList.remove('out'); kp.hidden = false;
      root.getElementById('kpTitle').textContent = svc === 'disarm' ? 'Kodas išjungimui' : 'Kodas įjungimui';
      root.querySelectorAll('[data-arm]').forEach((x) => x.classList.toggle('sel', x === b));
    });
    kp?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k === 'x') { if (code) code = code.slice(0, -1); else { hideKp(); pending = null; unsel(); } }
      else if (k === 'ok') {
        if (pending && code) {
          const svc = pending, c = code;
          run(svc, c).then(() => { hideKp(); pending = null; unsel(); }).catch((e) => { fail(e); shake(); });
          code = '';
        }
      }
      else if (code.length < 12) code += k;
      dots();
    });
    this._camImages();
  }

  _camImages() {
    const root = this.shadowRoot;
    root.querySelectorAll('img[data-camimg]').forEach((img) => {
      const st = this._st(img.dataset.camimg); const pic = st?.attributes?.entity_picture;
      if (!pic || img._loading) return;
      img._loading = true;
      const pre = new Image();
      pre.onload = () => { img.src = pre.src; img._loading = false; img.classList.add('ok'); };
      pre.onerror = () => { img._loading = false; img.classList.remove('ok'); };
      pre.src = pic + (pic.includes('?') ? '&' : '?') + '_=' + Date.now();
    });
  }

  _refreshSecurity() {
    const root = this.shadowRoot, S = this._hass.states;
    const al = this._st(this._slot('sec_alarm'));
    const card = root.getElementById('alarmCard');
    if (al && card) {
      const L = { disarmed: 'Išjungta', armed_away: 'Saugoma', armed_home: 'Saugoma', armed_night: 'Saugoma', armed_vacation: 'Saugoma', armed_custom_bypass: 'Saugoma', arming: 'Įjungiama…', disarming: 'Išjungiama…', pending: 'Laukia kodo…', triggered: 'SUVEIKĖ!', unavailable: 'Nepasiekiama' };
      card.dataset.state = al.state;
      root.getElementById('aState').textContent = L[al.state] || al.state;
      root.getElementById('aSince').textContent = (al.state.startsWith('armed') ? 'įjungta ' : al.state === 'disarmed' ? 'išjungta ' : '') + relT(Date.parse(al.last_changed));
      root.querySelectorAll('[data-arm]').forEach((b) => b.classList.toggle('cur', b.dataset.arm.replace('arm_', 'armed_') === al.state || (b.dataset.arm === 'disarm' && al.state === 'disarmed')));
    }
    root.querySelectorAll('[data-sectile]').forEach((b) => { const st = S[b.dataset.sectile]; b.classList.toggle('on', !!st && ['on', 'open', 'opening'].includes(st.state)); });
    let people = 0;
    (this._cams || []).forEach((c, i) => {
      const st = S[c.entity];
      const lv = root.querySelector(`[data-camlive="${i}"]`);
      if (lv) { lv.classList.toggle('rec', st?.state === 'recording'); lv.lastChild.textContent = st?.state === 'recording' ? 'Įrašo' : st?.state === 'unavailable' ? 'Nepasiekiama' : 'Gyvai'; }
      const tags = [];
      // Frigate flips detections on and off every few seconds (a parked car): hold each one 90 s
      this._tagHold ||= {};
      let hot = false;
      for (const [k, l, ic] of [['person', 'žmogus', 'mdi:walk'], ['car', 'automobilis', 'mdi:car'], ['dog', 'šuo', 'mdi:dog']]) {
        const b = S[c[k]], hk = i + k;
        if (b?.state === 'on') this._tagHold[hk] = Date.now();
        if (this._tagHold[hk] && Date.now() - this._tagHold[hk] < 90e3) {
          tags.push(`<span class="ctag ${k}">${this._ic(ic, '•')}${l}</span>`);
          if (k === 'person') { people++; hot = true; }
        }
      }
      // rebuild only when the set of tags changes – rebuilding on every state update replayed the pop and reloaded the icon
      const tg = root.querySelector(`[data-camtags="${i}"]`), sig = tags.join('');
      if (tg && tg._sig !== sig) { tg._sig = sig; tg.innerHTML = sig; }
      // only people light the camera card up; a car in the driveway is information, not an alert
      root.querySelector(`[data-camcard="${i}"]`)?.classList.toggle('alert', hot);
      const last = [c.person, c.car, c.dog].map((x) => S[x]).filter(Boolean).map((b) => Date.parse(b.last_changed)).filter(Number.isFinite);
      const lc = root.querySelector(`[data-camlast="${i}"]`); if (lc) lc.textContent = last.length ? 'judesys ' + relT(Math.max(...last)) : '';
    });
    const cs = root.getElementById('camSum');
    if (cs) cs.textContent = (this._cams || []).length ? `${this._cams.length} ${pl(this._cams.length, 'kamera', 'kameros', 'kamerų')}${people ? ` · ${people} su žmonėmis` : ''}` : '';
    // recent detections (Frigate image entities)
    const snaps = root.getElementById('snaps');
    if (snaps) {
      const objs = new Set((this._cams || []).map((c) => c.obj));
      const lbl = { person: 'žmogus', car: 'automobilis', dog: 'šuo', cat: 'katė', bicycle: 'dviratis', motorcycle: 'motociklas' };
      const imgs = Object.keys(S).filter((k) => k.startsWith('image.') && [...objs].some((o) => k.startsWith(`image.${o}_`))).map((k) => {
        const o = [...objs].find((x) => k.startsWith(`image.${x}_`)); const what = k.slice(`image.${o}_`.length);
        return { id: k, t: Date.parse(S[k].state), pic: S[k].attributes.entity_picture, cam: (this._cams.find((c) => c.obj === o) || {}).name, what: lbl[what] || what };
      }).filter((x) => Number.isFinite(x.t) && x.pic).sort((a, b) => b.t - a.t).slice(0, 6);
      const sig = imgs.map((x) => x.id + x.t).join();
      if (snaps._sig !== sig) {
        snaps._sig = sig;
        snaps.innerHTML = imgs.length ? imgs.map((x, i) => `<button class="snap d${(i % 6) + 1}" data-more="${esc(x.id)}"><img src="${esc(x.pic)}" alt="" loading="lazy"><span><b>${esc(x.what)}</b><small>${esc(x.cam || '')} · ${esc(relT(x.t))}</small></span></button>`).join('') : '<div class="empty">Aptikimų dar nėra.</div>';
        snaps.querySelectorAll('[data-more]').forEach((el) => el.onclick = () => this._more(el.dataset.more));
      }
      const ss = root.getElementById('snapSum'); if (ss) ss.textContent = imgs.length ? 'naujausias ' + relT(imgs[0].t) : '';
    }
  }

  /* --------------------------------------------------------------- energy */
  async _energyPrefs() {
    if (this._eprefs && Date.now() - this._eprefs.t < 600e3) return this._eprefs.d;
    let d = null;
    try { d = await this._hass.callWS({ type: 'energy/get_prefs' }); } catch { d = null; }
    this._eprefs = { t: Date.now(), d };
    return d;
  }
  _energyIds(pr) {
    const src = pr?.energy_sources || [];
    const solar = src.filter((x) => x.type === 'solar').map((x) => x.stat_energy_from).filter(Boolean);
    const grids = src.filter((x) => x.type === 'grid');
    const gin = grids.flatMap((g) => (g.flow_from ? g.flow_from.map((f) => f.stat_energy_from) : [g.stat_energy_from])).filter(Boolean);
    const gout = grids.flatMap((g) => (g.flow_to ? g.flow_to.map((f) => f.stat_energy_to) : [g.stat_energy_to])).filter(Boolean);
    const bin = src.filter((x) => x.type === 'battery').map((x) => x.stat_energy_from).filter(Boolean);
    const bout = src.filter((x) => x.type === 'battery').map((x) => x.stat_energy_to).filter(Boolean);
    const gas = src.filter((x) => x.type === 'gas').map((x) => x.stat_energy_from).filter(Boolean);
    const devs = (pr?.device_consumption || []).filter((d) => d.stat_consumption);
    const water = [...(pr?.device_consumption_water || []).filter((d) => d.stat_consumption), ...src.filter((x) => x.type === 'water').map((x) => ({ stat_consumption: x.stat_energy_from, name: 'Vandentiekis' }))];
    return { solar, gin, gout, bin, bout, gas, devs, water };
  }

  _v_energy() {
    const gauge = (k, l, sub) => `<div class="eg"><svg viewBox="0 0 200 120"><path class="gtrack" d="M20 110 A80 80 0 0 1 180 110"/><path id="eg-${k}" class="garc" d="M20 110 A80 80 0 0 1 180 110" pathLength="100"/><text id="egv-${k}" x="100" y="100" text-anchor="middle" class="gval sm">—</text></svg><b>${l}</b><small id="egs-${k}">${sub}</small></div>`;
    const ET = ['sum', 'el', 'dev', 'water'], sec = (k, h) => this._sec('energy', k, ET, h);
    return `${this._tabs('energy', [['sum', 'Suvestinė'], ['el', 'Elektra'], ['dev', 'Prietaisai'], ['water', 'Vanduo', 'eWaterTab']])}
${this._periodBar()}
<section data-tab="sum" ${this._subTab('energy', ET) === 'sum' ? '' : 'hidden'}>
<div class="egrid">
 <article class="card eflow d1"><div class="heading"><h2>Energijos paskirstymas</h2><span class="unit" data-plabel="cur">${esc(this._pLabel())}</span></div>
  <svg viewBox="0 0 520 330" class="flowsvg">
   <path id="ef-sg" class="efl" d="M260 92 C 260 170, 120 170, 98 214"/><path id="ef-sh" class="efl" d="M260 92 C 260 170, 400 170, 422 214"/><path id="ef-gh" class="efl" d="M140 260 H380"/>
   <path id="ef-sg-a" class="efa sol" d="M260 92 C 260 170, 120 170, 98 214"/><path id="ef-sh-a" class="efa sol" d="M260 92 C 260 170, 400 170, 422 214"/><path id="ef-gh-a" class="efa grid" d="M140 260 H380"/>
   <g class="enode solar" transform="translate(260 52)"><circle r="44"/><text y="-6" class="en">Saulė</text><text y="16" class="ev" id="en-solar">—</text></g>
   <g class="enode gridn" transform="translate(92 260)"><circle r="48"/><text y="-14" class="en">Tinklas</text><text y="6" class="ev sm" id="en-gin">—</text><text y="26" class="ev sm out" id="en-gout">—</text></g>
   <g class="enode home" transform="translate(428 260)"><circle r="48" class="hbase"/><circle r="48" class="hring sol" id="hr-sol" pathLength="100" transform="rotate(-90)"/><circle r="48" class="hring grid" id="hr-grid" pathLength="100" transform="rotate(-90)"/><text y="-10" class="en">Namai</text><text y="12" class="ev" id="en-home">—</text><text y="30" class="en sm" id="en-avg"></text></g>
   <text x="180" y="196" class="efv" id="ev-sg" text-anchor="middle"></text><text x="340" y="196" class="efv" id="ev-sh" text-anchor="middle"></text><text x="260" y="250" class="efv" id="ev-gh" text-anchor="middle"></text>
  </svg>
  <p class="hint" id="eHint" hidden></p></article>
 <article class="card egauges d2"><h2>Rodikliai</h2>
  <div class="egs">${gauge('self', 'Saulės suvartota pačių', 'pagamintos energijos dalis, sunaudota namuose')}${gauge('suff', 'Savarankiškumas', 'namų poreikio dalis, padengta saule')}${gauge('neut', 'Tinklo balansas', 'atiduota į tinklą minus paimta')}</div></article>
</div>
<article class="card" style="margin-top:20px"><div class="heading"><h2>Šaltiniai</h2><span class="unit" data-plabel="prev"></span></div><div id="eSources"></div></article>
</section>
<section data-tab="el" ${this._subTab('energy', ET) === 'el' ? '' : 'hidden'}>
<article class="card chart-card"><div class="heading"><h2>Elektros suvartojimas</h2><span class="unit" data-bunit="euse"></span></div>
 <div class="legend"><span style="--c:var(--blue)">Iš tinklo</span><span style="--c:var(--gold)">Saulė namams</span><span style="--c:#c9a7ff">Į tinklą</span></div>
 <div class="chart tall" data-chart="euse"></div></article>
<article class="card chart-card"><div class="heading"><h2>Saulės gamyba</h2><span class="unit" data-bunit="esol"></span></div>
 <div class="legend"><span style="--c:var(--gold)">Pagaminta</span><span style="--c:var(--primary)">Prognozė</span></div>
 <div class="chart" data-chart="esol"></div></article>
</section>
${sec('dev', `<div class="lower-grid devgrid">
 <article class="card"><div class="heading"><h2>Prietaisai</h2><span class="unit" id="eDevSum"></span></div><div id="eDevs"></div></article>
 <article class="card chart-card"><div class="heading"><h2>Prietaisų suvartojimas</h2><span class="unit" data-bunit="edev"></span></div>
 <div class="legend" id="eDevLegend"></div><div class="chart" data-chart="edev"></div></article>
</div>`)}
${sec('water', '<div id="eWaterWrap"></div><div class="empty" id="eWaterEmpty" hidden>Šiuo laikotarpiu vandens duomenų nėra.</div>')}`;
  }

  async _fillEnergy(P, tok) {
    const root = this.shadowRoot;
    const pr = await this._energyPrefs();
    if (tok !== this._ptok) return;
    if (!pr) { root.getElementById('eSources').innerHTML = '<div class="empty">Nepavyko nuskaityti Energy nustatymų (energy/get_prefs).</div>'; return; }
    const E = this._energyIds(pr);
    const ids = [...E.solar, ...E.gin, ...E.gout, ...E.bin, ...E.bout, ...E.devs.map((d) => d.stat_consumption), ...E.water.map((d) => d.stat_consumption)];
    const { cur, prev } = await this._two(ids, P);
    if (tok !== this._ptok) return;
    const sum = (o, list) => { const v = list.map((id) => o[id]?.change).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) : NaN; };
    const calc = (o) => {
      const S = sum(o, E.solar), G = sum(o, E.gin), X = sum(o, E.gout);
      const s = Number.isFinite(S) ? S : 0, g = Number.isFinite(G) ? G : 0, x = Number.isFinite(X) ? X : 0;
      const sg = Math.min(x, s), sh = Math.max(0, s - sg), home = g + sh;
      return { S, G, X, sg, sh, home, self: s > 0.01 ? sh / s : NaN, suff: home > 0.01 ? sh / home : NaN, neut: x - g, has: Number.isFinite(S) || Number.isFinite(G) };
    };
    const a = calc(cur), b = calc(prev);
    const f = (v) => (Number.isFinite(v) ? fmtS(v, 'kWh') : '—');
    // compact for the diagram and gauges: 37 244 kWh → 37,2 MWh
    const fe = (v) => { if (!Number.isFinite(v)) return '—'; const a2 = Math.abs(v); return a2 >= 1000 ? nf(v / 1000, a2 >= 10000 ? 1 : 2) + ' MWh' : nf(v, a2 < 10 ? 1 : 0) + ' kWh'; };
    const set = (id, t) => { const el = root.getElementById(id); if (el) el.textContent = t; };
    set('en-solar', fe(a.S)); set('en-gin', '→ ' + fe(a.G)); set('en-gout', '← ' + fe(a.X)); set('en-home', fe(a.home));
    { const days = (Math.min(P.e, Date.now()) - P.s) / 864e5; set('en-avg', days > 1.5 && a.home > 0 ? nf(a.home / days, a.home / days < 10 ? 1 : 0) + ' kWh/d.' : ''); }
    set('ev-sg', a.sg > 0.005 ? fe(a.sg) : ''); set('ev-sh', a.sh > 0.005 ? fe(a.sh) : ''); set('ev-gh', a.G > 0.005 ? fe(a.G) : '');
    // shrink any label that is still wider than its circle
    root.querySelectorAll('.enode .ev').forEach((t) => { t.style.fontSize = ''; try { const max = t.classList.contains('sm') ? 78 : 76; let fsz = parseFloat(getComputedStyle(t).fontSize); while (t.getComputedTextLength() > max && fsz > 9) { fsz -= 1; t.style.fontSize = fsz + 'px'; } } catch { /* not rendered yet */ } });
    const flow = (k, v) => { const el = root.getElementById(`ef-${k}-a`); if (!el) return; el.classList.toggle('off', !(v > 0.005)); const r = a.home + a.S || 1; el.style.setProperty('--dur', (Math.max(0.7, 3 - (v / r) * 3)).toFixed(2) + 's'); el.style.strokeWidth = (2 + Math.min(1, v / r) * 6).toFixed(1); };
    flow('sg', a.sg); flow('sh', a.sh); flow('gh', a.G);
    const hs = root.getElementById('hr-sol'), hg = root.getElementById('hr-grid');
    if (hs && hg && a.home > 0) { const ps = (a.sh / a.home) * 100; hs.style.strokeDasharray = `${ps} ${100 - ps}`; hg.style.strokeDasharray = `${100 - ps} ${ps}`; hg.style.strokeDashoffset = String(-ps); }
    const gauge = (k, v, txt, col) => {
      const arc = root.getElementById('eg-' + k), t = root.getElementById('egv-' + k);
      if (!arc) return;
      arc.style.strokeDashoffset = String(100 - (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) * 100 : 0));
      arc.style.stroke = col; t.textContent = txt;
      t.style.fontSize = txt.length > 8 ? '20px' : txt.length > 6 ? '24px' : '';
    };
    gauge('self', a.self, Number.isFinite(a.self) ? nf(a.self * 100, 0) + ' %' : '—', 'var(--gold)');
    gauge('suff', a.suff, Number.isFinite(a.suff) ? nf(a.suff * 100, 0) + ' %' : '—', 'var(--primary)');
    const nt = a.neut;
    gauge('neut', 0.5 + 0.5 * Math.max(-1, Math.min(1, nt / Math.max(a.G + a.X, 0.01))), Number.isFinite(nt) && a.has ? (nt >= 0 ? '+' : '−') + fe(Math.abs(nt)) : '—', nt >= 0 ? '#9ee6b0' : 'var(--orange)');
    set('egs-neut', !a.has ? '' : nt >= 0 ? 'daugiau atiduota nei paimta' : 'daugiau paimta nei atiduota');
    // ESO data arrives with a delay – say until when the grid is known
    const hint = root.getElementById('eHint');
    if (hint) {
      const lastG = Math.max(0, ...E.gin.map((id) => cur[id]?.last || 0));
      const lag = E.gin.length && P.e > Date.now() - 3600e3 && (!lastG || lastG < Date.now() - 3 * 3600e3);
      const gl = Object.values(cur).reduce((x, o) => x + (o.glitch || 0), 0);
      hint.hidden = !lag && !gl;
      if (!lag && gl) hint.textContent = `Praleista ${gl} ${pl(gl, 'klaidingas statistikos įrašas', 'klaidingi statistikos įrašai', 'klaidingų statistikos įrašų')} (skaitiklio nusinulinimas ar šuolis) – HA Energy juos įskaičiuoja.`;
      if (lag) hint.textContent = lastG ? `Tinklo (ESO) duomenys pasiekiami tik iki ${ltD(lastG, 'dt')} – jie importuojami su vėlavimu, todėl namų suvartojimas kol kas neišsamus.` : 'Tinklo (ESO) duomenų šiam laikotarpiui dar nėra – jie importuojami su vėlavimu.';
    }
    // sources table
    const rows = [
      ['Saulė pagamino', a.S, b.S, 'var(--gold)'], ['Paimta iš tinklo', a.G, b.G, 'var(--blue)'], ['Atiduota į tinklą', a.X, b.X, '#c9a7ff'],
      ['Saulės energija namams', a.sh, b.sh, 'var(--gold)'], ['Namų suvartojimas', a.home, b.home, 'var(--orange)'],
    ];
    const chip = (v, p) => { if (!Number.isFinite(v) || !Number.isFinite(p) || Math.abs(p) < 1e-6) return ''; const pct = ((v - p) / Math.abs(p)) * 100; const dir = Math.abs(pct) < 2 ? 0 : pct > 0 ? 1 : -1; return `<span class="dchip" title="${esc(PREV[this._period] + ': ' + f(p))}">${dir > 0 ? '▲' : dir < 0 ? '▼' : '▶'} ${nf(Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)} %</span>`; };
    const es = root.getElementById('eSources');
    if (es) es.innerHTML = rows.map(([l, v, p, c]) => `<div class="row sumrow" style="--c:${c}"><span>${esc(l)}</span><span class="rv">${chip(v, p)}<b class="val" style="color:var(--text)">${esc(f(v))}</b></span></div>`).join('');
    // devices
    const PAL = ['#f5c56b', '#ffb38a', '#5dd5fb', '#b5c4ff', '#ffb1c8', '#9ee6b0', '#c9a7ff', '#7fd1c7', '#e6c3a1'];
    const devs = E.devs.map((d, i) => ({ id: d.stat_consumption, name: d.name || this._name(d.stat_consumption), color: PAL[i % PAL.length], v: cur[d.stat_consumption]?.change, p: prev[d.stat_consumption]?.change }));
    const tracked = devs.reduce((s2, d) => s2 + (Number.isFinite(d.v) ? d.v : 0), 0);
    const untracked = a.home - tracked;
    const list = [...devs].sort((x, y) => (y.v || 0) - (x.v || 0));
    if (a.home > 0.05 && untracked > 0.05) list.push({ name: 'Nesekama', color: '#5b6480', v: untracked, untracked: true });
    const mxd = Math.max(0.001, ...list.map((d) => d.v || 0));
    const ed = root.getElementById('eDevs');
    if (ed) ed.innerHTML = list.length ? list.map((d) => `<div class="edev ${d.untracked ? 'un' : ''}" ${d.id ? `data-more="${esc(d.id)}"` : ''}><div class="edh"><span><i style="background:${d.color}"></i>${esc(d.name)}</span><span>${chip(d.v, d.p)}<b>${esc(f(d.v))}</b>${a.home > 0 && Number.isFinite(d.v) ? `<small>${nf((d.v / a.home) * 100, 0)} %</small>` : ''}</span></div><div class="bar" style="--c:${d.color}"><i style="width:${Number.isFinite(d.v) ? Math.max(1, (d.v / mxd) * 100) : 0}%"></i></div></div>`).join('') : '<div class="empty">Energy nustatymuose prietaisų nėra.</div>';
    ed?.querySelectorAll('[data-more]').forEach((el) => el.onclick = () => this._more(el.dataset.more));
    set('eDevSum', a.home > 0 ? `sekama ${nf(Math.min(100, (tracked / a.home) * 100), 0)} % suvartojimo` : '');
    const lg = root.getElementById('eDevLegend');
    if (lg) lg.innerHTML = devs.map((d) => `<span style="--c:${d.color}">${esc(d.name)}</span>`).join('');
    // charts
    const ts = bucketList(P.s, P.e, P.bucket);
    const bget = (id) => ts.map((t) => cur[id]?.b.get(t)?.change ?? NaN);
    const bsum = (list2) => ts.map((_, i) => { const v = list2.map((id) => bget(id)[i]).filter(Number.isFinite); return v.length ? v.reduce((x, y) => x + y, 0) : NaN; });
    const S = bsum(E.solar), G = bsum(E.gin), X = bsum(E.gout);
    const SH = ts.map((_, i) => (Number.isFinite(S[i]) ? Math.max(0, S[i] - Math.min(S[i], X[i] || 0)) : NaN));
    this._bunit('euse', P); this._bunit('esol', P); this._bunit('edev', P);
    const cu = root.querySelector('[data-chart="euse"]');
    if (cu) this._bars(cu, P, ts, [{ label: 'Iš tinklo', color: '#b5c4ff', vals: G }, { label: 'Saulė namams', color: '#f5c56b', vals: SH }, { label: 'Į tinklą', color: '#c9a7ff', vals: X }], { groups: [[0, 1]], neg: [2], unit: 'kWh', empty: 'Energy nustatymuose nėra tinklo ar saulės šaltinių.' });
    let fc = null;
    try { fc = P.e > Date.now() - 864e5 ? await this._forecast() : null; } catch { fc = null; }
    if (tok !== this._ptok) return;
    const FC = fc ? ts.map((t) => { let v = 0, any = false; for (const [k, wh] of fc) { if (bucketStart(k, P.bucket) === t) { v += wh / 1000; any = true; } } return any ? v : NaN; }) : null;
    const cs = root.querySelector('[data-chart="esol"]');
    if (cs) this._bars(cs, P, ts, [{ label: 'Pagaminta', color: '#f5c56b', vals: S }], { unit: 'kWh', line: FC && FC.some(Number.isFinite) ? { label: 'Prognozė', color: '#5dd5fb', vals: FC } : null, empty: 'Saulės šaltinio Energy nustatymuose nėra.' });
    const cd = root.querySelector('[data-chart="edev"]');
    if (cd) this._bars(cd, P, ts, devs.map((d) => ({ label: d.name, color: d.color, vals: bget(d.id) })), { groups: [devs.map((_, i) => i)], unit: 'kWh', empty: 'Energy nustatymuose prietaisų nėra.' });
    // water
    const ww = root.getElementById('eWaterWrap');
    const wHas = E.water.some((d) => cur[d.stat_consumption]?.change > 0);
    const wt = root.getElementById('eWaterTab'); if (wt) wt.hidden = !E.water.length;
    const we = root.getElementById('eWaterEmpty'); if (we) we.hidden = wHas || !E.water.length;
    if (ww && !wHas) ww.innerHTML = '';
    if (ww && E.water.length && wHas) {
      if (!ww.firstChild) ww.innerHTML = `<div class="sumhead"><h2>Vanduo</h2><span id="eWaterSum"></span></div><div class="lower-grid"><article class="card chart-card"><div class="heading"><h2>Vandens suvartojimas</h2><span class="unit" data-bunit="ewat"></span></div><div class="chart" data-chart="ewat"></div></article><article class="card" id="eWaterList"></article></div>`;
      const wv = E.water.map((d, i) => ({ id: d.stat_consumption, name: d.name || this._name(d.stat_consumption), color: ['#5dd5fb', '#7fd1c7', '#b5c4ff'][i % 3], v: cur[d.stat_consumption]?.change, p: prev[d.stat_consumption]?.change, unit: this._unit(d.stat_consumption) || 'L' }));
      const wl = root.getElementById('eWaterList');
      if (wl) wl.innerHTML = `<h2>Iš viso</h2>` + wv.map((d) => `<div class="row sumrow" style="--c:${d.color}"><span>${esc(d.name)}</span><span class="rv">${chip(d.v, d.p)}<b class="val" style="color:var(--text)">${Number.isFinite(d.v) ? esc(fmtS(d.v, d.unit)) : '—'}</b></span></div>`).join('');
      const el = root.querySelector('[data-chart="ewat"]');
      const bu = root.querySelector('[data-bunit="ewat"]'); if (bu) bu.textContent = `${this._pLabel()} · ${wv[0].unit} per ${{ hour: 'valandą', day: 'dieną', month: 'mėnesį' }[P.bucket]}`;
      if (el) this._bars(el, P, ts, wv.map((d) => ({ label: d.name, color: d.color, vals: bget(d.id) })), { unit: wv[0].unit });
    }
  }

  async _forecast() {
    if (this._fc && Date.now() - this._fc.t < 900e3) return this._fc.d;
    const r = await this._hass.callWS({ type: 'energy/solar_forecast' });
    const m = new Map();
    for (const v of Object.values(r || {})) for (const [k, wh] of Object.entries(v.wh_hours || {})) { const t = Date.parse(k); m.set(t, (m.get(t) || 0) + wh); }
    this._fc = { t: Date.now(), d: m };
    return m;
  }

  /* ----------------------------------------------------------------- labs */
  _labsData() {
    const S = this._hass.states, ids = Object.keys(S);
    const rx = (p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const find = (re) => ids.find((i) => re.test(i));
    const guests = [];
    for (const id of ids) {
      const m = id.match(/^sensor\.(.+)_cpu_usage$/);
      if (!m) continue;
      const p = m[1];
      if (!S[`sensor.${p}_memory_usage_percentage`] && !S[`sensor.${p}_memory_usage`]) continue;
      const g = {
        p, cpu: id, mem: `sensor.${p}_memory_usage_percentage`, memU: `sensor.${p}_memory_usage`, memM: `sensor.${p}_max_memory_usage`,
        disk: `sensor.${p}_disk_usage`, diskM: `sensor.${p}_max_disk_usage`, cores: `sensor.${p}_max_cpu`,
        netIn: `sensor.${p}_network_input`, netOut: `sensor.${p}_network_output`,
        status: find(new RegExp(`^sensor\\.${rx(p)}_status(_\\d+)?$`)) || find(new RegExp(`^binary_sensor\\.${rx(p)}_status(_\\d+)?$`)),
        bstatus: find(new RegExp(`^binary_sensor\\.${rx(p)}_status(_\\d+)?$`)),
        uptime: find(new RegExp(`^sensor\\.${rx(p)}_uptime(_\\d+)?$`)),
        node: !!(S[`sensor.${p}_last_backup`] || S[`binary_sensor.${p}_backup_status`]),
        lastBackup: S[`sensor.${p}_last_backup`] ? `sensor.${p}_last_backup` : '', backupDur: S[`sensor.${p}_backup_duration`] ? `sensor.${p}_backup_duration` : '', backupOk: S[`binary_sensor.${p}_backup_status`] ? `binary_sensor.${p}_backup_status` : '',
      };
      const fn = (g.status && S[g.status]?.attributes?.friendly_name) || S[id].attributes.friendly_name || p;
      g.name = fn.replace(/\s*(Būsena|Status|CPU naudojimas|CPU usage)$/i, '').trim() || p;
      guests.push(g);
    }
    guests.sort((a, b) => (b.node - a.node) || a.name.localeCompare(b.name));
    const storage = ids.filter((i) => /^sensor\.storage_.+_storage_usage_percentage$/.test(i)).map((i) => {
      const p = i.slice('sensor.storage_'.length, -'_storage_usage_percentage'.length);
      const fn = S[i].attributes.friendly_name || p;
      return { pct: i, used: `sensor.storage_${p}_used_storage`, total: `sensor.storage_${p}_total_storage`, name: (fn.match(/\(([^)]+)\)/) || [0, p])[1] };
    });
    for (const i of ids.filter((x) => /^sensor\..+_used_storage$/.test(x) && !x.startsWith('sensor.storage_'))) {
      const base = i.slice(0, -'_used_storage'.length);
      const tot = S[base + '_total_available_storage'] ? base + '_total_available_storage' : S[base + '_total_storage'] ? base + '_total_storage' : '';
      if (tot) storage.push({ pct: '', used: i, total: tot, name: (S[i].attributes.friendly_name || i).replace(/\s*(Naudota saugykla|Used storage)$/i, '') });
    }
    const ent = this._hass.entities || {};
    const updates = ids.filter((i) => i.startsWith('update.')).map((i) => {
      const st = S[i], a = st.attributes, fn = a.friendly_name || i, plat = ent[i]?.platform;
      const cat = /home_assistant_(core|supervisor|operating_system)_update$/.test(i) ? 'Home Assistant'
        : /_firmware$/.test(i) || /Programinė-techninė įranga$|Firmware$/i.test(fn) ? 'Įrenginių programinė įranga'
          : plat === 'hassio' || /\sAtnaujinimas$/.test(fn) ? 'Papildiniai'
            : 'HACS ir integracijos';
      return { id: i, cat, on: st.state === 'on', name: fn.replace(/\s*(Atnaujinimas|Programinė-techninė įranga|Firmware|Update)$/i, '').trim(), inst: a.installed_version, latest: a.latest_version, busy: !!a.in_progress, canInstall: !!((a.supported_features || 0) & 1), na: st.state === 'unavailable' };
    }).sort((a, b) => (b.on - a.on) || a.name.localeCompare(b.name));
    const backup = {
      last: find(/^sensor\.backup_last_successful_automatic_backup$/), next: find(/^sensor\.backup_next_scheduled_automatic_backup$/),
      size: find(/^sensor\.backup_.*(dydis|size)$/), state: find(/^sensor\.backup_backup_manager_state$/),
    };
    return { guests, storage, updates, backup };
  }

  _v_labs() {
    const L = this._labsData();
    const node = L.guests.find((g) => g.node) || null;
    const vms = L.guests.filter((g) => g !== node);
    this._labs = { L, node, vms };
    const ring = (k, l) => `<div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="rtrack"/><circle cx="60" cy="60" r="50" class="rarc" id="ring-${k}" pathLength="100" transform="rotate(-90 60 60)"/><text x="60" y="62" text-anchor="middle" class="rt" id="ringv-${k}">—</text><text x="60" y="82" text-anchor="middle" class="rl">${l}</text></svg><small id="rings-${k}"></small></div>`;
    const top = (k, l, color, d, more = '') => `<article class="card kpi c-${color} ${d}" id="lt-${k}" ${more ? `data-more="${esc(more)}"` : ''}><div class="label">${l}</div><div class="kv"><b>—</b><small></small></div><div class="ks"></div></article>`;
    const mbar = (k, i, l) => `<div class="mbar"><span>${l}</span><div class="bar"><i data-gbar="${k}" data-g="${i}"></i></div><b data-gv="${k}" data-g="${i}">—</b></div>`;
    const LT = ['srv', 'upd', 'tools'], sec = (k, h) => this._sec('labs', k, LT, h);
    return `${this._tabs('labs', [['srv', 'Serveris'], ['upd', 'Atnaujinimai'], ['tools', 'Įrankiai']])}
<section data-tab="srv" ${this._subTab('labs', LT) === 'srv' ? '' : 'hidden'}>
<div class="labs-top">
 ${top('node', 'Proxmox', 'sage', 'd1', node?.status)}
 ${top('guests', 'Virtualios mašinos', 'blue', 'd2')}
 ${top('upd', 'Atnaujinimai', 'gold', 'd3')}
 ${top('bak', 'Atsarginė kopija', 'orange', 'd4', L.backup.last)}
</div>
${node ? `<article class="card nodecard d2" data-more="${esc(node.cpu)}"><div class="heading"><h2>Mazgas · ${esc(node.name)}</h2><span class="unit" id="nodeUp"></span></div>
 <div class="node"><div class="rings">${ring('cpu', 'CPU')}${ring('mem', 'RAM')}${ring('disk', 'Diskas')}</div>
  <div class="nodespark"><div class="label">CPU · 24 val.</div><div class="spark big" data-spark-id="${esc(node.cpu)}" data-hours="24" data-color="#5dd5fb"></div>
  <div class="label">RAM · 24 val.</div><div class="spark big" data-spark-id="${esc(node.mem)}" data-hours="24" data-color="#b5c4ff"></div></div></div></article>` : `<article class="card"><div class="empty">Proxmox integracija nerasta. Įdiek „Proxmox VE“ integraciją (HACS) – mazgas, VM ir saugyklos atsiras čia automatiškai.</div></article>`}
${vms.length ? `<div class="sumhead"><h2>Virtualios mašinos ir konteineriai</h2><span id="gCount"></span></div>
<div class="guests">${vms.map((g, i) => `<article class="card guest d${(i % 6) + 1}" data-more="${esc(g.status || g.cpu)}">
 <div class="gh"><i class="dot" data-gdot="${i}"></i><h2>${esc(g.name)}</h2><span class="gup" data-gup="${i}"></span></div>
 ${mbar('cpu', i, 'CPU')}${mbar('mem', i, 'RAM')}${mbar('disk', i, 'Diskas')}
 <div class="gnet" data-gnet="${i}"></div></article>`).join('')}</div>` : ''}
<div class="lower-grid">
  <article class="card"><h2>Saugyklos</h2><div id="storList">${L.storage.length ? '' : '<div class="empty">Saugyklų sensorių nerasta.</div>'}</div></article>
  <article class="card"><h2>Atsarginės kopijos</h2><div id="bakList"></div></article>
</div>
</section>
${sec('upd', '<article class="card wide"><div class="heading"><h2>Atnaujinimai</h2><span class="unit" id="updCount"></span></div><div id="updList"></div></article>')}
${sec('tools', this._v_tools())}`;
  }

  /** Restart-type buttons of devices (Shelly, ESPHome, UniFi, Proxmox …). */
  _restartButtons() {
    const S = this._hass.states, dev = this._hass.devices || {}, ent = this._hass.entities || {}, areas = this._hass.areas || {};
    return Object.keys(S).filter((i) => i.startsWith('button.') && (S[i].attributes.device_class === 'restart' || /_(restart|reboot|perkrauti|perkrovimas)(_\d+)?$/.test(i)))
      .map((i) => {
        const e = ent[i], d = e?.device_id && dev[e.device_id], area = (e?.area_id && areas[e.area_id]?.name) || (d?.area_id && areas[d.area_id]?.name) || '';
        const name = (d && (d.name_by_user || d.name)) || (S[i].attributes.friendly_name || i).replace(/\s*(Restart|Reboot|Perkrauti|Perkrovimas)$/i, '');
        return { id: i, name, sub: [area, e?.platform].filter(Boolean).join(' · '), na: S[i].state === 'unavailable' };
      })
      .sort((x, y) => x.name.localeCompare(y.name, 'lt'));
  }

  /** Heat-pump COP tools, next to the numbers they change. */
  _copMenu() {
    const copIds = Object.keys(this.config.slots || {}).filter((k) => /^hp_(cop|scop)_/.test(k)).map((k) => this._slot(k)).filter((i) => this._st(i));
    const hasMeters = !!(this._st('sensor.vitocal_el_heating_month') && this._st('sensor.e3_vitocal_heating_electricity_consumption_this_month'));
    return `<div class="menuwrap"><button class="icon-btn mbtn" id="copMenuBtn" aria-haspopup="menu" aria-expanded="false" aria-label="COP veiksmai">⋯</button>
 <div class="menu" id="copMenu" role="menu" hidden>
  <button role="menuitem" data-tool="cop" ${copIds.length ? '' : 'disabled'}><b>Perskaičiuoti COP</b><small>paketo jutikliai ir statistika</small></button>
  <button role="menuitem" data-tool="vicare"><b>Atnaujinti ViCare duomenis</b><small>naujausia elektra ir temperatūros</small></button>
  ${hasMeters ? '<button role="menuitem" data-tool="calib" data-confirm="1"><b class="cl">Sulyginti su Viessmann</b><small>šildymo skaitikliai nuo mėnesio pradžios</small></button>' : ''}
 </div></div>`;
  }

  _v_tools() {
    const s = (k) => this._slot(k);
    const copIds = Object.keys(this.config.slots || {}).filter((k) => /^hp_(cop|scop)_/.test(k)).map(s).filter((i) => this._st(i));
    const hasMeters = !!(this._st('sensor.vitocal_el_heating_month') && this._st('sensor.e3_vitocal_heating_electricity_consumption_this_month'));
    const btns = this._restartButtons();
    const row = (title, sub, btn) => `<div class="upd tool"><div class="un"><b>${title}</b><small>${sub}</small></div>${btn}</div>`;
    void copIds; void hasMeters;
    return `<div class="lower-grid tools">
 <div class="stack">
  <article class="card"><h2>Home Assistant</h2>
   ${row('Tikrinti konfigūraciją', 'Patikrina YAML prieš perkraunant', '<button class="mini" data-tool="check">Tikrinti</button>')}
   ${row('Perkrauti YAML', 'Šablonai, automatizacijos, skriptai – be pilno perkrovimo', '<button class="mini" data-tool="reload" data-confirm="1">Perkrauti</button>')}
   ${row('Perkrauti Home Assistant', 'Pilnas perkrovimas, apie minutę nepasiekiama', '<button class="mini" data-tool="restart" data-confirm="1">Perkrauti</button>')}
   <p class="hint" id="haMsg" hidden></p></article>
 </div>
 <article class="card"><div class="heading"><h2>Įrenginių perkrovimas</h2><span class="unit">${btns.length || ''}</span></div>
  <div id="rbList">${btns.length ? btns.map((b, i) => `<div class="upd ${i >= 10 ? 'more' : ''}" data-uinfo="${esc(b.id)}" ${i >= 10 ? 'hidden' : ''}><i class="dot ${b.na ? 'warn' : 'ok'}"></i><div class="un"><b>${esc(b.name)}</b><small>${esc(b.sub)}</small></div><button class="mini" data-press="${esc(b.id)}" ${b.na ? 'disabled' : ''}>Perkrauti</button></div>`).join('') + (btns.length > 10 ? `<button class="mini ghost" id="rbMore">Rodyti visus (${btns.length})</button>` : '') : '<div class="empty">Įrenginių su perkrovimo mygtuku nerasta.</div>'}</div></article>
</div>`;
  }

  async _tool(kind, btn) {
    const s = (k) => this._slot(k), msg = (id, t, bad) => { const el = this.shadowRoot.getElementById(id); if (el) { el.hidden = !t; el.textContent = t; el.classList.toggle('bad', !!bad); } };
    const done = (t) => { btn.disabled = false; btn.textContent = t; setTimeout(() => { btn.innerHTML = btn._label; }, 2500); };
    btn._label = btn._label || btn.innerHTML; btn.disabled = true; btn.textContent = '…';
    try {
      if (kind === 'cop') {
        const ids = Object.keys(this.config.slots || {}).filter((k) => /^hp_(cop|scop)_/.test(k)).map(s).filter((i) => this._st(i));
        if (ids.length) await this._hass.callService('homeassistant', 'update_entity', { entity_id: ids });
        this._copStat = null; this._pCache.clear();
        await this._loadCop(); this._refresh();
        msg('toolMsg', 'COP perskaičiuotas ' + hhmm(new Date()) + '.');
        done('Atlikta');
      } else if (kind === 'vicare') {
        const ids = ['hp_today', 'hp_heating_today', 'hp_dhw_today', 'hp_el_heating_total', 'hp_el_dhw_total', 'hp_supply', 'hp_return', 'hp_outdoor'].map(s).filter((i) => this._st(i));
        await this._hass.callService('homeassistant', 'update_entity', { entity_id: ids });
        msg('toolMsg', 'ViCare duomenų užklausa išsiųsta. Viessmann kartais atsako po kelių minučių.');
        done('Išsiųsta');
      } else if (kind === 'calib') {
        // Heating heat was calibrated from the 1st of the month, so the heating electricity month meter must start there too.
        // The package was installed this month, so its year meters equal the month ones.
        // Hot water heat is only counted since the package was installed – its electricity meters are left as they are.
        const vEl = this._num('sensor.e3_vitocal_heating_electricity_consumption_this_month'), vHeat = this._num('sensor.vitocal_heat_heating_month');
        const sets = [['sensor.vitocal_el_heating_month', vEl], ['sensor.vitocal_el_heating_year', vEl], ['sensor.vitocal_heat_heating_year', vHeat]];
        const out = [];
        for (const [m, v] of sets) {
          if (!this._st(m) || !Number.isFinite(v)) continue;
          await this._hass.callService('utility_meter', 'calibrate', { value: String(v) }, { entity_id: m });
          out.push(`${this._name(m)}: ${nf(v, 1)} kWh`);
        }
        msg('toolMsg', out.length ? 'Sulyginta – ' + out.join(', ') + '. Karšto vandens skaitikliai nekeisti (šiluma skaičiuojama tik nuo paketo įdiegimo).' : 'Nėra ką sulyginti.');
        this._copStat = null; setTimeout(() => this._tool('cop', btn), 3000);
        done('Atlikta');
      } else if (kind === 'check') {
        const r = await this._hass.callApi('POST', 'config/core/check_config');
        const ok = r?.result === 'valid';
        msg('haMsg', ok ? 'Konfigūracija tvarkinga – galima perkrauti.' : 'Klaidos: ' + (r?.errors || 'nežinoma klaida'), !ok);
        done(ok ? 'Tvarkinga' : 'Klaidos');
      } else if (kind === 'reload') {
        await this._hass.callService('homeassistant', 'reload_all', {});
        msg('haMsg', 'YAML perkrautas ' + hhmm(new Date()) + '.');
        done('Atlikta');
      } else if (kind === 'restart') {
        const r = await this._hass.callApi('POST', 'config/core/check_config').catch(() => null);
        if (r && r.result !== 'valid') { msg('haMsg', 'Neperkraunu – konfigūracijoje klaidos: ' + (r.errors || ''), true); done('Klaidos'); return; }
        msg('haMsg', 'Home Assistant perkraunamas…');
        await this._hass.callService('homeassistant', 'restart', {});
      }
    } catch (e) {
      msg(kind === 'cop' || kind === 'vicare' || kind === 'calib' ? 'toolMsg' : 'haMsg', 'Nepavyko: ' + (e?.message || e), true);
      done('Klaida');
    }
  }

  _wireLabs() {
    const list = this.shadowRoot.getElementById('updList');
    if (!list) return;
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-install]');
      if (!b) return;
      e.stopPropagation();
      if (!b.classList.contains('armed')) {
        b.classList.add('armed'); b.textContent = 'Tikrai?';
        clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Atnaujinti'; }, 4000);
        return;
      }
      clearTimeout(b._t); b.disabled = true; b.textContent = 'Diegiama…';
      this._hass.callService('update', 'install', { entity_id: b.dataset.install });
    });
    list.addEventListener('click', (e) => { const r = e.target.closest('[data-uinfo]'); if (r && !e.target.closest('button')) this._more(r.dataset.uinfo); });
    const root = this.shadowRoot;
    const rb = root.getElementById('rbList');
    rb?.addEventListener('click', (e) => {
      const p = e.target.closest('[data-press]');
      if (p) { e.stopPropagation(); this._confirm(p, () => { this._hass.callService('button', 'press', {}, { entity_id: p.dataset.press }); p.textContent = 'Perkraunama'; p.disabled = true; setTimeout(() => { p.disabled = false; p.textContent = 'Perkrauti'; }, 8000); }); return; }
      if (e.target.id === 'rbMore') { rb.querySelectorAll('.upd.more').forEach((r) => { r.hidden = false; }); e.target.remove(); return; }
      const r = e.target.closest('[data-uinfo]'); if (r) this._more(r.dataset.uinfo);
    });
  }

  _refreshLabs() {
    if (!this._labs) return;
    const root = this.shadowRoot, S = this._hass.states, { L, node, vms } = this._labs;
    const n = (id) => this._num(id);
    const top = (k, v, unit, sub, cls = '') => {
      const el = root.getElementById('lt-' + k);
      if (!el) return;
      const kv = el.querySelector('.kv');
      if (typeof v === 'number') { if (Number.isFinite(v)) this._tween(kv, v, unit, false); else this._setText(kv, '—', false); } else this._setText(kv, v, false);
      el.querySelector('.ks').innerHTML = sub;
      el.dataset.state = cls;
    };
    const running = (g) => { const st = g.status && S[g.status]; if (!st) return null; return ['running', 'online', 'on'].includes(st.state); };
    const upt = (g) => { const t = g.uptime && Date.parse(S[g.uptime]?.state); return Number.isFinite(t) && t < Date.now() ? durT(Date.now() - t) : ''; };
    if (node) {
      const ok = running(node);
      top('node', ok === null ? '—' : ok ? 'Veikia' : 'Neprisijungęs', '', node.uptime ? `<span>veikia ${esc(upt(node))}</span>` : '', ok === false ? 'bad' : 'ok');
      const ring = (k, pct, sub) => {
        const a = root.getElementById('ring-' + k), t = root.getElementById('ringv-' + k), sm = root.getElementById('rings-' + k);
        if (!a) return;
        a.style.strokeDashoffset = String(100 - (Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0));
        a.style.stroke = pct > 90 ? 'var(--orange)' : pct > 75 ? 'var(--gold)' : 'var(--primary)';
        t.textContent = Number.isFinite(pct) ? nf(pct, 0) + ' %' : '—';
        sm.textContent = sub;
      };
      const gb = (v) => (Number.isFinite(v) ? nf(v, v < 100 ? 1 : 0) : '—');
      ring('cpu', n(node.cpu), Number.isFinite(n(node.cores)) ? `${nf(n(node.cores), 0)} ${pl(n(node.cores), 'branduolys', 'branduoliai', 'branduolių')}` : '');
      const memPct = Number.isFinite(n(node.mem)) ? n(node.mem) : (n(node.memU) / n(node.memM)) * 100;
      ring('mem', memPct, `${gb(n(node.memU))} iš ${gb(n(node.memM))} GiB`);
      ring('disk', (n(node.disk) / n(node.diskM)) * 100, `${gb(n(node.disk))} iš ${gb(n(node.diskM))} GiB`);
      const up = root.getElementById('nodeUp');
      if (up) up.textContent = node.uptime ? 'veikia ' + upt(node) : '';
    }
    let on = 0;
    vms.forEach((g, i) => {
      const ok = running(g);
      if (ok) on++;
      const dot = root.querySelector(`[data-gdot="${i}"]`);
      if (dot) { dot.className = 'dot ' + (ok === null ? '' : ok ? 'ok' : 'off'); dot.closest('.guest')?.classList.toggle('stopped', ok === false); }
      const u = root.querySelector(`[data-gup="${i}"]`);
      if (u) u.textContent = ok === false ? 'išjungta' : upt(g);
      const memPct = Number.isFinite(n(g.mem)) ? n(g.mem) : (n(g.memU) / n(g.memM)) * 100;
      const vals = { cpu: n(g.cpu), mem: memPct, disk: (n(g.disk) / n(g.diskM)) * 100 };
      for (const k of ['cpu', 'mem', 'disk']) {
        const bar = root.querySelector(`[data-gbar="${k}"][data-g="${i}"]`), v = root.querySelector(`[data-gv="${k}"][data-g="${i}"]`);
        const x = ok === false ? NaN : vals[k];
        if (bar) { bar.style.width = (Number.isFinite(x) ? Math.max(1.5, Math.min(100, x)) : 0) + '%'; bar.style.setProperty('--c', x > 90 ? 'var(--orange)' : x > 75 ? 'var(--gold)' : 'var(--primary)'); }
        if (v) v.textContent = Number.isFinite(x) ? nf(x, 0) + ' %' : '—';
      }
      const net = root.querySelector(`[data-gnet="${i}"]`);
      if (net) net.textContent = ok !== false && Number.isFinite(n(g.netIn)) ? `↓ ${nf(n(g.netIn), 1)} GiB · ↑ ${nf(n(g.netOut), 1)} GiB` : '';
    });
    if (vms.length) {
      top('guests', `${on}/${vms.length}`, '', '<span>veikia</span>');
      const gc = root.getElementById('gCount');
      if (gc) gc.textContent = `${on} iš ${vms.length} veikia`;
    } else top('guests', '—', '', '');
    // updates
    const ups = L.updates.map((u) => ({ ...u, on: S[u.id]?.state === 'on', busy: !!S[u.id]?.attributes?.in_progress, inst: S[u.id]?.attributes?.installed_version, latest: S[u.id]?.attributes?.latest_version }));
    const pend = ups.filter((u) => u.on);
    top('upd', pend.length ? `${pend.length}` : 'Viskas', '', pend.length ? `<span>${pl(pend.length, 'laukia įdiegimo', 'laukia įdiegimo', 'laukia įdiegimo')}</span>` : `<span>atnaujinta · ${ups.length} ${pl(ups.length, 'komponentas', 'komponentai', 'komponentų')}</span>`, pend.length ? 'warn' : 'ok');
    const sig = JSON.stringify(ups.map((u) => [u.id, u.on, u.busy, u.inst, u.latest]));
    const list = root.getElementById('updList');
    if (list && list._sig !== sig) {
      list._sig = sig;
      const openCats = new Set([...list.querySelectorAll('details[open]')].map((d) => d.dataset.cat));
      const row = (u) => `<div class="upd ${u.on ? 'pending' : ''}" data-uinfo="${esc(u.id)}"><i class="dot ${u.on ? 'warn' : 'ok'}"></i><div class="un"><b>${esc(u.name)}</b><small>${esc(u.cat)}</small></div><span class="ver">${u.on ? `${esc(u.inst || '?')} → <b>${esc(u.latest || '?')}</b>` : esc(u.inst || '')}</span>${u.on && u.canInstall ? (u.busy ? '<button class="mini" disabled>Diegiama…</button>' : `<button class="mini" data-install="${esc(u.id)}">Atnaujinti</button>`) : ''}</div>`;
      const cats = [...new Set(ups.filter((u) => !u.on).map((u) => u.cat))];
      list.innerHTML = (pend.length ? pend.map(row).join('') : '<div class="allgood"><span>✓</span>Viskas atnaujinta</div>')
        + cats.map((c) => { const xs = ups.filter((u) => !u.on && u.cat === c); return `<details class="grp" data-cat="${esc(c)}" ${openCats.has(c) ? 'open' : ''}><summary><span>${esc(c)}</span><small>${xs.length} · naujausia versija</small></summary>${xs.map(row).join('')}</details>`; }).join('');
      const uc = root.getElementById('updCount');
      if (uc) uc.textContent = pend.length ? `${pend.length} ${pl(pend.length, 'laukia', 'laukia', 'laukia')}` : `${ups.length} ${pl(ups.length, 'komponentas', 'komponentai', 'komponentų')}`;
    }
    // storage
    const sl = root.getElementById('storList');
    if (sl && L.storage.length) {
      sl.innerHTML = L.storage.map((x) => {
        const used = n(x.used), tot = n(x.total), pct = Number.isFinite(n(x.pct)) ? n(x.pct) : (used / tot) * 100;
        const c = pct > 90 ? 'var(--orange)' : pct > 75 ? 'var(--gold)' : 'var(--primary)';
        return `<div class="row" style="display:block" data-more="${esc(x.pct || x.used)}"><div style="display:flex;justify-content:space-between;gap:10px"><span>${esc(x.name)}</span><span class="ver">${Number.isFinite(used) ? nf(used, used < 100 ? 1 : 0) : '—'} / ${Number.isFinite(tot) ? nf(tot, tot < 100 ? 1 : 0) : '—'} GiB · <b style="color:${c}">${Number.isFinite(pct) ? nf(pct, 0) + ' %' : '—'}</b></span></div><div class="bar" style="--c:${c}"><i style="width:${Number.isFinite(pct) ? Math.min(100, pct) : 0}%"></i></div></div>`;
      }).join('');
      sl.querySelectorAll('[data-more]').forEach((el) => el.onclick = () => this._more(el.dataset.more));
    }
    // backups
    const bl = root.getElementById('bakList');
    if (bl) {
      const ts = (id) => { const t = id && Date.parse(S[id]?.state); return Number.isFinite(t) ? t : NaN; };
      const rows = [];
      const last = ts(L.backup.last), next = ts(L.backup.next);
      if (L.backup.last) rows.push(['Home Assistant', Number.isFinite(last) ? relT(last) : '—', [Number.isFinite(n(L.backup.size)) ? fmtS(n(L.backup.size), 'MiB') : '', Number.isFinite(next) ? 'kita ' + relT(next) : ''].filter(Boolean).join(' · '), Date.now() - last > 2 * 864e5 ? 'warn' : 'ok', L.backup.last]);
      if (node?.lastBackup) { const t = ts(node.lastBackup); rows.push(['Proxmox', Number.isFinite(t) ? relT(t) : '—', [Number.isFinite(n(node.backupDur)) ? 'truko ' + durT(n(node.backupDur) * 60000) : '', node.backupOk ? (S[node.backupOk]?.state === 'on' ? 'pavyko' : 'nepavyko') : ''].filter(Boolean).join(' · '), node.backupOk && S[node.backupOk]?.state !== 'on' ? 'bad' : Date.now() - t > 8 * 864e5 ? 'warn' : 'ok', node.lastBackup]); }
      bl.innerHTML = rows.length ? rows.map(([a, b, c, st, id]) => `<div class="upd" data-more="${esc(id)}"><i class="dot ${st}"></i><div class="un"><b>${esc(a)}</b><small>${esc(c)}</small></div><span class="ver"><b>${esc(b)}</b></span></div>`).join('') : '<div class="empty">Atsarginių kopijų sensorių nerasta.</div>';
      bl.querySelectorAll('[data-more]').forEach((el) => el.onclick = () => this._more(el.dataset.more));
      if (Number.isFinite(last)) top('bak', relT(last), '', `<span>Home Assistant${Number.isFinite(next) ? ' · kita ' + relT(next) : ''}</span>`, Date.now() - last > 2 * 864e5 ? 'warn' : 'ok');
      else top('bak', '—', '', '');
    }
  }

  /* -------------------------------------------------------------- charts */
  async _history(ids, hours) { return this._historyRange(ids, Date.now() - hours * 3600e3, Date.now()); }

  async _historyRange(ids, s0, e0) {
    const live = e0 > Date.now() - 120e3;
    const key = ids.join(',') + '|' + Math.round(s0 / 60e3) + '|' + (live ? 'now' : e0);
    const hit = this._histCache.get(key);
    if (hit && Date.now() - hit.t < (live ? 280000 : 6 * 3600e3)) return hit.data;
    const res = await this._hass.callWS({
      type: 'history/history_during_period',
      start_time: new Date(s0).toISOString(), ...(live ? {} : { end_time: new Date(e0).toISOString() }),
      entity_ids: ids, minimal_response: true, no_attributes: true, significant_changes_only: false,
    });
    const data = {};
    for (const id of ids) {
      data[id] = (res[id] || []).map((p) => [((p.lu ?? p.lc) || 0) * 1000, p.s]);
      const cur = this._st(id);
      if (cur && live) data[id].push([Date.now(), cur.state]);
    }
    this._histCache.set(key, { t: Date.now(), data });
    return data;
  }

  _rangeOf(name, def) { const s = this.shadowRoot.querySelector(`select[data-range="${name}"]`); return s ? +s.value : def; }

  async _drawCharts(fromTimer) {
    const root = this.shadowRoot;
    if (fromTimer) { this._histCache.clear(); this._pCache.clear(); }
    const s = (k) => this._slot(k);
    const P = this._P();
    const jobs = [];
    for (const el of root.querySelectorAll('[data-chart]')) {
      const kind = el.dataset.chart;
      if (kind === 'energy') jobs.push(this._energyBars(el, P));
      if (kind === 'hpbars') jobs.push(this._hpBars(el, P));
      if (kind === 'thermal') jobs.push(this._chart(el, [[s('hp_thermal_heating') || s('hp_thermal'), '#ffb38a', 'Šildymas'], [s('hp_thermal_dhw'), '#b5c4ff', 'Karštas vanduo']], P, s('hp_compressor')));
      if (kind === 'heat') jobs.push(this._chart(el, [[s('hp_hot_water'), '#ffb38a', 'Karštas vanduo'], [s('hp_supply'), '#f5c56b', 'Tiekimas'], [s('hp_outdoor'), '#b5c4ff', 'Lauke']], P, s('hp_compressor')));
      if (kind === 'vent') jobs.push(this._chart(el, [[s('hrv_supply_temp'), '#f5c56b', 'Į kambarius'], [s('hrv_outdoor'), '#b5c4ff', 'Lauke'], [s('hrv_exhaust_temp'), '#88d1ec', 'Laukan']], P));
      if (kind === 'hist') jobs.push(this._histView(el));
      // energy charts are drawn by _fillEnergy (they share one statistics request)
    }
    const sparks = [...root.querySelectorAll('[data-spark],[data-spark-id]')];
    if (sparks.length) jobs.push(this._sparks(sparks));
    if (fromTimer) jobs.push(this._fillPeriod());
    await Promise.allSettled(jobs);
  }

  _bunit(name, P) {
    const el = this.shadowRoot.querySelector(`[data-bunit="${name}"]`);
    if (el) el.textContent = `${this._pLabel()} · kWh per ${{ hour: 'valandą', day: 'dieną', month: 'mėnesį' }[P.bucket]}`;
  }

  async _energyBars(el, P) {
    const s = (k) => this._slot(k);
    const solarId = s('solar_energy') || s('solar_today'), hpId = s('hp_today');
    this._bunit('energy', P);
    const d = await this._pfetch([solarId, hpId], P.s, P.e, P.bucket);
    const ts = bucketList(P.s, P.e, P.bucket);
    const get = (id) => ts.map((t) => d[id]?.b.get(t)?.change ?? NaN);
    this._bars(el, P, ts, [{ label: 'Saulė', color: '#f5c56b', vals: get(solarId) }, { label: 'Šilumos siurblys', color: '#b5c4ff', vals: get(hpId) }], { groups: [[0], [1]], unit: 'kWh' });
  }

  async _hpBars(el, P) {
    const s = (k) => this._slot(k);
    this._bunit('hp', P);
    const ids = [s('hp_heating_today'), s('hp_dhw_today'), s('hp_heat_heating'), s('hp_heat_dhw')];
    const d = await this._pfetch(ids, P.s, P.e, P.bucket);
    const ts = bucketList(P.s, P.e, P.bucket);
    const get = (id) => ts.map((t) => d[id]?.b.get(t)?.change ?? NaN);
    const hh = get(ids[2]), hd = get(ids[3]);
    const heat = ts.map((_, i) => (Number.isFinite(hh[i]) || Number.isFinite(hd[i]) ? (hh[i] || 0) + (hd[i] || 0) : NaN));
    const eh = get(ids[0]), ed = get(ids[1]);
    this._bars(el, P, ts, [{ label: 'Šildymui', color: '#f5c56b', vals: eh }, { label: 'Karštam vandeniui', color: '#ffb38a', vals: ed }], {
      groups: [[0, 1]], unit: 'kWh', line: { label: 'Šiluma', color: '#5dd5fb', vals: heat },
      extra: (i) => { const e = (eh[i] || 0) + (ed[i] || 0); return heat[i] > 0 && e > 0.05 ? `COP ${nf(heat[i] / e, 1)}` : ''; },
    });
  }

  /** Bar chart per bucket: groups of stacked series side by side, optional line on top. */
  _bars(el, P, ts, series, opt = {}) {
    const W = Math.max(300, Math.round(el.clientWidth || 800)), H = Math.max(160, Math.round(el.clientHeight || 230)), X0 = 40, X1 = W - 8, Y0 = 14, Y1 = H - 26;
    const groups = opt.groups || [series.map((_, i) => i)];
    const neg = opt.neg || [];
    const totals = groups.map((g) => ts.map((_, i) => g.reduce((a, k) => a + (Number.isFinite(series[k].vals[i]) ? Math.max(0, series[k].vals[i]) : 0), 0)));
    const negT = ts.map((_, i) => neg.reduce((a, k) => a + (Number.isFinite(series[k].vals[i]) ? Math.max(0, series[k].vals[i]) : 0), 0));
    const lineVals = opt.line ? opt.line.vals.filter(Number.isFinite) : [];
    let mx = Math.max(0, ...totals.flat(), ...lineVals), mn = Math.max(0, ...negT);
    if (!(mx > 0) && !(mn > 0)) { el.innerHTML = `<div class="empty">Šiam laikotarpiui duomenų nėra.<br><small>${esc(opt.empty || 'Reikia sensorių su ilgalaike statistika (state_class).')}</small></div>`; return; }
    const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((x) => (mx + mn) / x <= 4) || 10000;
    mx = Math.ceil(mx / step) * step; mn = Math.ceil(mn / step) * step;
    const n = ts.length, slot = (X1 - X0) / n, gw = (slot * 0.74) / groups.length, gap = slot * 0.13;
    const y = (v) => Y1 - ((v + mn) / (mx + mn)) * (Y1 - Y0);
    let svg = '';
    for (let v = -mn; v <= mx + 1e-9; v += step) svg += `<line x1="${X0}" x2="${X1}" y1="${y(v)}" y2="${y(v)}" stroke="#414659" stroke-opacity="${Math.abs(v) < 1e-9 ? 1 : 0.6}"/><text x="${X0 - 6}" y="${y(v) + 4}" text-anchor="end">${nf(Math.abs(v), step < 1 ? 1 : 0)}</text>`;
    ts.forEach((_, i) => {
      let base = 0;
      for (const k of neg) {
        const v = series[k].vals[i];
        if (!(v > 0)) continue;
        const x = X0 + i * slot + gap, h = Math.max(0.8, (v / (mx + mn)) * (Y1 - Y0));
        svg += `<rect class="b neg" x="${x.toFixed(1)}" y="${y(-base).toFixed(1)}" width="${Math.max(1, slot * 0.74).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, slot / 4).toFixed(1)}" fill="${series[k].color}" style="animation-delay:${Math.min(0.9, i * (0.9 / Math.max(n, 1))).toFixed(2)}s"/>`;
        base += v;
      }
    });
    const delay = (i) => Math.min(0.9, i * (0.9 / Math.max(n, 1)));
    groups.forEach((g, gi) => {
      ts.forEach((_, i) => {
        let base = 0;
        for (const k of g) {
          const v = series[k].vals[i];
          if (!(v > 0)) continue;
          const x = X0 + i * slot + gap + gi * gw, h = Math.max(0.8, (v / (mx + mn)) * (Y1 - Y0));
          svg += `<rect class="b" x="${x.toFixed(1)}" y="${(y(base) - h).toFixed(1)}" width="${Math.max(1, gw - (groups.length > 1 ? 1.5 : 0)).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, gw / 3).toFixed(1)}" fill="${series[k].color}" style="animation-delay:${delay(i).toFixed(2)}s"/>`;
          base += v;
        }
      });
    });
    if (opt.line) {
      const pts = ts.map((_, i) => [X0 + (i + 0.5) * slot, opt.line.vals[i]]).filter(([, v]) => Number.isFinite(v));
      if (pts.length > 1) svg += `<polyline class="draw" pathLength="1" points="${pts.map(([x, v]) => `${x.toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${opt.line.color}" stroke-width="2.2" stroke-linejoin="round"/>`;
      svg += pts.map(([x, v]) => `<circle cx="${x.toFixed(1)}" cy="${y(v).toFixed(1)}" r="${n > 40 ? 1.8 : 3}" fill="${opt.line.color}"/>`).join('');
    }
    const fmt = (t) => {
      const d = new Date(t);
      if (P.bucket === 'hour') return String(d.getHours()).padStart(2, '0');
      if (P.bucket === 'month') return LT_MON[d.getMonth()];
      return d.getDate() === 1 || n <= 8 ? ltD(t) : String(d.getDate());
    };
    const every = Math.max(1, Math.ceil(n / Math.max(3, Math.floor((X1 - X0) / (P.bucket === 'hour' ? 34 : 52)))));
    ts.forEach((t, i) => { if (i % every === 0) svg += `<text x="${(X0 + (i + 0.5) * slot).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(fmt(t))}</text>`; });
    svg += `<rect id="hov" x="0" y="${Y0 - 6}" width="${slot}" height="${Y1 - Y0 + 6}" rx="6" fill="#ffffff" opacity="0" style="pointer-events:none"/>`;
    svg += `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="transparent" class="hit"/>`;
    el.innerHTML = `<svg class="barsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${svg}</svg><div class="tip"></div>`;
    const sv = el.querySelector('svg'), tip = el.querySelector('.tip'), hov = el.querySelector('#hov');
    const lbl = (t) => (P.bucket === 'hour' ? `${ltD(t, 'time')}–${hhmm(new Date(bucketNext(t, 'hour')))}` : P.bucket === 'day' ? ltD(t, 'wday') : ltD(t, 'month'));
    el.querySelector('.hit').addEventListener('pointermove', (e) => {
      const r = sv.getBoundingClientRect();
      const i = Math.max(0, Math.min(n - 1, Math.floor((((e.clientX - r.left) / r.width) * W - X0) / slot)));
      hov.setAttribute('x', X0 + i * slot); hov.setAttribute('opacity', 0.05);
      const rows = series.map((x) => `<div><span style="color:${x.color}">●</span> ${esc(x.label)}: ${Number.isFinite(x.vals[i]) ? nf(x.vals[i], 2) : '—'} ${esc(opt.unit || '')}</div>`);
      if (opt.line) rows.push(`<div><span style="color:${opt.line.color}">●</span> ${esc(opt.line.label)}: ${Number.isFinite(opt.line.vals[i]) ? nf(opt.line.vals[i], 2) : '—'} ${esc(opt.unit || '')}</div>`);
      const ex = opt.extra ? opt.extra(i) : '';
      tip.innerHTML = `<div style="color:var(--muted)">${esc(lbl(ts[i]))}</div>${rows.join('')}${ex ? `<div style="color:var(--primary)">${esc(ex)}</div>` : ''}`;
      tip.style.left = (e.clientX - el.getBoundingClientRect().left) + 'px';
      tip.style.top = (e.clientY - el.getBoundingClientRect().top - 8) + 'px';
      tip.style.opacity = 1;
    });
    el.querySelector('.hit').addEventListener('pointerleave', () => { tip.style.opacity = 0; hov.setAttribute('opacity', 0); });
  }

  async _sparks(els) {
    const idOf = (e) => e.dataset.sparkId || this._slot(e.dataset.spark);
    const byH = new Map();
    for (const e of els) { const id = idOf(e); if (!id || !this._st(id)) continue; const h = +(e.dataset.hours || 6); (byH.get(h) || byH.set(h, new Set()).get(h)).add(id); }
    if (!byH.size) return;
    const hist = {};
    for (const [h, set] of byH) { try { hist[h] = await this._history([...set], h); } catch { /* ignore */ } }
    for (const el of els) {
      const id = idOf(el), h = +(el.dataset.hours || 6);
      const pts = ((hist[h] || {})[id] || []).map(([t, v]) => [t, parseFloat(v)]).filter(([, v]) => Number.isFinite(v));
      if (pts.length < 2) { el.innerHTML = ''; continue; }
      const t0 = Date.now() - h * 3600e3, t1 = Date.now();
      let mn = Math.min(...pts.map((p) => p[1])), mx = Math.max(...pts.map((p) => p[1]));
      if (mn === mx) { mn -= 1; mx += 1; }
      const d = pts.map(([t, v], i) => `${i ? 'L' : 'M'}${(((Math.max(t, t0) - t0) / (t1 - t0)) * 200).toFixed(1)} ${(30 - ((v - mn) / (mx - mn)) * 28).toFixed(1)}`).join(' ');
      el.innerHTML = `<svg class="reveal" viewBox="0 0 200 32" preserveAspectRatio="none"><path d="${d} L200 32 L0 32Z" fill="${el.dataset.color}" opacity=".08"/><path d="${d}" fill="none" stroke="${el.dataset.color}" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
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

  /** Line chart with optional binary band (e.g. compressor). `range` = hours back from now, or a period. */
  async _chart(el, series, range, bandId) {
    series = series.filter(([id]) => id && this._st(id));
    const ids = series.map((s) => s[0]);
    if (!series.length) { el.innerHTML = '<div class="empty">Pasirink sensorius skiltyje „Nustatymai“.</div>'; return null; }
    const t0 = typeof range === 'number' ? Date.now() - range * 3600e3 : range.s;
    const t1 = typeof range === 'number' ? Date.now() : Math.min(range.e, Date.now());
    const hours = (t1 - t0) / 3600e3;
    const useHist = hours <= 74 && t0 > Date.now() - 9.5 * 864e5;
    if (useHist && bandId && this._st(bandId)) ids.push(bandId);
    let hist;
    try {
      if (useHist) hist = await this._historyRange(ids, t0, t1);
      else {
        const d = await this._pfetch(ids, t0, t1, 'day');
        hist = Object.fromEntries(ids.map((id) => [id, d[id]?.rows || []]));
      }
    } catch (e) { el.innerHTML = `<div class="empty">Istorija nepasiekiama: ${esc(e.message || e.code || e)}</div>`; return null; }
    const W = Math.max(300, Math.round(el.clientWidth || 800)), H = Math.max(140, Math.round(el.clientHeight || 230)), X0 = 44, X1 = W - 10, Y0 = 18, Y1 = H - 36;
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
    // round axis: steps of 1/2/2.5/5 × 10ⁿ so the gridlines read 0 · 20 · 40 · 60, not −9 · 12 · 35 · 57
    const raw = (mx - mn) / div / 3, mag = 10 ** Math.floor(Math.log10(raw)), stepU = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw) * div;
    mn = Math.floor(mn / stepU) * stepU; mx = mn + 3 * stepU;
    while (mx < Math.max(...vals)) mx += stepU;
    const nTicks = Math.round((mx - mn) / stepU);
    const axisU = isW ? (div === 1000 ? 'kW' : 'W') : unit;
    const x = (t) => X0 + ((t - t0) / (t1 - t0)) * (X1 - X0);
    const y = (v) => Y0 + ((mx - v) / (mx - mn)) * (Y1 - Y0);
    let svg = '';
    for (let i = 0; i <= nTicks; i++) {
      const yy = Y0 + i * (Y1 - Y0) / nTicks;
      const v = (mx - i * stepU) / div;
      svg += `<line x1="${X0}" x2="${X1}" y1="${yy}" y2="${yy}" stroke="#414659"/><text x="1" y="${yy + 4}">${nf(v, stepU / div < 1 ? (stepU / div < 0.5 ? 2 : 1) : 0)}</text>`;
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
    const fmtT = (t) => (hours > 48 ? ltD(t) : hhmm(new Date(t)));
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
      tip.innerHTML = `<div style="color:var(--muted)">${hours > 48 ? ltD(t, 'dt') : ltD(t, 'time')}</div>` + lines.map((l) => { const v = valueAt(l.pts, t); const f = fmtVal(v, isW ? 'W' : this._unit(l.id)); return `<div><span style="color:${l.color}">●</span> ${esc(l.label)}: ${f.n} ${f.u}</div>`; }).join('');
      tip.style.left = (e.clientX - el.getBoundingClientRect().left) + 'px';
      tip.style.top = (e.clientY - el.getBoundingClientRect().top - 8) + 'px';
      tip.style.opacity = 1;
    });
    el.querySelector('.hit').addEventListener('pointerleave', () => { tip.style.opacity = 0; cross.setAttribute('opacity', 0); });
    return hist;
  }
}

if (!customElements.get('namu-observatorija-panel')) customElements.define('namu-observatorija-panel', NamuObservatorijaPanel);

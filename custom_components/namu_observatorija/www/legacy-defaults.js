/*
 * One-time migration for the install this panel was first written for.
 *
 * Before v0.10.0 the built-in defaults were the layout of one particular house.
 * Installs that never saved some keys (or never saved at all) were silently
 * using that layout. Since v0.10.0 the defaults are empty, so on such an install
 * the old layout is written to storage once, then this file is not loaded again
 * (the stored config gets `layout_migrated: true`).
 *
 * It only runs when most of the entities below actually exist in Home Assistant,
 * so a fresh install never picks any of this up. Safe to delete once every
 * install that used the old defaults has opened the panel on v0.10.0 or later.
 */
const clone = (o) => JSON.parse(JSON.stringify(o));

export const LEGACY_DEFAULTS = {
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

/** True if this Home Assistant looks like the house the old defaults were made for. */
export function looksLikeLegacyHouse(states) {
  const ids = Object.values(LEGACY_DEFAULTS.slots).filter(Boolean);
  const found = ids.filter((id) => states[id]).length;
  return found >= Math.max(10, Math.ceil(ids.length / 2));
}

/** The pre-v0.10.0 merge: stored values over the old house defaults, plus old fix-ups. */
export function legacyMerge(stored) {
  const c = clone(LEGACY_DEFAULTS);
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

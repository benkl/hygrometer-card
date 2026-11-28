// Config normalisation and sensor discovery. Pure functions, no DOM.

export const METRICS = ["temperature", "humidity"];

export const DEFAULTS = {
  title: "",
  hours: 24,
  shared_scale: false,
  show_names: true,
  temperature_color: "orange",
  humidity_color: "light-blue",
};

/** Smallest vertical range per metric, so a flat line stays flat instead of showing sensor noise. */
export const MIN_SPAN = { temperature: 1, humidity: 4 };

/** Decimals shown for the current value. */
export const DECIMALS = { temperature: 1, humidity: 0 };

/**
 * Accepts the full form (`rooms:`) and a shorthand for one room
 * (`temperature:` / `humidity:` / `name:` at the top level).
 */
export function normalizeConfig(config = {}) {
  if (config === null || typeof config !== "object") throw new Error("Invalid configuration");
  const { rooms, temperature, humidity, name, ...rest } = config;
  let list = Array.isArray(rooms) ? rooms : [];
  if (!list.length && (temperature || humidity)) list = [{ name, temperature, humidity }];
  const hours = Number(rest.hours ?? DEFAULTS.hours);
  return {
    ...DEFAULTS,
    ...rest,
    hours: Number.isFinite(hours) ? Math.min(168, Math.max(1, hours)) : DEFAULTS.hours,
    rooms: list
      .filter((r) => r && typeof r === "object")
      .map((r) => {
        const room = {};
        if (r.name) room.name = String(r.name);
        if (r.temperature) room.temperature = String(r.temperature);
        if (r.humidity) room.humidity = String(r.humidity);
        return room;
      })
      .filter((r) => r.temperature || r.humidity),
  };
}

/** HA named colours (`orange`, `light-blue`, `primary` …) or any CSS colour. */
export function colorValue(color, fallback) {
  const c = String(color || fallback || "").trim();
  if (!c) return "currentColor";
  if (c === "primary" || c === "accent") return `var(--${c}-color)`;
  if (/^[a-z]+(-[a-z]+)*$/.test(c)) return `var(--${c}-color, ${c.replace(/-/g, "")})`;
  return c;
}

export function areaName(hass, entityId) {
  const entry = hass?.entities?.[entityId];
  const areaId = entry?.area_id || hass?.devices?.[entry?.device_id]?.area_id;
  return areaId ? hass?.areas?.[areaId]?.name : undefined;
}

export function deviceName(hass, entityId) {
  const device = hass?.devices?.[hass?.entities?.[entityId]?.device_id];
  return device?.name_by_user || device?.name || undefined;
}

/** Display name of a room: configured name, else area, else device, else the sensor's name. */
export function roomName(hass, room) {
  if (room.name) return room.name;
  const id = room.temperature || room.humidity;
  return (
    areaName(hass, id) ||
    deviceName(hass, id) ||
    hass?.states?.[id]?.attributes?.friendly_name ||
    id
  );
}

export function metricOf(hass, entityId) {
  const dc = hass?.states?.[entityId]?.attributes?.device_class;
  return METRICS.includes(dc) ? dc : undefined;
}

/** All temperature/humidity sensors that sit on the same device, one room per device. */
export function pairRooms(hass) {
  const byDevice = new Map();
  for (const [id, state] of Object.entries(hass?.states ?? {})) {
    if (!id.startsWith("sensor.")) continue;
    const metric = metricOf(hass, id);
    const entry = hass?.entities?.[id];
    if (!metric || !entry?.device_id || entry.hidden || entry.entity_category) continue;
    if (state.state === "unavailable" && !byDevice.has(entry.device_id)) continue;
    const room = byDevice.get(entry.device_id) ?? {};
    if (!room[metric]) room[metric] = id;
    byDevice.set(entry.device_id, room);
  }
  return [...byDevice.values()]
    .filter((r) => r.temperature && r.humidity)
    .map((r) => ({ ...r, _sort: roomName(hass, r) }))
    .sort((a, b) => a._sort.localeCompare(b._sort))
    .map(({ _sort, ...r }) => r);
}

/** The humidity sensor on the same device as a temperature sensor (or vice versa). */
export function partnerOf(hass, entityId, metric) {
  const device = hass?.entities?.[entityId]?.device_id;
  if (!device) return undefined;
  return Object.keys(hass.states).find(
    (id) => id !== entityId && hass.entities?.[id]?.device_id === device && metricOf(hass, id) === metric,
  );
}

export function stubConfig(hass) {
  const [first] = pairRooms(hass);
  return { rooms: first ? [first] : [] };
}

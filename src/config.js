// Config normalisation and sensor discovery. Pure functions, no DOM.

export const METRICS = ["temperature", "humidity"];

export const LAYOUTS = ["rows", "combined"];

/**
 * Room colours for the combined chart. Categorical palettes give every room one colour in
 * both charts; `warm_cool` keeps temperature warm and humidity cool (see shade()).
 */
export const PALETTES = {
  benkl: ["#3f7fba", "#de8a4a", "#6fa86b", "#c9533f", "#8c5a9e", "#e0b44f", "#5fb0a3", "#c98aa6", "#8a7a64", "#9aa1a8"],
  vivid: ["#4e79a7", "#f28e2b", "#e15759", "#59a14f", "#b07aa1", "#edc948", "#76b7b2", "#ff9da7", "#9c755f", "#bab0ac"],
  bright: ["#36a2eb", "#ff6384", "#2ecc71", "#ff9f40", "#9966ff", "#ffcd56", "#4bc0c0", "#f06292", "#8d6e63", "#c9cbcf"],
  pastel: ["#a1c9f4", "#ffb482", "#8de5a1", "#ff9f9b", "#d0bbff", "#fffea3", "#b9f2f0", "#fab0e4", "#debb9b", "#cfcfcf"],
  nordic: ["#5e81ac", "#bf616a", "#a3be8c", "#ebcb8b", "#b48ead", "#88c0d0", "#d08770", "#8fbcbb", "#81a1c1", "#d8dee9"],
};
export const PALETTE_NAMES = ["benkl", "vivid", "bright", "pastel", "nordic", "warm_cool"];

export const DEFAULTS = {
  layout: "rows",
  palette: "benkl",
  show_icons: true,
  title: "",
  icon: "mdi:thermometer-water", // shown before the title
  hours: 24,
  shared_scale: false,
  show_names: true,
  temperature_color: "",
  humidity_color: "",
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
    layout: LAYOUTS.includes(rest.layout) ? rest.layout : DEFAULTS.layout,
    palette: PALETTE_NAMES.includes(rest.palette) ? rest.palette : DEFAULTS.palette,
    rooms: list
      .filter((r) => r && typeof r === "object")
      .map((r) => {
        const room = {};
        if (r.name) room.name = String(r.name);
        if (r.icon) room.icon = String(r.icon);
        if (r.color) room.color = String(r.color);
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

/** Neighbouring hues per metric: warm for temperature, cool for humidity. */
export const FAMILY = {
  temperature: ["#c9533f", "#e0b44f"],
  humidity: ["#2f5f99", "#8fc1e3"],
};

/**
 * Colour of room i of n in the combined chart: the metric's colour blended towards a
 * neighbouring hue (deep orange → orange → amber, indigo → light blue → cyan), so every room
 * gets its own line while temperature stays warm and humidity cool.
 */
export function shade(metric, i, n) {
  const base = `var(--hg-${metric})`;
  if (n < 2) return base;
  const p = i / (n - 1);
  if (Math.abs(p - 0.5) < 0.01) return base;
  const [from, to] = FAMILY[metric] ?? ["black", "white"];
  return p < 0.5
    ? `color-mix(in oklab, ${base}, ${from} ${Math.round((0.5 - p) * 2 * 80)}%)`
    : `color-mix(in oklab, ${base}, ${to} ${Math.round((p - 0.5) * 2 * 80)}%)`;
}

/** Line colour of room i of n in the combined chart (a room's own `color` wins). */
export function roomColor(palette, metric, i, n, own) {
  if (own) return colorValue(own);
  const list = PALETTES[palette];
  return list ? list[i % list.length] : shade(metric, i, n);
}

function areaOf(hass, entityId) {
  const entry = hass?.entities?.[entityId];
  const areaId = entry?.area_id || hass?.devices?.[entry?.device_id]?.area_id;
  return areaId ? hass?.areas?.[areaId] : undefined;
}

/** Icon of a room: configured icon, else the area's icon, else a hygrometer. */
export function roomIcon(hass, room) {
  return room.icon || areaOf(hass, room.temperature || room.humidity)?.icon || "mdi:home-thermometer-outline";
}

/** Second line under a room's name: its area, when the name says where in that area it hangs. */
export function roomSubtitle(hass, room) {
  const area = areaOf(hass, room.temperature || room.humidity)?.name;
  return room.name && area && area !== room.name ? area : "";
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

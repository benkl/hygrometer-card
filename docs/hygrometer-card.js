var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/config.js
var METRICS = ["temperature", "humidity"];
var LAYOUTS = ["rows", "combined"];
var PALETTES = {
  benkl: ["#3f7fba", "#de8a4a", "#6fa86b", "#c9533f", "#8c5a9e", "#e0b44f", "#5fb0a3", "#c98aa6", "#8a7a64", "#9aa1a8"],
  vivid: ["#4e79a7", "#f28e2b", "#e15759", "#59a14f", "#b07aa1", "#edc948", "#76b7b2", "#ff9da7", "#9c755f", "#bab0ac"],
  bright: ["#36a2eb", "#ff6384", "#2ecc71", "#ff9f40", "#9966ff", "#ffcd56", "#4bc0c0", "#f06292", "#8d6e63", "#c9cbcf"],
  pastel: ["#a1c9f4", "#ffb482", "#8de5a1", "#ff9f9b", "#d0bbff", "#fffea3", "#b9f2f0", "#fab0e4", "#debb9b", "#cfcfcf"],
  nordic: ["#5e81ac", "#bf616a", "#a3be8c", "#ebcb8b", "#b48ead", "#88c0d0", "#d08770", "#8fbcbb", "#81a1c1", "#d8dee9"]
};
var PALETTE_NAMES = ["benkl", "vivid", "bright", "pastel", "nordic", "warm_cool"];
var DEFAULTS = {
  layout: "rows",
  palette: "benkl",
  show_icons: true,
  title: "",
  icon: "mdi:thermometer-water",
  // shown before the title
  hours: 24,
  shared_scale: false,
  show_names: true,
  temperature_color: "",
  humidity_color: ""
};
var MIN_SPAN = { temperature: 1, humidity: 4 };
var DECIMALS = { temperature: 1, humidity: 0 };
function normalizeConfig(config = {}) {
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
    rooms: list.filter((r) => r && typeof r === "object").map((r) => {
      const room = {};
      if (r.name) room.name = String(r.name);
      if (r.icon) room.icon = String(r.icon);
      if (r.color) room.color = String(r.color);
      if (r.temperature) room.temperature = String(r.temperature);
      if (r.humidity) room.humidity = String(r.humidity);
      return room;
    }).filter((r) => r.temperature || r.humidity)
  };
}
function colorValue(color, fallback) {
  const c = String(color || fallback || "").trim();
  if (!c) return "currentColor";
  if (c === "primary" || c === "accent") return `var(--${c}-color)`;
  if (/^[a-z]+(-[a-z]+)*$/.test(c)) return `var(--${c}-color, ${c.replace(/-/g, "")})`;
  return c;
}
var FAMILY = {
  temperature: ["#c9533f", "#e0b44f"],
  humidity: ["#2f5f99", "#8fc1e3"]
};
function shade(metric, i, n) {
  const base = `var(--hg-${metric})`;
  if (n < 2) return base;
  const p = i / (n - 1);
  if (Math.abs(p - 0.5) < 0.01) return base;
  const [from, to] = FAMILY[metric] ?? ["black", "white"];
  return p < 0.5 ? `color-mix(in oklab, ${base}, ${from} ${Math.round((0.5 - p) * 2 * 80)}%)` : `color-mix(in oklab, ${base}, ${to} ${Math.round((p - 0.5) * 2 * 80)}%)`;
}
function roomColor(palette, metric, i, n, own) {
  if (own) return colorValue(own);
  const list = PALETTES[palette];
  return list ? list[i % list.length] : shade(metric, i, n);
}
function areaOf(hass, entityId) {
  const entry = hass?.entities?.[entityId];
  const areaId = entry?.area_id || hass?.devices?.[entry?.device_id]?.area_id;
  return areaId ? hass?.areas?.[areaId] : void 0;
}
function roomIcon(hass, room) {
  return room.icon || areaOf(hass, room.temperature || room.humidity)?.icon || "mdi:home-thermometer-outline";
}
function roomSubtitle(hass, room) {
  const area = areaOf(hass, room.temperature || room.humidity)?.name;
  return room.name && area && area !== room.name ? area : "";
}
function areaName(hass, entityId) {
  const entry = hass?.entities?.[entityId];
  const areaId = entry?.area_id || hass?.devices?.[entry?.device_id]?.area_id;
  return areaId ? hass?.areas?.[areaId]?.name : void 0;
}
function deviceName(hass, entityId) {
  const device = hass?.devices?.[hass?.entities?.[entityId]?.device_id];
  return device?.name_by_user || device?.name || void 0;
}
function roomName(hass, room) {
  if (room.name) return room.name;
  const id = room.temperature || room.humidity;
  return areaName(hass, id) || deviceName(hass, id) || hass?.states?.[id]?.attributes?.friendly_name || id;
}
function metricOf(hass, entityId) {
  const dc = hass?.states?.[entityId]?.attributes?.device_class;
  return METRICS.includes(dc) ? dc : void 0;
}
function pairRooms(hass) {
  const byDevice = /* @__PURE__ */ new Map();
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
  return [...byDevice.values()].filter((r) => r.temperature && r.humidity).map((r) => ({ ...r, _sort: roomName(hass, r) })).sort((a, b) => a._sort.localeCompare(b._sort)).map(({ _sort, ...r }) => r);
}
function partnerOf(hass, entityId, metric) {
  const device = hass?.entities?.[entityId]?.device_id;
  if (!device) return void 0;
  return Object.keys(hass.states).find(
    (id) => id !== entityId && hass.entities?.[id]?.device_id === device && metricOf(hass, id) === metric
  );
}
function stubConfig(hass) {
  const [first] = pairRooms(hass);
  return { rooms: first ? [first] : [] };
}

// src/i18n.js
var STRINGS = {
  en: {
    card_name: "Hygrometer",
    card_description: "Compact temperature and humidity sparklines for one room or many.",
    no_rooms: "Add a room in the card editor.",
    temperature: "Temperature",
    humidity: "Humidity",
    cfg_layout: "Layout",
    layout_rows: "One row per room",
    layout_combined: "Combined chart",
    now: "now",
    cfg_palette: "Palette",
    palette_benkl: "benkl (Nordic data colours)",
    palette_vivid: "Vivid",
    palette_bright: "Bright",
    palette_pastel: "Pastel",
    palette_nordic: "Nordic",
    palette_warm_cool: "Warm & cool (temperature warm, humidity cool)",
    cfg_show_icons: "Show icons",
    cfg_icon: "Icon (default: area)",
    cfg_color: "Line colour (default: palette)",
    cfg_title: "Title (optional)",
    cfg_title_icon: "Title icon",
    cfg_hours: "Hours shown",
    cfg_shared_scale: "Same scale for all rooms",
    cfg_show_names: "Show room names",
    cfg_temperature_color: "Temperature colour",
    cfg_humidity_color: "Humidity colour",
    cfg_name: "Name (default: area)",
    cfg_temperature: "Temperature sensor",
    cfg_humidity: "Humidity sensor",
    rooms: "Rooms",
    room: "Room",
    add_room: "Add room",
    add_all: "Add all hygrometers",
    remove: "Remove",
    move_up: "Move up"
  },
  de: {
    card_name: "Hygrometer",
    card_description: "Kompakte Temperatur- und Feuchtigkeitskurven f\xFCr einen oder viele R\xE4ume.",
    no_rooms: "Im Karteneditor einen Raum hinzuf\xFCgen.",
    temperature: "Temperatur",
    humidity: "Feuchtigkeit",
    cfg_layout: "Darstellung",
    layout_rows: "Eine Zeile pro Raum",
    layout_combined: "Gemeinsames Diagramm",
    now: "jetzt",
    cfg_palette: "Farbpalette",
    palette_benkl: "benkl (nordische Datenfarben)",
    palette_vivid: "Kr\xE4ftig",
    palette_bright: "Leuchtend",
    palette_pastel: "Pastell",
    palette_nordic: "Nordisch",
    palette_warm_cool: "Warm & k\xFChl (Temperatur warm, Feuchtigkeit k\xFChl)",
    cfg_show_icons: "Symbole anzeigen",
    cfg_icon: "Symbol (Standard: Bereich)",
    cfg_color: "Linienfarbe (Standard: Palette)",
    cfg_title: "Titel (optional)",
    cfg_title_icon: "Titelsymbol",
    cfg_hours: "Angezeigte Stunden",
    cfg_shared_scale: "Gleiche Skala f\xFCr alle R\xE4ume",
    cfg_show_names: "Raumnamen anzeigen",
    cfg_temperature_color: "Farbe Temperatur",
    cfg_humidity_color: "Farbe Feuchtigkeit",
    cfg_name: "Name (Standard: Bereich)",
    cfg_temperature: "Temperatursensor",
    cfg_humidity: "Feuchtigkeitssensor",
    rooms: "R\xE4ume",
    room: "Raum",
    add_room: "Raum hinzuf\xFCgen",
    add_all: "Alle Hygrometer hinzuf\xFCgen",
    remove: "Entfernen",
    move_up: "Nach oben"
  },
  fr: {
    card_name: "Hygrom\xE8tre",
    card_description: "Courbes compactes de temp\xE9rature et d\u2019humidit\xE9 pour une ou plusieurs pi\xE8ces.",
    no_rooms: "Ajoutez une pi\xE8ce dans l\u2019\xE9diteur de carte.",
    temperature: "Temp\xE9rature",
    humidity: "Humidit\xE9",
    cfg_layout: "Disposition",
    layout_rows: "Une ligne par pi\xE8ce",
    layout_combined: "Graphique commun",
    now: "maintenant",
    cfg_palette: "Palette",
    palette_benkl: "benkl (couleurs nordiques)",
    palette_vivid: "Vive",
    palette_bright: "Lumineuse",
    palette_pastel: "Pastel",
    palette_nordic: "Nordique",
    palette_warm_cool: "Chaud & froid (temp\xE9rature chaude, humidit\xE9 froide)",
    cfg_show_icons: "Afficher les ic\xF4nes",
    cfg_icon: "Ic\xF4ne (par d\xE9faut : zone)",
    cfg_color: "Couleur de ligne (par d\xE9faut : palette)",
    cfg_title: "Titre (facultatif)",
    cfg_title_icon: "Ic\xF4ne du titre",
    cfg_hours: "Heures affich\xE9es",
    cfg_shared_scale: "M\xEAme \xE9chelle pour toutes les pi\xE8ces",
    cfg_show_names: "Afficher le nom des pi\xE8ces",
    cfg_temperature_color: "Couleur temp\xE9rature",
    cfg_humidity_color: "Couleur humidit\xE9",
    cfg_name: "Nom (par d\xE9faut : zone)",
    cfg_temperature: "Capteur de temp\xE9rature",
    cfg_humidity: "Capteur d\u2019humidit\xE9",
    rooms: "Pi\xE8ces",
    room: "Pi\xE8ce",
    add_room: "Ajouter une pi\xE8ce",
    add_all: "Ajouter tous les hygrom\xE8tres",
    remove: "Supprimer",
    move_up: "Monter"
  }
};
function languageOf(hass) {
  const language = hass?.locale?.language || hass?.language || globalThis.navigator?.language || "en";
  return String(language).split("-")[0];
}
function t(hass, key) {
  return (STRINGS[languageOf(hass)] ?? STRINGS.en)[key] ?? STRINGS.en[key] ?? key;
}
var numberFormats = /* @__PURE__ */ new Map();
function formatNumber(hass, value, decimals) {
  const lang = hass?.locale?.language || "en";
  const key = `${lang}|${decimals}`;
  if (!numberFormats.has(key)) {
    numberFormats.set(
      key,
      new Intl.NumberFormat(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    );
  }
  return numberFormats.get(key).format(value);
}
function formatTime(hass, ms) {
  const lang = hass?.locale?.language || "en";
  const h12 = hass?.locale?.time_format === "12";
  return new Date(ms).toLocaleTimeString(lang, {
    hour: "2-digit",
    minute: "2-digit",
    ...hass?.locale?.time_format && hass.locale.time_format !== "language" ? { hour12: h12 } : {}
  });
}

// src/spark.js
function toPoints(rows = []) {
  const out = [];
  for (const row of rows) {
    const v = parseFloat(row.s ?? row.state);
    const seconds = row.lu ?? row.lc;
    const t2 = seconds !== void 0 ? seconds * 1e3 : Date.parse(row.last_updated ?? row.last_changed);
    if (Number.isFinite(v) && Number.isFinite(t2)) out.push({ t: t2, v });
  }
  return out.sort((a, b) => a.t - b.t);
}
function bucket(points, start, end, n) {
  const out = new Array(n).fill(null);
  if (!points?.length || n < 1 || end <= start) return out;
  const step = (end - start) / n;
  let carry = null;
  let j = 0;
  while (j < points.length && points[j].t <= start) carry = points[j++].v;
  for (let i = 0; i < n; i++) {
    const until = start + (i + 1) * step;
    let sum = 0;
    let count = 0;
    while (j < points.length && points[j].t < until) {
      sum += points[j].v;
      carry = points[j++].v;
      count++;
    }
    out[i] = count ? sum / count : carry;
  }
  return out;
}
function extent(values, minSpan = 0) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (v === null || v === void 0 || !Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (lo === Infinity) return null;
  if (hi - lo < minSpan) {
    const mid = (hi + lo) / 2;
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
  }
  return [lo, hi];
}
function mergeExtents(list) {
  const valid = list.filter(Boolean);
  if (!valid.length) return null;
  return [Math.min(...valid.map((e) => e[0])), Math.max(...valid.map((e) => e[1]))];
}
var f = (n) => Math.round(n * 10) / 10;
function monotonePath(pts) {
  const n = pts.length;
  if (!n) return "";
  if (n === 1) return `M${f(pts[0][0])},${f(pts[0][1])}`;
  const dx = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    m[i] = dx[i] ? (pts[i + 1][1] - pts[i][1]) / dx[i] : 0;
  }
  const tan = [m[0]];
  for (let i = 1; i < n - 1; i++) tan[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  tan[n - 1] = m[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      tan[i] = 0;
      tan[i + 1] = 0;
      continue;
    }
    const a = tan[i] / m[i];
    const b = tan[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      tan[i] = k * a * m[i];
      tan[i + 1] = k * b * m[i];
    }
  }
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = dx[i] / 3;
    d += `C${f(x0 + h)},${f(y0 + tan[i] * h)} ${f(x1 - h)},${f(y1 - tan[i + 1] * h)} ${f(x1)},${f(y1)}`;
  }
  return d;
}
function sparkPaths(values, w, h, range, pad = 3) {
  const n = values.length;
  const points = new Array(n).fill(null);
  if (!range || n === 0 || w <= 0) return { line: "", area: "", points };
  const [lo, hi] = range;
  const span = hi - lo || 1;
  const x = (i) => n === 1 ? w / 2 : i / (n - 1) * w;
  const y = (v) => pad + (1 - (v - lo) / span) * (h - 2 * pad);
  const segments = [];
  let current = [];
  values.forEach((v, i) => {
    if (v === null || v === void 0 || !Number.isFinite(v)) {
      if (current.length) segments.push(current);
      current = [];
      return;
    }
    points[i] = [x(i), y(v)];
    current.push(points[i]);
  });
  if (current.length) segments.push(current);
  let line = "";
  let area = "";
  for (const seg of segments) {
    const d = monotonePath(seg);
    line += d;
    area += `${d}L${f(seg[seg.length - 1][0])},${h}L${f(seg[0][0])},${h}Z`;
  }
  return { line, area, points };
}

// src/benkl.js
var BENKL_CSS = `
/* benkl design tokens v1 \xB7 https://github.com/benkl/benkl-design
 * One source of truth for every benkl Home Assistant card. Copied verbatim
 * into each card by scripts/sync.mjs \u2013 edit here, then run npm run sync.
 */
:host {
  /* Type \u2013 seven sizes, nothing in between. */
  --bk-text-micro: 10px;   /* uppercase labels, axis ticks, chart annotations */
  --bk-text-small: 12px;   /* secondary text, meta, units, chips, tabs, legends */
  --bk-text-body: 14px;    /* primary text, names, card titles, list values */
  --bk-text-value: 16px;   /* emphasised readings in tiles and rows */
  --bk-text-title: 20px;   /* one headline per card: a level, a status */
  --bk-text-hero-s: 28px;  /* hero number in compact layouts */
  --bk-text-hero: 56px;    /* hero number in full layouts */
  --bk-weight-light: 300;  /* hero numbers only */
  --bk-weight-regular: 400;
  --bk-weight-medium: 500; /* names, titles, values */
  --bk-weight-strong: 600; /* the current, selected or extreme item only */
  --bk-tracking-label: 0.08em;
  --bk-tracking-hero: -0.03em;
  --bk-leading-tight: 1.2;
  --bk-leading: 1.4;

  /* Space \u2013 a 4 px grid. */
  --bk-space-1: 4px;
  --bk-space-2: 8px;
  --bk-space-3: 12px;
  --bk-space-4: 16px;
  --bk-space-6: 24px;
  --bk-inset-x: 16px;          /* card padding, left and right */
  --bk-inset-y: 12px;          /* card padding, top and bottom */
  --bk-inset-dense-x: 16px;    /* compact layouts: same side edge as every card */
  --bk-inset-dense-y: 8px;     /* compact layouts: tighter top and bottom only */
  --bk-section: 12px;          /* between sections; a hairline may sit in it */

  /* Shape and size. */
  --bk-radius: 8px;            /* controls, inputs, hover rows, highlights */
  --bk-radius-s: 6px;          /* inside a radius-8 container with 2 px padding */
  --bk-radius-pill: 999px;     /* chips, bars, badges */
  --bk-row: 48px;              /* list row minimum height */
  --bk-control: 32px;          /* icon buttons, inputs, primary buttons */
  --bk-badge: 36px;            /* round icon badge in rows */
  --bk-icon: 20px;             /* icon in a badge or header */
  --bk-icon-s: 16px;           /* inline icon in text and chips */
  --bk-glyph: 14px;            /* line glyph in meta lines */
  --bk-dot: 8px;               /* level dot */
  --bk-bar: 4px;               /* horizontal level bar */
  --bk-hairline: 1px solid var(--divider-color, rgba(127, 127, 127, 0.18));
  --bk-tint: color-mix(in srgb, var(--primary-text-color, #1c1f24) 7%, transparent);
  --bk-tint-strong: color-mix(in srgb, var(--primary-text-color, #1c1f24) 12%, transparent);

  /* Colour \u2013 chrome is monochrome; colour always means data. */
  --bk-neutral: #9aa1a8;       /* none, unknown, expired */
  --bk-good: #6fa86b;          /* low, fine, delivered */
  --bk-fair: #a9b85a;          /* low-moderate */
  --bk-moderate: #e0b44f;      /* moderate, attention */
  --bk-high: #de8a4a;          /* high */
  --bk-severe: #c9533f;        /* very high, problem */
  --bk-extreme: #8c5a9e;       /* extreme */
  --bk-water: #5b9bd5;         /* rain, humidity, in transit \u2013 fills */
  --bk-water-ink: #3f7fba;     /* the same as text */
  --bk-snow: #8fb3d1;
  --bk-warm: #de8a4a;          /* temperature as a single colour */
  /* Data colour as text: pulled towards the text colour so it reads on light and dark. */
  --bk-good-ink: color-mix(in srgb, var(--bk-good) 70%, var(--primary-text-color, #1c1f24));
  --bk-moderate-ink: color-mix(in srgb, var(--bk-moderate) 62%, var(--primary-text-color, #1c1f24));
  --bk-high-ink: color-mix(in srgb, var(--bk-high) 72%, var(--primary-text-color, #1c1f24));
  --bk-severe-ink: color-mix(in srgb, var(--bk-severe) 80%, var(--primary-text-color, #1c1f24));

  /* Motion \u2013 transform and opacity only. */
  --bk-ease: cubic-bezier(0.2, 0, 0, 1);
  --bk-fast: 150ms;
  --bk-slow: 250ms;
}

ha-card {
  line-height: var(--bk-leading-tight);
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Shared parts. Each card uses the ones it needs. */
.bk-head { display: flex; align-items: center; gap: var(--bk-space-2); min-height: 24px; margin-bottom: var(--bk-space-3); }
/* 32 px buttons sit in the 24 px header without growing it; the last one lines its glyph up with the inset */
.bk-head .bk-icon-btn { margin: -4px 0; }
.bk-head .bk-icon-btn:last-child { margin-right: -8px; }
.bk-head ha-icon { --mdc-icon-size: var(--bk-icon); color: var(--secondary-text-color); flex: none; }
.bk-title { flex: 1; min-width: 0; font-size: var(--bk-text-body); font-weight: var(--bk-weight-medium);
  line-height: var(--bk-leading-tight); color: var(--primary-text-color);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bk-meta { font-size: var(--bk-text-small); color: var(--secondary-text-color); white-space: nowrap; }
.bk-label { font-size: var(--bk-text-micro); font-weight: var(--bk-weight-medium); letter-spacing: var(--bk-tracking-label);
  text-transform: uppercase; color: var(--secondary-text-color); line-height: var(--bk-leading-tight); }
.bk-rule { border-top: var(--bk-hairline); }
.bk-chip { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 10px; border-radius: var(--bk-radius-pill);
  background: var(--bk-tint); font-size: var(--bk-text-small); line-height: 1; white-space: nowrap; --mdc-icon-size: var(--bk-icon-s); }
.bk-badge { display: grid; place-items: center; flex: none; width: var(--bk-badge); height: var(--bk-badge); border-radius: 50%;
  background: color-mix(in srgb, currentColor 12%, transparent); --mdc-icon-size: var(--bk-icon); }
.bk-dot { display: inline-block; flex: none; width: var(--bk-dot); height: var(--bk-dot); border-radius: 50%; }
.bk-icon-btn { display: inline-grid; place-items: center; flex: none; width: var(--bk-control); height: var(--bk-control); padding: 0;
  border: 0; border-radius: 50%; background: none; color: var(--secondary-text-color); cursor: pointer; --mdc-icon-size: 18px;
  transition: background-color var(--bk-fast) var(--bk-ease); }
.bk-icon-btn:hover { background: var(--bk-tint); color: var(--primary-text-color); }
.bk-empty { padding: var(--bk-space-2) 0; font-size: var(--bk-text-body); color: var(--secondary-text-color); }
:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; border-radius: var(--bk-radius-s); }
@media (prefers-reduced-motion: reduce) { * { transition-duration: 0s !important; } }
`;

// src/styles.js
var styles = `${BENKL_CSS}
:host {
  display: block;
}
ha-card {
  display: block;
  padding: var(--bk-inset-y) var(--bk-inset-x);
  container-type: inline-size;
  /* no overflow: hidden here: themes draw rim lights on the card border (::after at inset -1px) */
}
.empty {
  padding: var(--bk-space-2) 0;
  font-size: var(--bk-text-body);
  color: var(--secondary-text-color);
}

/* rows layout ------------------------------------------------------------- */
.row {
  display: grid;
  align-items: center;
  column-gap: var(--bk-space-4);
  height: var(--bk-row);
}
.row + .row {
  margin-top: var(--bk-space-1);
}
.label {
  display: flex;
  align-items: center;
  gap: var(--bk-space-3);
  min-width: 0;
}
.icon {
  flex: none;
  display: grid;
  place-items: center;
  width: var(--bk-badge);
  height: var(--bk-badge);
  border-radius: 50%;
  background: var(--bk-tint);
  color: var(--primary-text-color);
  --mdc-icon-size: var(--bk-icon);
}
.names {
  position: relative;
  display: grid;
  min-width: 0;
  line-height: var(--bk-leading-tight);
}
.name,
.sub,
.when {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.name {
  font-size: var(--bk-text-body);
  font-weight: var(--bk-weight-medium);
  color: var(--primary-text-color);
}
.sub {
  font-size: var(--bk-text-small);
  color: var(--secondary-text-color);
}
.sub:empty {
  display: none;
}
.names .when {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  opacity: 0;
  font-size: var(--bk-text-small);
  color: var(--secondary-text-color);
}
.row.hover .name,
.row.hover .sub {
  opacity: 0;
}
.row.hover .when {
  opacity: 1;
}

.metric {
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: var(--bk-space-3);
  min-width: 0;
  height: 100%;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.metric:focus-visible {
  outline: 2px solid var(--c);
  outline-offset: -2px;
  border-radius: var(--bk-radius-s);
}
.temperature {
  --c: var(--hg-temperature);
}
.humidity {
  --c: var(--hg-humidity);
}
.value {
  flex: none;
  font-variant-numeric: tabular-nums;
  min-width: 3.3em;
  font-size: var(--bk-text-value);
  font-weight: var(--bk-weight-medium);
  color: var(--primary-text-color);
  white-space: nowrap;
}
.value b {
  font-weight: inherit;
}
.value small {
  margin-left: 2px;
  font-size: var(--bk-text-small);
  font-weight: var(--bk-weight-regular);
  color: var(--secondary-text-color);
}
.value.off b {
  color: var(--disabled-text-color, var(--secondary-text-color));
  font-weight: var(--bk-weight-regular);
}
.spark {
  flex: 1;
  min-width: 0;
  height: 28px;
  overflow: visible;
  touch-action: pan-y;
}
.stop0 {
  stop-color: var(--c);
  stop-opacity: 0.3;
}
.stop1 {
  stop-color: var(--c);
  stop-opacity: 0;
}
.line {
  fill: none;
  stroke: var(--c);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.end {
  fill: var(--c);
}
.cursor {
  stroke: var(--secondary-text-color);
  stroke-width: 1;
  stroke-dasharray: 2 2;
  opacity: 0;
}
.dot {
  fill: var(--c);
  stroke: var(--card-background-color, var(--ha-card-background, #fff));
  stroke-width: 2;
  opacity: 0;
}
.metric.hover .cursor,
.metric.hover .dot {
  opacity: 1;
}
.metric.hover .end {
  opacity: 0;
}

/* combined layout --------------------------------------------------------- */
.range.time {
  color: var(--primary-text-color);
}
.charts {
  display: grid;
  gap: var(--bk-space-4);
  padding: 0 0 var(--bk-space-3);
}
.chart-head {
  display: flex;
  height: 16px;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--bk-space-2);
  margin-bottom: var(--bk-space-2);
  font-size: var(--bk-text-small);
  color: var(--secondary-text-color);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.plot {
  display: block;
  width: 100%;
  height: 56px;
  overflow: visible;
  touch-action: pan-y;
}
.series {
  transition: opacity 0.15s;
}
.series .line {
  stroke-width: 1.75;
}
.series .area {
  display: none;
  fill: var(--c);
  fill-opacity: 0.16;
}
.focused .series {
  opacity: 0.12;
}
.focused .series.on {
  opacity: 1;
}
.focused .series.on .area {
  display: block;
}
.focused .series.on .line {
  stroke-width: 2.5;
}
.combined.hover .cursor,
.combined.hover .dot {
  opacity: 1;
}
.focused.hover .series:not(.on) .dot {
  opacity: 0;
}
.legend {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 0 var(--bk-space-4);
}
.item {
  all: unset;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  column-gap: var(--bk-space-2);
  height: 28px;
  font-size: var(--bk-text-body);
  color: var(--primary-text-color);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.item:focus-visible {
  outline: 2px solid var(--primary-color);
  border-radius: var(--bk-radius-s);
}
.focused .item:not(.on) {
  opacity: 0.4;
}
.item .name {
  font-size: var(--bk-text-body);
  font-weight: var(--bk-weight-medium);
}
.item.on .name {
  font-weight: var(--bk-weight-strong);
}
.swatch {
  display: flex;
  gap: 2px;
}
.swatch i {
  width: 4px;
  height: 12px;
  border-radius: var(--bk-radius-pill);
}
.swatch.single i {
  width: var(--bk-dot);
  height: var(--bk-dot);
  border-radius: 50%;
}
.v {
  min-width: 3.4em;
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.v.humidity {
  color: var(--secondary-text-color);
}
@container (max-width: 340px) {
  .charts {
    grid-template-columns: minmax(0, 1fr) !important;
    gap: var(--bk-space-3);
  }
}

/* narrow cards: name above the two metrics */
@container (max-width: 320px) {
  .row.labelled {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
    grid-template-rows: auto 34px;
    row-gap: var(--bk-space-1);
    height: auto;
  }
  .label {
    grid-column: 1 / -1;
  }
  .icon {
    width: 28px;
    height: 28px;
    --mdc-icon-size: var(--bk-icon-s);
  }
}
`;

// src/card.js
var VERSION = "1.5.0";
var SPARK_HEIGHT = 26;
var PLOT_HEIGHT = 56;
var REFETCH_MS = 15 * 60 * 1e3;
var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var HygrometerCard = class extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._points = /* @__PURE__ */ new Map();
    this._seen = /* @__PURE__ */ new Map();
    this._geometry = /* @__PURE__ */ new Map();
  }
  static getConfigElement() {
    return document.createElement("hygrometer-card-editor");
  }
  static getStubConfig(hass) {
    return stubConfig(hass);
  }
  setConfig(config) {
    this._config = normalizeConfig(config);
    this._points.clear();
    this._seen.clear();
    this._fetchKey = void 0;
    this._build();
    this._fetch();
  }
  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._build();
    if (this._ingest()) this._schedule();
    this._fetch();
  }
  get hass() {
    return this._hass;
  }
  connectedCallback() {
    this._timer = setInterval(() => this._fetch(true), REFETCH_MS);
    this._resize ??= new ResizeObserver(() => this._schedule());
    const card = this.shadowRoot.querySelector("ha-card");
    if (card) this._resize.observe(card);
    this._fetch();
  }
  disconnectedCallback() {
    clearInterval(this._timer);
    this._resize?.disconnect();
  }
  getCardSize() {
    const rooms = this._config?.rooms.length || 1;
    if (this._config?.layout === "combined") return 3 + Math.ceil(rooms / 4);
    return Math.ceil(rooms * 0.8) + (this._config?.title ? 1 : 0);
  }
  getGridOptions() {
    return { columns: 12, min_columns: 3 };
  }
  get _entities() {
    return (this._config?.rooms ?? []).flatMap((r) => METRICS.map((m) => r[m]).filter(Boolean));
  }
  // --- data -----------------------------------------------------------------
  async _fetch(force = false) {
    const hass = this._hass;
    const ids = [...new Set(this._entities)];
    if (!hass?.callWS || !this.isConnected || !ids.length) return;
    const key = `${ids.join(",")}|${this._config.hours}`;
    if (!force && this._fetchKey === key) return;
    this._fetchKey = key;
    const start = new Date(Date.now() - this._config.hours * 36e5);
    try {
      const result = await hass.callWS({
        type: "history/history_during_period",
        start_time: start.toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false
      });
      if (this._fetchKey !== key) return;
      for (const id of ids) this._points.set(id, toPoints(result?.[id]));
      this._schedule();
    } catch (err) {
      this._fetchKey = void 0;
      console.warn("hygrometer-card: history unavailable", err);
    }
  }
  /** Append live state changes between history fetches. Returns true when something changed. */
  _ingest() {
    let changed = false;
    for (const id of this._entities) {
      const state = this._hass?.states?.[id];
      if (!state || this._seen.get(id) === state) continue;
      this._seen.set(id, state);
      changed = true;
      const v = parseFloat(state.state);
      const time = Date.parse(state.last_updated);
      const list = this._points.get(id) ?? [];
      if (Number.isFinite(v) && Number.isFinite(time) && (!list.length || time > list[list.length - 1].t)) {
        list.push({ t: time, v });
        this._points.set(id, list);
      }
    }
    return changed;
  }
  // --- DOM ------------------------------------------------------------------
  _build() {
    const c = this._config;
    if (!c) return;
    const uid = this._uid ??= Math.random().toString(36).slice(2, 8);
    const icon = c.show_icons ? `<span class="icon"><ha-icon></ha-icon></span>` : "";
    const label = c.show_names ? `<div class="label">${icon}<span class="names"><span class="name"></span><span class="sub"></span><span class="when"></span></span></div>` : "";
    const rows = c.rooms.map((room, i) => {
      const metrics = METRICS.filter((m) => room[m]);
      const cols = [c.show_names ? "minmax(96px, 1.2fr)" : "", ...metrics.map(() => "minmax(0, 1fr)")].join(" ");
      return `<div class="row${c.show_names ? " labelled" : ""}" data-room="${i}" style="grid-template-columns:${cols}">
          ${label}
          ${metrics.map((m) => {
        const gradient = `hg-${uid}-${i}-${m}`;
        return `<button class="metric ${m}" type="button" data-metric="${m}" data-entity="${esc(room[m])}">
                <span class="value"><b>\u2013</b><small></small></span>
                <svg class="spark" height="${SPARK_HEIGHT}" aria-hidden="true">
                  <defs><linearGradient id="${gradient}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop0"></stop><stop offset="1" class="stop1"></stop></linearGradient></defs>
                  <path class="area" style="fill:url(#${gradient})"></path><path class="line"></path>
                  <circle class="end" r="2.5"></circle>
                  <line class="cursor" y1="0" y2="${SPARK_HEIGHT}"></line><circle class="dot" r="3.5"></circle>
                </svg>
              </button>`;
      }).join("")}
        </div>`;
    }).join("");
    this.style.setProperty("--hg-temperature", colorValue(c.temperature_color, "var(--bk-warm)"));
    this.style.setProperty("--hg-humidity", colorValue(c.humidity_color, "var(--bk-water)"));
    const combined = c.layout === "combined";
    const top = c.title ? `<div class="bk-head">${c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : ""}<div class="bk-title">${esc(c.title)}</div></div>` : "";
    const body = combined ? this._combinedHtml(c) : rows;
    this.shadowRoot.innerHTML = `<style>${styles}</style>
      <ha-card class="${combined ? "combined" : "rows"}">
        ${top}
        ${c.rooms.length ? body : `<div class="empty">${esc(t(this._hass, "no_rooms"))}</div>`}
      </ha-card>`;
    this._geometry.clear();
    this._focus = null;
    this._hoverFraction = null;
    if (combined) this._wireCombined();
    for (const button of this.shadowRoot.querySelectorAll(".metric")) {
      button.addEventListener("click", () => this._moreInfo(button.dataset.entity));
      const svg = button.querySelector("svg");
      svg.addEventListener("pointermove", (ev) => this._hover(button, svg, ev));
      svg.addEventListener("pointerleave", () => this._unhover(button));
    }
    if (this.isConnected && this._resize) this._resize.observe(this.shadowRoot.querySelector("ha-card"));
    this._schedule();
  }
  _schedule() {
    if (this._frame) return;
    this._frame = requestAnimationFrame(() => {
      this._frame = void 0;
      this._render();
    });
  }
  _render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return;
    const end = Date.now();
    const start = end - c.hours * 36e5;
    if (c.layout === "combined") {
      this._renderCombined(start, end);
      return;
    }
    const items = [];
    for (const row of this.shadowRoot.querySelectorAll(".row")) {
      const room = c.rooms[+row.dataset.room];
      const name = row.querySelector(".name");
      if (name) name.textContent = roomName(hass, room);
      const sub = row.querySelector(".sub");
      if (sub) sub.textContent = roomSubtitle(hass, room);
      const haIcon = row.querySelector("ha-icon");
      if (haIcon) haIcon.icon = roomIcon(hass, room);
      for (const button of row.querySelectorAll(".metric")) {
        const svg = button.querySelector("svg");
        const width = svg.getBoundingClientRect().width || 120;
        const n = Math.max(8, Math.min(120, Math.round(width / 5)));
        const values = bucket(this._points.get(button.dataset.entity) ?? [], start, end, n);
        const metric = button.dataset.metric;
        items.push({ button, svg, width, values, metric, n, range: extent(values, MIN_SPAN[metric]) });
      }
    }
    const shared = {};
    if (c.shared_scale) {
      for (const m of METRICS) shared[m] = mergeExtents(items.filter((x) => x.metric === m).map((x) => x.range));
    }
    for (const item of items) {
      const { button, svg, width, values, metric, n } = item;
      const range = c.shared_scale ? shared[metric] : item.range;
      const geo = sparkPaths(values, width, SPARK_HEIGHT, range);
      svg.setAttribute("viewBox", `0 0 ${width} ${SPARK_HEIGHT}`);
      svg.querySelector(".line").setAttribute("d", geo.line);
      svg.querySelector(".area").setAttribute("d", geo.area);
      const last = [...geo.points].reverse().find(Boolean);
      const endDot = svg.querySelector(".end");
      endDot.style.display = last ? "" : "none";
      if (last) {
        endDot.setAttribute("cx", last[0]);
        endDot.setAttribute("cy", last[1]);
      }
      const step = (end - start) / n;
      this._geometry.set(svg, { ...geo, values, times: values.map((_, i) => start + (i + 1) * step) });
      if (!button.classList.contains("hover")) this._showCurrent(button);
    }
  }
  _showCurrent(button) {
    const state = this._hass?.states?.[button.dataset.entity];
    const v = parseFloat(state?.state);
    const value = button.querySelector(".value");
    value.classList.toggle("off", !Number.isFinite(v));
    value.querySelector("b").textContent = Number.isFinite(v) ? formatNumber(this._hass, v, DECIMALS[button.dataset.metric]) : "\u2013";
    value.querySelector("small").textContent = Number.isFinite(v) ? state.attributes?.unit_of_measurement ?? "" : "";
    button.title = `${state?.attributes?.friendly_name ?? button.dataset.entity}`;
  }
  _hover(button, svg, ev) {
    const geo = this._geometry.get(svg);
    if (!geo || !geo.points.length) return;
    const box = svg.getBoundingClientRect();
    const x = ev.clientX - box.left;
    const n = geo.points.length;
    let i = Math.round(x / box.width * (n - 1));
    i = Math.max(0, Math.min(n - 1, i));
    let k = -1;
    for (let d = 0; d < n && k < 0; d++) {
      if (geo.points[i - d]) k = i - d;
      else if (geo.points[i + d]) k = i + d;
    }
    if (k < 0) return;
    const point = geo.points[k];
    button.classList.add("hover");
    const row = button.closest(".row");
    row.classList.add("hover");
    const cursor = svg.querySelector(".cursor");
    cursor.setAttribute("x1", point[0]);
    cursor.setAttribute("x2", point[0]);
    const dot = svg.querySelector(".dot");
    dot.setAttribute("cx", point[0]);
    dot.setAttribute("cy", point[1]);
    const metric = button.dataset.metric;
    button.querySelector(".value b").textContent = formatNumber(this._hass, geo.values[k], DECIMALS[metric]);
    const when = row.querySelector(".when");
    if (when) when.textContent = k === n - 1 ? t(this._hass, "now") : formatTime(this._hass, geo.times[k]);
  }
  _unhover(button) {
    button.classList.remove("hover");
    const row = button.closest(".row");
    if (!row.querySelector(".metric.hover")) row.classList.remove("hover");
    this._showCurrent(button);
  }
  // --- combined layout: one chart per metric, every room a line ---------------
  _combinedHtml(c) {
    const n = c.rooms.length;
    const metrics = METRICS.filter((m) => c.rooms.some((r) => r[m]));
    const charts = metrics.map(
      (m) => `<div class="chart ${m}" data-metric="${m}">
          <div class="chart-head"><span class="chart-label bk-label">${esc(t(this._hass, m))}</span><span class="range"></span></div>
          <svg class="plot" height="${PLOT_HEIGHT}" aria-hidden="true">
            ${c.rooms.map(
        (r, i) => r[m] ? `<g class="series" data-room="${i}" style="--c:${esc(roomColor(c.palette, m, i, n, r.color))}"><path class="area"></path><path class="line"></path><circle class="dot" r="3"></circle></g>` : ""
      ).join("")}
            <line class="cursor" y1="0" y2="${PLOT_HEIGHT}"></line>
          </svg>
        </div>`
    ).join("");
    const legend = c.rooms.map(
      (r, i) => `<button class="item" type="button" data-room="${i}">
          <span class="swatch${PALETTES[c.palette] || r.color ? " single" : ""}">${PALETTES[c.palette] || r.color ? `<i style="background:${esc(roomColor(c.palette, metrics[0], i, n, r.color))}"></i>` : metrics.map((m) => `<i style="background:${r[m] ? roomColor(c.palette, m, i, n) : "transparent"}"></i>`).join("")}</span>
          <span class="name"></span>
          ${metrics.map((m) => `<span class="v ${m}" data-metric="${m}"></span>`).join("")}
        </button>`
    ).join("");
    return `<div class="charts" style="grid-template-columns:repeat(${metrics.length}, minmax(0, 1fr))">${charts}</div>
      <div class="legend">${legend}</div>`;
  }
  _wireCombined() {
    const root = this.shadowRoot;
    for (const svg of root.querySelectorAll(".plot")) {
      svg.addEventListener("pointermove", (ev) => {
        const box = svg.getBoundingClientRect();
        this._hoverCombined(Math.max(0, Math.min(1, (ev.clientX - box.left) / box.width)));
      });
      svg.addEventListener("pointerleave", () => this._hoverCombined(null));
    }
    for (const item of root.querySelectorAll(".item")) {
      const i = +item.dataset.room;
      item.addEventListener("pointerenter", (ev) => ev.pointerType === "mouse" && this._highlight(i));
      item.addEventListener("pointerleave", () => this._highlight(this._focus));
      item.addEventListener("click", () => {
        this._focus = this._focus === i ? null : i;
        this._highlight(this._focus);
      });
    }
  }
  _highlight(i) {
    const on = i !== null && i !== void 0;
    this.shadowRoot.querySelector("ha-card").classList.toggle("focused", on);
    for (const el of this.shadowRoot.querySelectorAll(".series, .item")) {
      el.classList.toggle("on", on && +el.dataset.room === i);
    }
  }
  _renderCombined(start, end) {
    const c = this._config;
    const hass = this._hass;
    this._combined = { charts: [] };
    for (const chart of this.shadowRoot.querySelectorAll(".chart")) {
      const metric = chart.dataset.metric;
      const svg = chart.querySelector(".plot");
      const width = svg.getBoundingClientRect().width || 200;
      const n = Math.max(8, Math.min(144, Math.round(width / 4)));
      const series = [...chart.querySelectorAll(".series")].map((g) => {
        const room = +g.dataset.room;
        const values = bucket(this._points.get(c.rooms[room][metric]) ?? [], start, end, n);
        return { g, room, values };
      });
      const range = mergeExtents(series.map((s) => extent(s.values, 0)));
      const scale = range ? extent(range, MIN_SPAN[metric]) : null;
      svg.setAttribute("viewBox", `0 0 ${width} ${PLOT_HEIGHT}`);
      for (const s of series) {
        const geo = sparkPaths(s.values, width, PLOT_HEIGHT, scale);
        s.points = geo.points;
        s.g.querySelector(".line").setAttribute("d", geo.line);
        s.g.querySelector(".area").setAttribute("d", geo.area);
      }
      const unit = hass.states[c.rooms.find((r) => r[metric])?.[metric]]?.attributes?.unit_of_measurement ?? "";
      const rangeText = range ? `${formatNumber(hass, range[0], DECIMALS[metric])}\u2013${formatNumber(hass, range[1], DECIMALS[metric])} ${unit}` : "";
      const step = (end - start) / n;
      const times = Array.from({ length: n }, (_, i) => start + (i + 1) * step);
      this._combined.charts.push({ metric, svg, width, series, n, times, head: chart.querySelector(".range"), rangeText });
    }
    for (const item of this.shadowRoot.querySelectorAll(".item")) {
      item.querySelector(".name").textContent = roomName(hass, c.rooms[+item.dataset.room]);
    }
    this._hoverCombined(this._hoverFraction ?? null);
  }
  _fmt(metric, value) {
    if (value === null || value === void 0 || !Number.isFinite(value)) return "\u2013";
    return `${formatNumber(this._hass, value, DECIMALS[metric])}${metric === "temperature" ? "\xB0" : " %"}`;
  }
  _hoverCombined(fraction) {
    this._hoverFraction = fraction;
    const root = this.shadowRoot;
    const rooms = this._config.rooms;
    const hovering = fraction !== null;
    root.querySelector("ha-card").classList.toggle("hover", hovering);
    const values = /* @__PURE__ */ new Map();
    let time = "";
    for (const chart of this._combined?.charts ?? []) {
      const i = Math.round((fraction ?? 1) * (chart.n - 1));
      const x = i / Math.max(1, chart.n - 1) * chart.width;
      for (const s of chart.series) {
        const point = s.points?.[i];
        const dot = s.g.querySelector(".dot");
        dot.style.display = point ? "" : "none";
        if (point) {
          dot.setAttribute("cx", point[0]);
          dot.setAttribute("cy", point[1]);
        }
        values.set(`${s.room}|${chart.metric}`, s.values[i]);
      }
      const cursor = chart.svg.querySelector(".cursor");
      cursor.setAttribute("x1", x);
      cursor.setAttribute("x2", x);
      if (hovering && !time) time = i === chart.n - 1 ? t(this._hass, "now") : formatTime(this._hass, chart.times[i]);
      chart.head.textContent = hovering ? time : chart.rangeText;
      chart.head.classList.toggle("time", hovering);
    }
    for (const item of root.querySelectorAll(".item")) {
      const room = rooms[+item.dataset.room];
      for (const v of item.querySelectorAll(".v")) {
        const metric = v.dataset.metric;
        if (!room[metric]) {
          v.textContent = "";
          continue;
        }
        const live = parseFloat(this._hass?.states?.[room[metric]]?.state);
        v.textContent = this._fmt(metric, hovering ? values.get(`${item.dataset.room}|${metric}`) : live);
      }
    }
  }
  _moreInfo(entityId) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }
};

// src/editor.js
var MDI_DELETE = "M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z";
var MDI_UP = "M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z";
var EDITOR_CSS = `
  .rooms { display: grid; gap: 12px; margin-top: 20px; }
  .rooms-head { display: flex; align-items: center; justify-content: space-between; font-weight: 500; }
  .room { border: 1px solid var(--divider-color); border-radius: 12px; padding: 4px 12px 12px; }
  .room-head { display: flex; align-items: center; gap: 4px; min-height: 40px; }
  .room-head span { flex: 1; font-size: 14px; color: var(--secondary-text-color); }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .swatches { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; }
  .swatches span { width: 22px; height: 22px; border-radius: 6px; opacity: 0.35; box-sizing: border-box; }
  .swatches span.used { opacity: 1; }
  .actions button {
    font: inherit; font-size: 14px; font-weight: 500; cursor: pointer;
    padding: 8px 14px; border-radius: 18px; border: 1px solid var(--divider-color);
    background: none; color: var(--primary-color);
  }
  .actions button:hover { background: var(--secondary-background-color); }
`;
var HygrometerCardEditor = class extends HTMLElement {
  constructor() {
    super(...arguments);
    __publicField(this, "_label", (schema) => t(this._hass, `cfg_${schema.name}`));
  }
  setConfig(config) {
    const { temperature, humidity, name, ...rest } = config ?? {};
    this._config = { ...rest, rooms: normalizeConfig(config).rooms };
    this._render();
  }
  set hass(hass) {
    this._hass = hass;
    this._render();
  }
  _generalSchema() {
    return [
      {
        name: "layout",
        selector: {
          select: {
            mode: "box",
            options: [
              { value: "rows", label: t(this._hass, "layout_rows") },
              { value: "combined", label: t(this._hass, "layout_combined") }
            ]
          }
        }
      },
      ...this._config.layout === "combined" ? [
        {
          name: "palette",
          selector: {
            select: {
              mode: "dropdown",
              options: PALETTE_NAMES.map((p) => ({ value: p, label: t(this._hass, `palette_${p}`) }))
            }
          }
        }
      ] : [],
      {
        type: "grid",
        name: "",
        schema: [
          { name: "title", selector: { text: {} } },
          { name: "icon", selector: { icon: { placeholder: "mdi:thermometer-water" } } }
        ]
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "hours", selector: { number: { min: 1, max: 168, step: 1, mode: "box", unit_of_measurement: "h" } } },
          { name: "shared_scale", selector: { boolean: {} } },
          { name: "show_names", selector: { boolean: {} } },
          { name: "show_icons", selector: { boolean: {} } }
        ]
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "temperature_color", selector: { ui_color: {} } },
          { name: "humidity_color", selector: { ui_color: {} } }
        ]
      }
    ];
  }
  _roomSchema() {
    const sensor = (device_class) => ({ entity: { filter: { domain: "sensor", device_class } } });
    return [
      {
        type: "grid",
        name: "",
        schema: [
          { name: "name", selector: { text: {} } },
          { name: "icon", selector: { icon: {} } }
        ]
      },
      ...this._config.layout === "combined" ? [{ name: "color", selector: { ui_color: {} } }] : [],
      {
        type: "grid",
        name: "",
        schema: [
          { name: "temperature", selector: sensor("temperature") },
          { name: "humidity", selector: sensor("humidity") }
        ]
      }
    ];
  }
  _emit() {
    const rooms = this._config.rooms.map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v)));
    this._config = { ...this._config, rooms };
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
  }
  _render() {
    if (!this._hass || !this._config) return;
    if (!this._general) {
      const style = document.createElement("style");
      style.textContent = EDITOR_CSS;
      this._general = document.createElement("ha-form");
      this._general.computeLabel = (s) => s.name === "icon" ? t(this._hass, "cfg_title_icon") : this._label(s);
      this._general.addEventListener("value-changed", (ev) => {
        const { rooms: rooms2, ...general2 } = ev.detail.value;
        this._config = { ...general2, rooms: this._config.rooms };
        this._emit();
      });
      this._swatches = document.createElement("div");
      this._swatches.className = "swatches";
      this._roomsEl = document.createElement("div");
      this._roomsEl.className = "rooms";
      this.append(style, this._general, this._swatches, this._roomsEl);
    }
    this._general.hass = this._hass;
    this._general.schema = this._generalSchema();
    const { rooms, ...general } = this._config;
    this._general.data = { ...DEFAULTS, ...general };
    this._renderSwatches();
    this._renderRooms();
  }
  /** Preview of the room colours of the chosen palette (combined layout). */
  _renderSwatches() {
    const combined = this._config.layout === "combined";
    this._swatches.hidden = !combined;
    if (!combined) return;
    const palette = this._config.palette ?? DEFAULTS.palette;
    const rooms = this._config.rooms;
    const count = Math.max(rooms.length, PALETTES[palette]?.length ?? 6);
    this._swatches.replaceChildren(
      ...Array.from({ length: count }, (_, i) => {
        const chip = document.createElement("span");
        chip.title = rooms[i] ? roomName(this._hass, rooms[i]) : "";
        chip.style.background = roomColor(palette, "temperature", i, count, rooms[i]?.color);
        if (!PALETTES[palette]) chip.style.borderBottom = `6px solid ${roomColor(palette, "humidity", i, count)}`;
        chip.classList.toggle("used", i < rooms.length);
        return chip;
      })
    );
  }
  _renderRooms() {
    const rooms = this._config.rooms;
    const key = `${rooms.length}|${this._config.layout}`;
    if (this._roomKey !== key || !this._roomsEl.firstChild) {
      this._roomKey = key;
      this._roomsEl.replaceChildren(this._roomsHeader(), ...rooms.map((_, i) => this._roomBox(i)), this._actions());
    }
    this._roomsEl.querySelectorAll(".room").forEach((box, i) => {
      const form = box.querySelector("ha-form");
      form.hass = this._hass;
      form.data = rooms[i];
      box.querySelector(".room-head span").textContent = `${t(this._hass, "room")} ${i + 1} \xB7 ${roomName(this._hass, rooms[i])}`;
      box.querySelector(".up").disabled = i === 0;
    });
  }
  _roomsHeader() {
    const head = document.createElement("div");
    head.className = "rooms-head";
    head.textContent = t(this._hass, "rooms");
    return head;
  }
  _roomBox(i) {
    const box = document.createElement("div");
    box.className = "room";
    const head = document.createElement("div");
    head.className = "room-head";
    head.append(document.createElement("span"));
    head.append(this._iconButton(MDI_UP, t(this._hass, "move_up"), "up", () => this._move(i)));
    head.append(this._iconButton(MDI_DELETE, t(this._hass, "remove"), "remove", () => this._remove(i)));
    const form = document.createElement("ha-form");
    form.computeLabel = this._label;
    form.schema = this._roomSchema();
    form.addEventListener("value-changed", (ev) => this._changeRoom(i, ev.detail.value));
    box.append(head, form);
    return box;
  }
  _iconButton(path, label, cls, onClick) {
    const button = document.createElement("ha-icon-button");
    button.path = path;
    button.label = label;
    button.className = cls;
    button.addEventListener("click", onClick);
    return button;
  }
  _actions() {
    const actions = document.createElement("div");
    actions.className = "actions";
    const add = document.createElement("button");
    add.type = "button";
    add.textContent = `+ ${t(this._hass, "add_room")}`;
    add.addEventListener("click", () => this._add([{}]));
    const all = document.createElement("button");
    all.type = "button";
    all.textContent = t(this._hass, "add_all");
    all.addEventListener("click", () => {
      const have = new Set(this._config.rooms.flatMap((r) => [r.temperature, r.humidity]));
      this._add(pairRooms(this._hass).filter((r) => !have.has(r.temperature) && !have.has(r.humidity)));
    });
    actions.append(add, all);
    return actions;
  }
  _changeRoom(i, value) {
    const before = this._config.rooms[i] ?? {};
    const room = { ...value };
    if (room.temperature && room.temperature !== before.temperature && !room.humidity) {
      room.humidity = partnerOf(this._hass, room.temperature, "humidity");
    }
    if (room.humidity && room.humidity !== before.humidity && !room.temperature) {
      room.temperature = partnerOf(this._hass, room.humidity, "temperature");
    }
    const rooms = [...this._config.rooms];
    rooms[i] = room;
    this._config = { ...this._config, rooms };
    this._emit();
    this._renderRooms();
  }
  _add(list) {
    if (!list.length) return;
    this._config = { ...this._config, rooms: [...this._config.rooms, ...list] };
    this._emit();
    this._renderRooms();
  }
  _remove(i) {
    this._config = { ...this._config, rooms: this._config.rooms.filter((_, k) => k !== i) };
    this._emit();
    this._renderRooms();
  }
  _move(i) {
    if (i < 1) return;
    const rooms = [...this._config.rooms];
    [rooms[i - 1], rooms[i]] = [rooms[i], rooms[i - 1]];
    this._config = { ...this._config, rooms };
    this._emit();
    this._renderRooms();
  }
};

// src/index.js
async function register() {
  for (let i = 0; i < 600 && !window.customElements.get("home-assistant") && document.querySelector("home-assistant"); i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const registry = window.customElements;
  if (!registry.get("hygrometer-card")) registry.define("hygrometer-card", HygrometerCard);
  if (!registry.get("hygrometer-card-editor")) registry.define("hygrometer-card-editor", HygrometerCardEditor);
}
register();
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "hygrometer-card")) {
  window.customCards.push({
    type: "hygrometer-card",
    name: t(void 0, "card_name"),
    description: t(void 0, "card_description"),
    preview: true,
    documentationURL: "https://github.com/benkl/hygrometer-card"
  });
}
console.info(
  `%c benkl %c hygrometer ${VERSION} `,
  "background:#17222e;color:#fff;font-weight:600;border-radius:3px 0 0 3px",
  "background:#e0b44f;color:#17222e;border-radius:0 3px 3px 0"
);

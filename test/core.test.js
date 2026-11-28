import assert from "node:assert/strict";
import { test } from "node:test";
import { PALETTES, colorValue, normalizeConfig, pairRooms, partnerOf, roomColor, roomIcon, roomName, roomSubtitle, shade, stubConfig } from "../src/config.js";
import { STRINGS, formatNumber } from "../src/i18n.js";
import { bucket, extent, mergeExtents, monotonePath, sparkPaths, toPoints } from "../src/spark.js";

globalThis.HTMLElement ??= class {};

const hass = {
  locale: { language: "de" },
  areas: { wz: { name: "Wohnzimmer", icon: "mdi:sofa" }, bad: { name: "Bad" } },
  devices: { d1: { name: "WZ Hygrometer", area_id: "wz" }, d2: { name: "Bad Hygrometer", area_id: "bad" }, d3: { name: "Lonely" } },
  entities: {
    "sensor.wz_t": { device_id: "d1" },
    "sensor.wz_h": { device_id: "d1" },
    "sensor.wz_batt": { device_id: "d1", entity_category: "diagnostic" },
    "sensor.bad_t": { device_id: "d2" },
    "sensor.bad_h": { device_id: "d2" },
    "sensor.lonely_t": { device_id: "d3" },
  },
  states: {
    "sensor.wz_t": { state: "22.3", attributes: { device_class: "temperature", unit_of_measurement: "°C" } },
    "sensor.wz_h": { state: "38", attributes: { device_class: "humidity", unit_of_measurement: "%" } },
    "sensor.wz_batt": { state: "90", attributes: { device_class: "battery" } },
    "sensor.bad_t": { state: "21.8", attributes: { device_class: "temperature" } },
    "sensor.bad_h": { state: "41.9", attributes: { device_class: "humidity" } },
    "sensor.lonely_t": { state: "19", attributes: { device_class: "temperature", friendly_name: "Lonely T" } },
  },
};

test("config: rooms list, single-room shorthand and defaults", () => {
  const c = normalizeConfig({ rooms: [{ temperature: "sensor.a", humidity: "sensor.b" }, { name: "x" }] });
  assert.equal(c.rooms.length, 1, "rooms without sensors are dropped");
  assert.equal(c.hours, 24);
  assert.equal(c.temperature_color, "", "empty: the card falls back to the benkl warm colour");
  const s = normalizeConfig({ name: "Bad", temperature: "sensor.t", hours: 999 });
  assert.deepEqual(s.rooms, [{ name: "Bad", temperature: "sensor.t" }]);
  assert.equal(s.hours, 168);
  assert.equal(normalizeConfig({}).rooms.length, 0);
  assert.throws(() => normalizeConfig("nope"));
  assert.equal(normalizeConfig({}).layout, "rows");
  assert.equal(normalizeConfig({ layout: "combined" }).layout, "combined");
  assert.equal(normalizeConfig({ layout: "bogus" }).layout, "rows");
});

test("combined chart shades stay in the metric's colour family", () => {
  assert.equal(shade("temperature", 0, 1), "var(--hg-temperature)");
  const all = Array.from({ length: 6 }, (_, i) => shade("humidity", i, 6));
  assert.equal(new Set(all).size, 6, "every room gets its own shade");
  assert.ok(all.every((c) => c.includes("var(--hg-humidity)")));
  assert.match(all[0], /#2f5f99/);
  assert.match(all[5], /#8fc1e3/);
});

test("colours: HA names map to theme variables, CSS passes through", () => {
  assert.equal(colorValue("orange"), "var(--orange-color, orange)");
  assert.equal(colorValue("light-blue"), "var(--light-blue-color, lightblue)");
  assert.equal(colorValue("primary"), "var(--primary-color)");
  assert.equal(colorValue("#ff8800"), "#ff8800");
  assert.equal(colorValue("", "orange"), "var(--orange-color, orange)");
});

test("discovery: pairs temperature and humidity per device, named by area", () => {
  const rooms = pairRooms(hass);
  assert.deepEqual(rooms, [
    { temperature: "sensor.bad_t", humidity: "sensor.bad_h" },
    { temperature: "sensor.wz_t", humidity: "sensor.wz_h" },
  ]);
  assert.equal(roomName(hass, rooms[1]), "Wohnzimmer");
  assert.equal(roomName(hass, { name: "Mine", temperature: "sensor.wz_t" }), "Mine");
  assert.equal(roomName(hass, { temperature: "sensor.lonely_t" }), "Lonely");
  assert.equal(partnerOf(hass, "sensor.wz_t", "humidity"), "sensor.wz_h");
  assert.equal(partnerOf(hass, "sensor.lonely_t", "humidity"), undefined);
  assert.deepEqual(stubConfig(hass).rooms.length, 1);
  assert.deepEqual(stubConfig({ states: {} }), { rooms: [] });
});

test("history rows become sorted numeric points", () => {
  const pts = toPoints([
    { s: "21.5", lu: 200 },
    { s: "unavailable", lu: 150 },
    { s: "21.0", lc: 100 },
    { state: "22", last_updated: new Date(300000).toISOString() },
  ]);
  assert.deepEqual(pts, [
    { t: 100000, v: 21 },
    { t: 200000, v: 21.5 },
    { t: 300000, v: 22 },
  ]);
});

test("bucket: means, carry-forward and leading gaps", () => {
  const pts = [
    { t: 0, v: 20 },
    { t: 15, v: 22 },
    { t: 18, v: 24 },
  ];
  assert.deepEqual(bucket(pts, 0, 40, 4), [20, 23, 24, 24]);
  assert.deepEqual(bucket([{ t: 25, v: 5 }], 0, 40, 4), [null, null, 5, 5]);
  assert.deepEqual(bucket([], 0, 10, 3), [null, null, null]);
});

test("extent: min span keeps flat lines flat", () => {
  assert.deepEqual(extent([21, 21.2, null], 1), [20.6, 21.6]);
  assert.deepEqual(extent([10, 30], 4), [10, 30]);
  assert.equal(extent([null, null]), null);
  assert.deepEqual(mergeExtents([[1, 2], null, [0, 1.5]]), [0, 2]);
});

test("sparkline: finite paths inside the box, split at gaps, no overshoot", () => {
  const values = [20, 21, 25, 24, null, null, 22, 22, 23];
  const { line, area, points } = sparkPaths(values, 200, 26, extent(values, 1));
  assert.ok(!/NaN|Infinity/.test(line + area));
  assert.equal((line.match(/M/g) ?? []).length, 2, "two segments");
  assert.equal(points[4], null);
  for (const p of points.filter(Boolean)) assert.ok(p[1] >= 3 && p[1] <= 23 && p[0] >= 0 && p[0] <= 200);
  // monotone: control points of a rising segment stay within its y range
  const d = monotonePath([[0, 20], [10, 10], [20, 0]]);
  const ys = [...d.matchAll(/,(-?[\d.]+)/g)].map((m) => +m[1]);
  assert.ok(Math.max(...ys) <= 20 && Math.min(...ys) >= 0);
  assert.equal(sparkPaths([], 100, 26, null).line, "");
});

test("number format follows the HA locale", () => {
  assert.equal(formatNumber(hass, 22.34, 1), "22,3");
  assert.equal(formatNumber({ locale: { language: "en" } }, 22.34, 1), "22.3");
});

test("translations are complete", () => {
  const keys = Object.keys(STRINGS.en).sort();
  for (const [lang, table] of Object.entries(STRINGS)) assert.deepEqual(Object.keys(table).sort(), keys, lang);
});

test("palettes: distinct room colours, own colour wins, warm_cool falls back to shades", () => {
  assert.equal(normalizeConfig({}).palette, "benkl");
  assert.equal(normalizeConfig({ palette: "nope" }).palette, "benkl");
  for (const [name, list] of Object.entries(PALETTES)) {
    assert.ok(list.length >= 8, name);
    assert.equal(new Set(list).size, list.length, name);
  }
  assert.equal(roomColor("vivid", "temperature", 1, 6), PALETTES.vivid[1]);
  assert.equal(roomColor("vivid", "humidity", 1, 6), PALETTES.vivid[1], "same colour in both charts");
  assert.equal(roomColor("vivid", "temperature", 11, 12), PALETTES.vivid[1], "wraps around");
  assert.equal(roomColor("vivid", "temperature", 0, 6, "#123456"), "#123456");
  assert.equal(roomColor("warm_cool", "humidity", 0, 6), shade("humidity", 0, 6));
});

test("room icon and subtitle come from the area", () => {
  const wz = { temperature: "sensor.wz_t", humidity: "sensor.wz_h" };
  assert.equal(roomIcon(hass, wz), "mdi:sofa");
  assert.equal(roomIcon(hass, { ...wz, icon: "mdi:fridge" }), "mdi:fridge");
  assert.equal(roomIcon(hass, { temperature: "sensor.bad_t" }), "mdi:home-thermometer-outline");
  assert.equal(roomSubtitle(hass, wz), "");
  assert.equal(roomSubtitle(hass, { ...wz, name: "Küche" }), "Wohnzimmer");
  assert.equal(roomSubtitle(hass, { ...wz, name: "Wohnzimmer" }), "");
  assert.deepEqual(normalizeConfig({ rooms: [{ ...wz, icon: "mdi:x", color: "red" }] }).rooms[0].color, "red");
});

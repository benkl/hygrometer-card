import {
  DECIMALS,
  METRICS,
  MIN_SPAN,
  PALETTES,
  colorValue,
  normalizeConfig,
  roomColor,
  roomIcon,
  roomName,
  roomSubtitle,
  stubConfig,
} from "./config.js";
import { formatNumber, formatTime, t } from "./i18n.js";
import { bucket, extent, mergeExtents, sparkPaths, toPoints } from "./spark.js";
import { styles } from "./styles.js";

export const VERSION = "1.5.0";

const SPARK_HEIGHT = 26;
const PLOT_HEIGHT = 56;
const REFETCH_MS = 15 * 60 * 1000;

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export class HygrometerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._points = new Map(); // entity_id → [{t, v}]
    this._seen = new Map(); // entity_id → last state object
    this._geometry = new Map(); // svg → {values, times, points}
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
    this._fetchKey = undefined;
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
    const start = new Date(Date.now() - this._config.hours * 3600e3);
    try {
      const result = await hass.callWS({
        type: "history/history_during_period",
        start_time: start.toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      if (this._fetchKey !== key) return;
      for (const id of ids) this._points.set(id, toPoints(result?.[id]));
      this._schedule();
    } catch (err) {
      this._fetchKey = undefined;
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
    const uid = (this._uid ??= Math.random().toString(36).slice(2, 8));
    const icon = c.show_icons ? `<span class="icon"><ha-icon></ha-icon></span>` : "";
    const label = c.show_names
      ? `<div class="label">${icon}<span class="names"><span class="name"></span><span class="sub"></span><span class="when"></span></span></div>`
      : "";
    const rows = c.rooms
      .map((room, i) => {
        const metrics = METRICS.filter((m) => room[m]);
        const cols = [c.show_names ? "minmax(96px, 1.2fr)" : "", ...metrics.map(() => "minmax(0, 1fr)")].join(" ");
        return `<div class="row${c.show_names ? " labelled" : ""}" data-room="${i}" style="grid-template-columns:${cols}">
          ${label}
          ${metrics
            .map((m) => {
              const gradient = `hg-${uid}-${i}-${m}`;
              return `<button class="metric ${m}" type="button" data-metric="${m}" data-entity="${esc(room[m])}">
                <span class="value"><b>–</b><small></small></span>
                <svg class="spark" height="${SPARK_HEIGHT}" aria-hidden="true">
                  <defs><linearGradient id="${gradient}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop0"></stop><stop offset="1" class="stop1"></stop></linearGradient></defs>
                  <path class="area" style="fill:url(#${gradient})"></path><path class="line"></path>
                  <circle class="end" r="2.5"></circle>
                  <line class="cursor" y1="0" y2="${SPARK_HEIGHT}"></line><circle class="dot" r="3.5"></circle>
                </svg>
              </button>`;
            })
            .join("")}
        </div>`;
      })
      .join("");
    this.style.setProperty("--hg-temperature", colorValue(c.temperature_color, "var(--bk-warm)"));
    this.style.setProperty("--hg-humidity", colorValue(c.humidity_color, "var(--bk-water)"));
    const combined = c.layout === "combined";
    // the shared benkl header (24 px, 12 px above the content)
    const top = c.title
      ? `<div class="bk-head">${c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : ""}<div class="bk-title">${esc(c.title)}</div></div>`
      : "";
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
      this._frame = undefined;
      this._render();
    });
  }

  _render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return;
    const end = Date.now();
    const start = end - c.hours * 3600e3;
    if (c.layout === "combined") {
      this._renderCombined(start, end);
      return;
    }

    // bucket every series to its own width first, so a shared scale can be computed per metric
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
    value.querySelector("b").textContent = Number.isFinite(v)
      ? formatNumber(this._hass, v, DECIMALS[button.dataset.metric])
      : "–";
    value.querySelector("small").textContent = Number.isFinite(v)
      ? state.attributes?.unit_of_measurement ?? ""
      : "";
    button.title = `${state?.attributes?.friendly_name ?? button.dataset.entity}`;
  }

  _hover(button, svg, ev) {
    const geo = this._geometry.get(svg);
    if (!geo || !geo.points.length) return;
    const box = svg.getBoundingClientRect();
    const x = ev.clientX - box.left;
    const n = geo.points.length;
    let i = Math.round((x / box.width) * (n - 1));
    i = Math.max(0, Math.min(n - 1, i));
    // nearest bucket that has data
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
    const charts = metrics
      .map(
        (m) => `<div class="chart ${m}" data-metric="${m}">
          <div class="chart-head"><span class="chart-label bk-label">${esc(t(this._hass, m))}</span><span class="range"></span></div>
          <svg class="plot" height="${PLOT_HEIGHT}" aria-hidden="true">
            ${c.rooms
              .map((r, i) =>
                r[m]
                  ? `<g class="series" data-room="${i}" style="--c:${esc(roomColor(c.palette, m, i, n, r.color))}"><path class="area"></path><path class="line"></path><circle class="dot" r="3"></circle></g>`
                  : "",
              )
              .join("")}
            <line class="cursor" y1="0" y2="${PLOT_HEIGHT}"></line>
          </svg>
        </div>`,
      )
      .join("");
    const legend = c.rooms
      .map(
        (r, i) => `<button class="item" type="button" data-room="${i}">
          <span class="swatch${PALETTES[c.palette] || r.color ? " single" : ""}">${
            PALETTES[c.palette] || r.color
              ? `<i style="background:${esc(roomColor(c.palette, metrics[0], i, n, r.color))}"></i>`
              : metrics.map((m) => `<i style="background:${r[m] ? roomColor(c.palette, m, i, n) : "transparent"}"></i>`).join("")
          }</span>
          <span class="name"></span>
          ${metrics.map((m) => `<span class="v ${m}" data-metric="${m}"></span>`).join("")}
        </button>`,
      )
      .join("");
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
    const on = i !== null && i !== undefined;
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
      // idle: min–max range; while hovering the same slot shows the time (no layout shift)
      const rangeText = range
        ? `${formatNumber(hass, range[0], DECIMALS[metric])}–${formatNumber(hass, range[1], DECIMALS[metric])} ${unit}`
        : "";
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
    if (value === null || value === undefined || !Number.isFinite(value)) return "–";
    return `${formatNumber(this._hass, value, DECIMALS[metric])}${metric === "temperature" ? "°" : " %"}`;
  }

  _hoverCombined(fraction) {
    this._hoverFraction = fraction;
    const root = this.shadowRoot;
    const rooms = this._config.rooms;
    const hovering = fraction !== null;
    root.querySelector("ha-card").classList.toggle("hover", hovering);
    const values = new Map(); // "room|metric" → value
    let time = "";
    for (const chart of this._combined?.charts ?? []) {
      const i = Math.round((fraction ?? 1) * (chart.n - 1));
      const x = (i / Math.max(1, chart.n - 1)) * chart.width;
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
}

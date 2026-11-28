import { DECIMALS, METRICS, MIN_SPAN, colorValue, normalizeConfig, roomName, stubConfig } from "./config.js";
import { formatNumber, formatTime, t } from "./i18n.js";
import { bucket, extent, mergeExtents, sparkPaths, toPoints } from "./spark.js";
import { styles } from "./styles.js";

export const VERSION = "1.0.0";

const SPARK_HEIGHT = 26;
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
    const label = c.show_names ? `<div class="label"><span class="name"></span><span class="when"></span></div>` : "";
    const rows = c.rooms
      .map((room, i) => {
        const metrics = METRICS.filter((m) => room[m]);
        const cols = [c.show_names ? "minmax(56px, 0.8fr)" : "", ...metrics.map(() => "minmax(0, 1fr)")].join(" ");
        return `<div class="row${c.show_names ? " labelled" : ""}" data-room="${i}" style="grid-template-columns:${cols}">
          ${label}
          ${metrics
            .map(
              (m) => `<button class="metric ${m}" type="button" data-metric="${m}" data-entity="${esc(room[m])}">
                <span class="value"><b>–</b><small></small></span>
                <svg class="spark" height="${SPARK_HEIGHT}" aria-hidden="true">
                  <path class="area"></path><path class="line"></path>
                  <line class="cursor" y1="0" y2="${SPARK_HEIGHT}"></line><circle class="dot" r="3.5"></circle>
                </svg>
              </button>`,
            )
            .join("")}
        </div>`;
      })
      .join("");
    this.style.setProperty("--hg-temperature", colorValue(c.temperature_color, "orange"));
    this.style.setProperty("--hg-humidity", colorValue(c.humidity_color, "light-blue"));
    this.shadowRoot.innerHTML = `<style>${styles}</style>
      <ha-card>
        ${c.title ? `<div class="title">${esc(c.title)}</div>` : ""}
        ${c.rooms.length ? rows : `<div class="empty">${esc(t(this._hass, "no_rooms"))}</div>`}
      </ha-card>`;
    this._geometry.clear();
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

    // bucket every series to its own width first, so a shared scale can be computed per metric
    const items = [];
    for (const row of this.shadowRoot.querySelectorAll(".row")) {
      const room = c.rooms[+row.dataset.room];
      const name = row.querySelector(".name");
      if (name) name.textContent = roomName(hass, room);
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

  _moreInfo(entityId) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }
}

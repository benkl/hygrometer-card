import { DEFAULTS, PALETTES, PALETTE_NAMES, normalizeConfig, pairRooms, partnerOf, roomColor, roomName } from "./config.js";
import { t } from "./i18n.js";

const MDI_DELETE = "M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z";
const MDI_UP = "M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z";

const EDITOR_CSS = `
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

/** Visual editor: general options via ha-form, plus a list of rooms (name, temperature, humidity). */
export class HygrometerCardEditor extends HTMLElement {
  setConfig(config) {
    const { temperature, humidity, name, ...rest } = config ?? {};
    this._config = { ...rest, rooms: normalizeConfig(config).rooms };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _label = (schema) => t(this._hass, `cfg_${schema.name}`);

  _generalSchema() {
    return [
      {
        name: "layout",
        selector: {
          select: {
            mode: "box",
            options: [
              { value: "rows", label: t(this._hass, "layout_rows") },
              { value: "combined", label: t(this._hass, "layout_combined") },
            ],
          },
        },
      },
      ...(this._config.layout === "combined"
        ? [
            {
              name: "palette",
              selector: {
                select: {
                  mode: "dropdown",
                  options: PALETTE_NAMES.map((p) => ({ value: p, label: t(this._hass, `palette_${p}`) })),
                },
              },
            },
          ]
        : []),
      {
        type: "grid",
        name: "",
        schema: [
          { name: "title", selector: { text: {} } },
          { name: "icon", selector: { icon: { placeholder: "mdi:thermometer-water" } } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "hours", selector: { number: { min: 1, max: 168, step: 1, mode: "box", unit_of_measurement: "h" } } },
          { name: "shared_scale", selector: { boolean: {} } },
          { name: "show_names", selector: { boolean: {} } },
          { name: "show_icons", selector: { boolean: {} } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "temperature_color", selector: { ui_color: {} } },
          { name: "humidity_color", selector: { ui_color: {} } },
        ],
      },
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
          { name: "icon", selector: { icon: {} } },
        ],
      },
      ...(this._config.layout === "combined" ? [{ name: "color", selector: { ui_color: {} } }] : []),
      {
        type: "grid",
        name: "",
        schema: [
          { name: "temperature", selector: sensor("temperature") },
          { name: "humidity", selector: sensor("humidity") },
        ],
      },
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
      // "icon" here is the title icon; rooms have their own icon field with the same name
      this._general.computeLabel = (s) => (s.name === "icon" ? t(this._hass, "cfg_title_icon") : this._label(s));
      this._general.addEventListener("value-changed", (ev) => {
        const { rooms, ...general } = ev.detail.value;
        this._config = { ...general, rooms: this._config.rooms };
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
      }),
    );
  }

  _renderRooms() {
    const rooms = this._config.rooms;
    // rebuild only when the number of rooms changes, so typing keeps focus
    const key = `${rooms.length}|${this._config.layout}`;
    if (this._roomKey !== key || !this._roomsEl.firstChild) {
      this._roomKey = key;
      this._roomsEl.replaceChildren(this._roomsHeader(), ...rooms.map((_, i) => this._roomBox(i)), this._actions());
    }
    this._roomsEl.querySelectorAll(".room").forEach((box, i) => {
      const form = box.querySelector("ha-form");
      form.hass = this._hass;
      form.data = rooms[i];
      box.querySelector(".room-head span").textContent = `${t(this._hass, "room")} ${i + 1} · ${roomName(this._hass, rooms[i])}`;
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
    // picking one sensor fills in its partner on the same device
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
}

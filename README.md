<h1 align="center">Hygrometer Card</h1>

<p align="center">
  <b>Compact temperature and humidity sparklines for Home Assistant.</b><br>
  One quiet row per room, or every room in one combined chart: warm ochre for temperature, water blue for humidity.
</p>

<p align="center">
  <a href="https://hacs.xyz"><img src="https://img.shields.io/badge/HACS-Custom-41BDF5.svg?logo=homeassistantcommunitystore&logoColor=white" alt="HACS Custom"></a>
  <a href="https://github.com/benkl/hygrometer-card/releases"><img src="https://img.shields.io/github/v/release/benkl/hygrometer-card?display_name=tag&sort=semver" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Home%20Assistant-2024.4%2B-41BDF5?logo=homeassistant&logoColor=white" alt="Home Assistant 2024.4+">
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="Zero dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/benkl/hygrometer-card" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=benkl&repository=hygrometer-card&category=plugin"><img src="https://my.home-assistant.io/badges/hacs_repository.svg" alt="Open your Home Assistant instance and open this repository in HACS."></a>
</p>

![Hygrometer cards in the light theme: single rooms, the combined chart, all rooms as rows, shared scale and a narrow card](docs/images/light.png)

![The same cards in the dark theme](docs/images/dark.png)

<p align="center"><sub>Demo data. A single room is one 60 px card; every further room adds a 44 px row. The combined chart fits six rooms in about 220 px.</sub></p>

## Highlights

- 📏 **Compact.** One room fits in about 60 px, half the height of a typical sensor graph card. Six rooms with a title fit in about 300 px.
- 🎨 **Two colours, one glance.** Temperature in warm ochre, humidity in water blue, from the shared [benkl palette](https://github.com/benkl/benkl-design). Pick any other HA colour in the editor.
- 🧭 **Hover or touch to read the past.** The value shows the reading at that point and the room name turns into the time.
- 🏠 **One card per room, or one card for the whole home.** The same card handles both; the room name comes from the sensor's area.
- 📈 **Combined chart.** `layout: combined` draws every room into one temperature and one humidity chart with a legend of
  current values. Tap a room to highlight its lines; hover or touch the chart to read every room at that time.
- 🎨 **Palettes.** Five categorical palettes (`benkl`, `vivid`, `bright`, `pastel`, `nordic`) give each room one colour in both charts,
  and `warm_cool` keeps temperature in warm and humidity in cool shades. Any room can also get its own colour.
- 🏷️ **Named rows.** Each row shows the area's icon, the hygrometer's name and, if the name is a spot inside a room
  ("Küche" in the Wohnzimmer area), the room below it.
- 🧩 **Visual editor.** Pick a temperature sensor and the humidity sensor on the same device is filled in for you. **Add all hygrometers** finds every device that has both.
- ⚖️ **Shared scale (optional).** Draw every room on the same axis to compare rooms instead of each room's own swing.
- 🌍 **Localized** in English, German and French, with your Home Assistant number and time format.
- ⚡ **Light.** One 31 KB file with no dependencies. It reads the recorder history once, then follows live state changes.

## Installation

### HACS (recommended)

[![Open your Home Assistant instance and open this repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=benkl&repository=hygrometer-card&category=plugin)

1. Click the button above, or go to **HACS → ⋮ → Custom repositories**, add
   `https://github.com/benkl/hygrometer-card` and choose type **Dashboard**.
2. Install **Hygrometer Card**. HACS adds the dashboard resource for you.
3. Reload your browser, then edit a dashboard → **Add card** → **Hygrometer**.

### Manual

1. Download `hygrometer-card.js` from the [latest release](https://github.com/benkl/hygrometer-card/releases/latest)
   into `config/www/`.
2. **Settings → Dashboards → ⋮ → Resources → Add resource**:
   URL `/local/hygrometer-card.js`, type **JavaScript module**.
3. Reload your browser.

## Configuration

Use the visual editor, or YAML.

One room:

```yaml
type: custom:hygrometer-card
rooms:
  - temperature: sensor.wohnzimmer_hygrometer_temperature
    humidity: sensor.wohnzimmer_hygrometer_humidity
```

The whole home, one row per room:

```yaml
type: custom:hygrometer-card
title: Innenräume
rooms:
  - temperature: sensor.buro_hygrometer_temperature
    humidity: sensor.buro_hygrometer_humidity
  - name: Küche            # where it hangs; the area is shown below
    icon: mdi:silverware-fork-knife
    temperature: sensor.wohnzimmer_hygrometer_temperature
    humidity: sensor.wohnzimmer_hygrometer_humidity
  - name: Bathroom
    temperature: sensor.bad_hygrometer_temperature
    humidity: sensor.bad_hygrometer_humidity
```

| Option | Default | Description |
| --- | --- | --- |
| `palette` | `benkl` | Combined chart colours: `benkl`, `vivid`, `bright`, `pastel`, `nordic` or `warm_cool`. |
| `layout` | `rows` | `rows`: one row per room with its own sparklines. `combined`: one chart per metric with every room as a line, plus a legend. |
| `rooms` | | List of rooms. Each has `temperature` and/or `humidity` (sensor entities) and optionally `name`, `icon` and `color` (line colour in the combined chart). |
| `title` | none | Heading above the rows. |
| `icon` | `mdi:thermometer-water` | Icon before the title, like the other benkl cards. Set `icon: ""` for none. |
| `hours` | `24` | Hours of history in the sparklines (1–168). |
| `shared_scale` | `false` | Rows layout: use one vertical scale per metric for all rooms. The combined chart always shares its scale. |
| `show_names` | `true` | Rows layout: show the name column. |
| `show_icons` | `true` | Rows layout: show the area icon next to the name. |
| `temperature_color` | benkl warm | Any Home Assistant colour name (`orange`, `deep-orange`, `primary` …) or CSS colour. |
| `humidity_color` | benkl water | Same, for humidity. |

A room's name defaults to its area, then its device name; its icon defaults to the area's icon. A room with only one sensor shows just that metric.
For a single room you may also write `temperature:`, `humidity:` and `name:` at the top level.

The same rooms as one combined chart:

```yaml
type: custom:hygrometer-card
layout: combined
palette: nordic
title: Innenräume
rooms:
  - temperature: sensor.buro_hygrometer_temperature
    humidity: sensor.buro_hygrometer_humidity
  - temperature: sensor.bad_hygrometer_temperature
    humidity: sensor.bad_hygrometer_humidity
```

In the rows layout, tap a value to open the sensor's more-info dialog with the full history.

## How it works

- **History:** one `history/history_during_period` request for all sensors of the card (minimal response, no attributes),
  refreshed every 15 minutes. Live state changes are appended in between.
- **Buckets:** the history is averaged into one point per ~5 px of sparkline width. Gaps repeat the last value, because
  sensors only report changes.
- **Curves:** monotone cubic interpolation, so the line is smooth but never overshoots a real reading.
  A minimum range (1 °C, 4 %) keeps a steady room from looking noisy.
- **Layout:** container queries stack the room name above the metrics below 300 px, and the two combined charts below 340 px.

## Development

```bash
npm install
npm test          # unit tests (config, discovery, palettes, buckets, curves, translations)
npm run build     # bundles src/ → dist/hygrometer-card.js (and the demo copy)
cd docs && python3 -m http.server   # demo at http://localhost:8000
```

## Part of the benkl cards

Four Home Assistant cards that share one [design language](https://github.com/benkl/benkl-design): the same 4 px grid,
seven type sizes and Nordic data colours, so they sit together on a dashboard.

| Card | |
| --- | --- |
| [Skyscape](https://github.com/benkl/skyscape-weather-card) | Animated, illustrated weather with an hourly and daily information panel |
| [Pollinator](https://github.com/benkl/pollinator) | Pollen forecast fused from up to six sources, with allergy risk |
| **Hygrometer** | Temperature and humidity sparklines, one quiet row per room |
| [Parcels](https://github.com/benkl/ha-parcels-17track) | 17TRACK parcels with status, notifications and an add form |

[![The four benkl cards side by side](https://raw.githubusercontent.com/benkl/benkl-design/main/docs/images/gallery-light.png)](https://benkl.github.io/benkl-design/)

## License

[MIT](LICENSE) © Benjamin Kleinert

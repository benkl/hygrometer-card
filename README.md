<p align="center">
  <img src="docs/images/logo.png" width="128" height="128" alt="Hygrometer Card logo">
</p>

<h1 align="center">Hygrometer Card</h1>

<p align="center">
  Compact temperature and humidity sparklines for Home Assistant: one quiet row per room, or every room in one chart.
</p>

<p align="center">
  <a href="https://hacs.xyz"><img src="https://img.shields.io/badge/HACS-Custom-41BDF5?logo=homeassistantcommunitystore&logoColor=white" alt="HACS"></a>
  <a href="https://github.com/benkl/hygrometer-card/releases"><img src="https://img.shields.io/github/v/release/benkl/hygrometer-card?sort=semver" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/benkl/hygrometer-card" alt="License"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dark.png">
  <img src="docs/images/light.png" alt="Hygrometer cards: single rooms, rows with a title, and three combined charts">
</picture>

## Features

- **Rows:** one 48 px row per room with the current values and 24 h sparklines. Hover or touch a line to read the past; tap a value for the full history.
- **Combined chart:** every room as a line in one temperature and one humidity chart, with a legend of current values. Tap a room to highlight it.
- **Names from your home:** the room's area gives the name and icon. Name a hygrometer after where it hangs and the area appears underneath.
- **Visual editor:** picking a temperature sensor fills in the humidity sensor of the same device; *Add all hygrometers* adds every device that has both.
- **Palettes** for the combined chart: `benkl`, `vivid`, `bright`, `pastel`, `nordic` and `warm_cool`.
- English, German and French. One 56 KB file, no dependencies.

## Install

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=benkl&repository=hygrometer-card&category=plugin)

Open the link, install **Hygrometer Card** and reload the browser. HACS adds the dashboard resource.

<details>
<summary>Manual install</summary>

Copy `hygrometer-card.js` from the [latest release](https://github.com/benkl/hygrometer-card/releases/latest) to `config/www/`,
then add `/local/hygrometer-card.js` as a *JavaScript module* under **Settings → Dashboards → ⋮ → Resources**.
</details>

## Use

Add the **Hygrometer** card from the card picker, or in YAML:

```yaml
type: custom:hygrometer-card
rooms:
  - temperature: sensor.office_temperature
    humidity: sensor.office_humidity
  - name: Kitchen          # where it hangs; the area is shown below
    temperature: sensor.living_room_temperature
    humidity: sensor.living_room_humidity
```

All rooms in one chart:

```yaml
type: custom:hygrometer-card
layout: combined
title: Indoors
rooms:
  - temperature: sensor.office_temperature
    humidity: sensor.office_humidity
  - temperature: sensor.bathroom_temperature
    humidity: sensor.bathroom_humidity
```

## Options

| Option | Default | |
| --- | --- | --- |
| `rooms` | | List of rooms, see below. |
| `layout` | `rows` | `rows` or `combined`. |
| `title` | | Header text. |
| `icon` | `mdi:thermometer-water` | Icon before the title. `""` hides it. |
| `hours` | `24` | Hours of history, 1–168. |
| `palette` | `benkl` | Combined chart colours: `benkl`, `vivid`, `bright`, `pastel`, `nordic`, `warm_cool`. |
| `shared_scale` | `false` | Rows: one vertical scale for all rooms. The combined chart always shares it. |
| `show_names` | `true` | Rows: show the name column. |
| `show_icons` | `true` | Rows: show the area icon. |
| `temperature_color` | warm ochre | Rows: any Home Assistant colour name or CSS colour. |
| `humidity_color` | water blue | Rows: the same, for humidity. |

| Room option | |
| --- | --- |
| `temperature`, `humidity` | Sensor entities. One of them is enough. |
| `name` | Defaults to the area, then the device name. |
| `icon` | Defaults to the area's icon. |
| `color` | Line colour in the combined chart. |

## How it works

The card loads the recorder history once (one request for all sensors, no attributes) and refreshes it every 15 minutes.
Live state changes are added in between. The history is averaged into one point every few pixels and drawn as a
monotone curve, which never overshoots a real reading. A minimum range of 1 °C and 4 % keeps a steady room flat.

## Development

```bash
npm install
npm test
npm run build     # src/ → dist/hygrometer-card.js; docs/index.html is the demo
```

## benkl cards

Hygrometer shares its [design language](https://github.com/benkl/benkl-design) with
[Skyscape](https://github.com/benkl/skyscape-weather-card) (weather),
[Pollinator](https://github.com/benkl/pollinator) (pollen) and
[Parcels](https://github.com/benkl/ha-parcels-17track) (17TRACK).

[MIT](LICENSE) © Benjamin Kleinert

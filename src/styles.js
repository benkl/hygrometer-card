// Card styles on top of the shared benkl tokens (src/benkl.js).
import { BENKL_CSS } from "./benkl.js";

export const styles = `${BENKL_CSS}
:host {
  display: block;
}
ha-card {
  display: block;
  padding: var(--bk-inset-y) var(--bk-inset-x);
  container-type: inline-size;
  /* no overflow: hidden here: themes draw rim lights on the card border (::after at inset -1px) */
}
.title {
  padding: 0 0 var(--bk-space-2);
  font-size: var(--bk-text-body);
  font-weight: var(--bk-weight-medium);
  line-height: var(--bk-leading-tight);
  color: var(--primary-text-color);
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
.top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--bk-space-3);
  min-height: 6px;
}
.top .title:empty {
  padding: 0;
}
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
.chart-label {
  font-size: var(--bk-text-micro);
  font-weight: var(--bk-weight-medium);
  letter-spacing: var(--bk-tracking-label);
  text-transform: uppercase;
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
  font-weight: var(--bk-weight-regular);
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

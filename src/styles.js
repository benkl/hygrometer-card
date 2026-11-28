export const styles = `
:host {
  display: block;
}
ha-card {
  display: block;
  padding: 10px 16px;
  container-type: inline-size;
  overflow: hidden;
}
.title {
  padding: 4px 0 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--primary-text-color);
  letter-spacing: 0.01em;
}
.empty {
  padding: 12px 0;
  font-size: 13px;
  color: var(--secondary-text-color);
}

/* rows layout ------------------------------------------------------------- */
.row {
  display: grid;
  align-items: center;
  column-gap: 16px;
  height: 48px;
}
.row + .row {
  margin-top: 6px;
}
.label {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--primary-text-color) 7%, transparent);
  color: var(--primary-text-color);
  --mdc-icon-size: 20px;
}
.names {
  position: relative;
  display: grid;
  min-width: 0;
  line-height: 1.25;
}
.name,
.sub,
.when {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.name {
  font-size: 14px;
  font-weight: 500;
  color: var(--primary-text-color);
}
.sub {
  font-size: 12px;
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
  font-size: 13px;
  color: var(--secondary-text-color);
  font-variant-numeric: tabular-nums;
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
  gap: 10px;
  min-width: 0;
  height: 100%;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.metric:focus-visible {
  outline: 2px solid var(--c);
  outline-offset: -2px;
  border-radius: 6px;
}
.temperature {
  --c: var(--hg-temperature);
}
.humidity {
  --c: var(--hg-humidity);
}
.value {
  flex: none;
  min-width: 3.3em;
  font-size: 16px;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--primary-text-color);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.value small {
  margin-left: 2px;
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0;
  color: var(--secondary-text-color);
}
.value.off b {
  color: var(--disabled-text-color, var(--secondary-text-color));
  font-weight: 400;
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
  gap: 12px;
  min-height: 6px;
}
.top .title:empty {
  padding: 0;
}
.top .when {
  font-size: 12px;
  color: var(--secondary-text-color);
  font-variant-numeric: tabular-nums;
}
.charts {
  display: grid;
  gap: 20px;
  padding: 2px 0 12px;
}
.chart-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 12px;
  color: var(--secondary-text-color);
  white-space: nowrap;
}
.chart-label {
  color: var(--primary-text-color);
  font-weight: 500;
}
.range {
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
  gap: 2px 20px;
}
.item {
  all: unset;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  column-gap: 8px;
  height: 26px;
  font-size: 13px;
  color: var(--primary-text-color);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.item:focus-visible {
  outline: 2px solid var(--primary-color);
  border-radius: 4px;
}
.focused .item:not(.on) {
  opacity: 0.4;
}
.item .name {
  font-size: 13px;
  font-weight: 400;
}
.item.on .name {
  font-weight: 600;
}
.swatch {
  display: flex;
  gap: 2px;
}
.swatch i {
  width: 4px;
  height: 12px;
  border-radius: 2px;
}
.swatch.single i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.v {
  min-width: 2.8em;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.v.humidity {
  color: var(--secondary-text-color);
}
@container (max-width: 340px) {
  .charts {
    grid-template-columns: minmax(0, 1fr) !important;
    gap: 10px;
  }
}

/* narrow cards: name above the two metrics */
@container (max-width: 320px) {
  .row.labelled {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
    grid-template-rows: auto 34px;
    row-gap: 4px;
    height: auto;
  }
  .label {
    grid-column: 1 / -1;
  }
  .icon {
    width: 28px;
    height: 28px;
    --mdc-icon-size: 16px;
  }
}
`;

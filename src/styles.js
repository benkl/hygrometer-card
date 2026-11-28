export const styles = `
:host {
  display: block;
}
ha-card {
  display: block;
  padding: 8px 16px;
  container-type: inline-size;
  overflow: hidden;
}
.title {
  padding: 6px 0 4px;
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

.row {
  display: grid;
  align-items: center;
  column-gap: 14px;
  height: 44px;
}
.row + .row {
  border-top: 1px solid var(--divider-color, rgba(127, 127, 127, 0.15));
}
.label {
  position: relative;
  min-width: 0;
  font-size: 13px;
  line-height: 1.2;
  color: var(--primary-text-color);
}
.name,
.when {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.when {
  position: absolute;
  inset: 0;
  opacity: 0;
  color: var(--secondary-text-color);
  font-variant-numeric: tabular-nums;
}
.row.hover .name {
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
  gap: 8px;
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
  min-width: 3.4em;
  font-size: 15px;
  font-weight: 500;
  color: var(--primary-text-color);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.value small {
  margin-left: 1px;
  font-size: 11px;
  font-weight: 400;
  color: var(--secondary-text-color);
}
.value.off b {
  color: var(--disabled-text-color, var(--secondary-text-color));
  font-weight: 400;
}
.spark {
  flex: 1;
  min-width: 0;
  height: 26px;
  overflow: visible;
  touch-action: pan-y;
}
.area {
  fill: var(--c);
  fill-opacity: 0.14;
  stroke: none;
}
.line {
  fill: none;
  stroke: var(--c);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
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

/* combined layout -------------------------------------------------------- */
.top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  min-height: 8px;
}
.top .title:empty {
  padding: 0;
}
.top .when {
  position: static;
  opacity: 1;
  font-size: 12px;
  color: var(--secondary-text-color);
  font-variant-numeric: tabular-nums;
}
.charts {
  display: grid;
  gap: 18px;
  padding: 2px 0 8px;
}
.chart-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
  font-size: 12px;
  color: var(--secondary-text-color);
  white-space: nowrap;
}
.chart-label {
  color: var(--c);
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
  stroke-width: 1.5;
}
.series .area {
  display: none;
}
.focused .series {
  opacity: 0.15;
}
.focused .series.on {
  opacity: 1;
}
.focused .series.on .area {
  display: block;
}
.focused .series.on .line {
  stroke-width: 2.25;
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
  column-gap: 20px;
  padding: 4px 0 2px;
  border-top: 1px solid var(--divider-color, rgba(127, 127, 127, 0.15));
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
  opacity: 0.45;
}
.item .name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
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
    gap: 8px;
  }
}

/* narrow cards: room name above the two metrics */
@container (max-width: 300px) {
  .row.labelled {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
    grid-template-rows: 18px 32px;
    height: auto;
    padding: 6px 0;
  }
  .label {
    grid-column: 1 / -1;
  }
}
`;

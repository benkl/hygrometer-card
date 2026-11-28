// History bucketing and sparkline geometry. Pure functions, no DOM.

/**
 * Compressed rows from `history/history_during_period` → sorted numeric points.
 * Rows look like {s: "21.4", lu: 1732791000.123} or {s, lc}; older servers send full states.
 */
export function toPoints(rows = []) {
  const out = [];
  for (const row of rows) {
    const v = parseFloat(row.s ?? row.state);
    const seconds = row.lu ?? row.lc;
    const t = seconds !== undefined ? seconds * 1000 : Date.parse(row.last_updated ?? row.last_changed);
    if (Number.isFinite(v) && Number.isFinite(t)) out.push({ t, v });
  }
  return out.sort((a, b) => a.t - b.t);
}

/**
 * Mean per time bucket. Empty buckets repeat the last known value (sensors only report changes);
 * buckets before the first sample stay null.
 */
export function bucket(points, start, end, n) {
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

/** [lo, hi] of the non-null values, widened to at least `minSpan` around the middle. */
export function extent(values, minSpan = 0) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (v === null || v === undefined || !Number.isFinite(v)) continue;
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

export function mergeExtents(list) {
  const valid = list.filter(Boolean);
  if (!valid.length) return null;
  return [Math.min(...valid.map((e) => e[0])), Math.max(...valid.map((e) => e[1]))];
}

const f = (n) => Math.round(n * 10) / 10;

/** Monotone cubic (Fritsch–Carlson): smooth, never overshoots the data. */
export function monotonePath(pts) {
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

/**
 * Line and area paths for values in a w×h box. Null values split the line.
 * Returns the point coordinates too, for the hover cursor.
 */
export function sparkPaths(values, w, h, range, pad = 3) {
  const n = values.length;
  const points = new Array(n).fill(null);
  if (!range || n === 0 || w <= 0) return { line: "", area: "", points };
  const [lo, hi] = range;
  const span = hi - lo || 1;
  const x = (i) => (n === 1 ? w / 2 : (i / (n - 1)) * w);
  const y = (v) => pad + (1 - (v - lo) / span) * (h - 2 * pad);
  const segments = [];
  let current = [];
  values.forEach((v, i) => {
    if (v === null || v === undefined || !Number.isFinite(v)) {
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

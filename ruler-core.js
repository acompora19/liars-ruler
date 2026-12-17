// Liar's Ruler core: the measuring math. No page, no storage, so `node tests/core.test.mjs` can check it.
// All positions are in pixels of the working photo (the photo after its one-time downscale).

export const MM_PER_IN = 25.4;
export const DEFAULT_BALL_MM = 50;
export const FIT_ERR_PX = 2;      // how far off a careful hand-fit of the ball's edge usually is
export const MIN_BALL_PX = 100;   // below this the ball is too small in the photo to trust
export const MIN_ARC_DEG = 90;    // tapped edge points must cover at least this much of the rim
export const MAX_PIXELS = 12_000_000; // iOS Safari refuses canvases over about 16.7 MP; stay well under
export const MAX_SIDE = 4096;

export const SPECIES = ["Northern pike", "Walleye", "Smallmouth bass", "Largemouth bass", "Saugeye", "Other"];

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Millimeters that one photo pixel covers, from the ball's real diameter and its radius in pixels. */
export function mmPerPx(ballMm, rPx) {
  if (!(ballMm > 0) || !(rPx > 0)) return NaN;
  return ballMm / (2 * rPx);
}

/** Length in pixels along nose -> bend points -> tail. */
export function pathPx(points) {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += dist(points[i - 1], points[i]);
  return sum;
}

/** Solve a 3x3 system by Cramer's rule. Returns null when the rows are (nearly) dependent. */
function solve3(m, v) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const scale = Math.max(Math.abs(a), Math.abs(e), Math.abs(i), 1e-300);
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12 * scale * scale * scale) return null;
  return [
    (v[0] * (e * i - f * h) - b * (v[1] * i - f * v[2]) + c * (v[1] * h - e * v[2])) / det,
    (a * (v[1] * i - f * v[2]) - v[0] * (d * i - f * g) + c * (d * v[2] - v[1] * g)) / det,
    (a * (e * v[2] - v[1] * h) - b * (d * v[2] - v[1] * g) + v[0] * (d * h - e * g)) / det,
  ];
}

/** Kasa's algebraic least-squares circle. Fast first guess; biased small on short arcs, which the refine step fixes. */
export function kasaFit(points) {
  const n = points.length;
  if (n < 3) return null;
  let mx = 0, my = 0;
  for (const p of points) { mx += p.x; my += p.y; }
  mx /= n; my /= n;
  let suu = 0, suv = 0, svv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const p of points) {
    const u = p.x - mx, v = p.y - my;
    suu += u * u; suv += u * v; svv += v * v;
    suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9 * Math.max(suu * svv, 1e-300)) return null; // points on a line
  const bu = (suuu + suvv) / 2, bv = (svvv + svuu) / 2;
  const uc = (bu * svv - bv * suv) / det, vc = (suu * bv - suv * bu) / det;
  return { cx: uc + mx, cy: vc + my, r: Math.sqrt(uc * uc + vc * vc + (suu + svv) / n) };
}

/** A few Gauss-Newton steps on the true (geometric) distance from each point to the circle. */
export function refineCircle(points, start, steps = 12) {
  let { cx, cy, r } = start;
  for (let it = 0; it < steps; it++) {
    const m = [0, 0, 0, 0, 0, 0, 0, 0, 0], g = [0, 0, 0];
    for (const p of points) {
      const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      if (d < 1e-9) continue;
      const j = [-dx / d, -dy / d, -1], res = d - r;
      for (let a = 0; a < 3; a++) { g[a] -= j[a] * res; for (let b = 0; b < 3; b++) m[a * 3 + b] += j[a] * j[b]; }
    }
    const step = solve3(m, g);
    if (!step) break;
    cx += step[0]; cy += step[1]; r += step[2];
    if (Math.hypot(step[0], step[1], step[2]) < 1e-7) break;
  }
  return { cx, cy, r };
}

/** Root-mean-square distance from the points to the circle, in pixels. */
export function circleRms(points, c) {
  let s = 0;
  for (const p of points) { const e = Math.hypot(p.x - c.cx, p.y - c.cy) - c.r; s += e * e; }
  return Math.sqrt(s / points.length);
}

/** How many degrees of the rim the points cover: 360 minus the biggest empty gap between neighbors. */
export function arcDeg(points, cx, cy) {
  if (points.length < 2) return 0;
  const a = points.map((p) => Math.atan2(p.y - cy, p.x - cx)).sort((x, y) => x - y);
  let gap = a[0] + 2 * Math.PI - a[a.length - 1];
  for (let i = 1; i < a.length; i++) gap = Math.max(gap, a[i] - a[i - 1]);
  return (2 * Math.PI - gap) * 180 / Math.PI;
}

/**
 * Circle through 3 or more tapped edge points.
 * ok:false comes with a `reason` ("few" | "line" | "arc") and a plain-language `message`.
 */
export function fitCircle(points) {
  if (!points || points.length < 3) return { ok: false, reason: "few", message: `Tap ${3 - (points ? points.length : 0)} more spot${points && points.length === 2 ? "" : "s"} on the ball's edge.` };
  const first = kasaFit(points);
  if (!first) return { ok: false, reason: "line", message: "Those taps are in a straight line. Tap spots around the ball's edge." };
  const c = refineCircle(points, first);
  if (!(c.r > 0) || !Number.isFinite(c.r) || !Number.isFinite(c.cx) || !Number.isFinite(c.cy)) return { ok: false, reason: "line", message: "Those taps are in a straight line. Tap spots around the ball's edge." };
  const arc = arcDeg(points, c.cx, c.cy), rms = circleRms(points, c);
  if (arc < MIN_ARC_DEG) return { ok: false, reason: "arc", ...c, arc, rms, message: "Your taps are bunched together. Add one on a different side of the ball." };
  return { ok: true, ...c, arc, rms };
}

/** Resize a circle by dragging one rim handle while the opposite rim point stays put. `angle` is the handle's direction in radians. */
export function dragRim(circle, angle, to, minR = 2) {
  const ux = Math.cos(angle), uy = Math.sin(angle);
  const ox = circle.cx - circle.r * ux, oy = circle.cy - circle.r * uy;
  const r = Math.max(((to.x - ox) * ux + (to.y - oy) * uy) / 2, minR);
  return { cx: ox + ux * r, cy: oy + uy * r, r };
}

/**
 * The whole measurement.
 * points: nose, any bend points, tail. rPx: ball radius. fitErrPx: how far off the ball's diameter might be, in pixels.
 * Relative error is fitErrPx / ball diameter in pixels; the +/- is that share of the length.
 */
export function measure({ ballMm = DEFAULT_BALL_MM, rPx, points, fitErrPx = FIT_ERR_PX }) {
  const ballPx = 2 * rPx, px = pathPx(points || []);
  const scale = mmPerPx(ballMm, rPx);
  if (!(px > 0) || !Number.isFinite(scale)) return null;
  const mm = px * scale, rel = fitErrPx / ballPx;
  return { px, mm, inches: mm / MM_PER_IN, cm: mm / 10, rel, pmMm: mm * rel, ballPx, mmPerPx: scale, small: ballPx < MIN_BALL_PX };
}

/** The pixel error to assume for a fit. Tapped fits that scatter widely get a wider range than the 2 px floor. */
export function fitErrFor(fit) {
  return fit && fit.rms > 0 ? Math.max(FIT_ERR_PX, 2 * fit.rms) : FIT_ERR_PX;
}

const r1 = (n) => (Math.round(n * 10) / 10).toFixed(1);

/** "38.4 in" or "97.5 cm". */
export function fmtLength(mm, units = "in") {
  if (!Number.isFinite(mm)) return "";
  return units === "cm" ? `${r1(mm / 10)} cm` : `${r1(mm / MM_PER_IN)} in`;
}
/** Just the number, for big readouts. */
export function fmtNumber(mm, units = "in") {
  return Number.isFinite(mm) ? r1(units === "cm" ? mm / 10 : mm / MM_PER_IN) : "";
}
/** The +/- number, rounded up to the next tenth so the range is never understated. */
export function fmtPlusMinus(pmMm, units = "in") {
  if (!Number.isFinite(pmMm)) return "";
  const v = units === "cm" ? pmMm / 10 : pmMm / MM_PER_IN;
  return (Math.max(1, Math.ceil(v * 10 - 1e-9)) / 10).toFixed(1);
}
/** The other unit, for the small second line. */
export const otherUnits = (units) => (units === "cm" ? "in" : "cm");

/** Size to shrink a photo to, once, before any fitting. Never enlarges. */
export function workSize(w, h, maxPixels = MAX_PIXELS, maxSide = MAX_SIDE) {
  const s = Math.min(1, Math.sqrt(maxPixels / (w * h)), maxSide / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)), scale: s };
}

/** No calipers: a paper strip wrapped once around the ball, measured flat. */
export const stripToDiameter = (stripMm) => stripMm / Math.PI;

/** A ball diameter someone could really have typed (10 to 200 mm). */
export function cleanBallMm(v) {
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
  return Number.isFinite(n) && n >= 10 && n <= 200 ? Math.round(n * 100) / 100 : null;
}

/** Index to insert a new bend point at (the middle of the longest stretch), and where to put it. */
export function bendSpot(points) {
  if (points.length < 2) return null;
  let best = 1, len = -1;
  for (let i = 1; i < points.length; i++) { const d = dist(points[i - 1], points[i]); if (d > len) { len = d; best = i; } }
  const a = points[best - 1], b = points[best];
  return { index: best, point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
}

/** File-name-safe summary for a shared card, like "liars-ruler-northern-pike-38.4in". */
export function cardName(species, mm, units = "in") {
  const slug = String(species || "fish").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "fish";
  return `liars-ruler-${slug}-${fmtNumber(mm, units)}${units}`;
}

/* ---------- numbered balls and their NFC tags ---------- */

/** A ball number someone could have engraved: a whole number from 1 to 99. Anything else is null. */
export function cleanBallNumber(v) {
  const s = String(v == null ? "" : v).trim();
  return /^[1-9]\d?$/.test(s) ? Number(s) : null;
}

/** A tidy ball list: valid numbers and sizes only, one entry per number, in order, and never empty. */
export function cleanBalls(list, fallbackMm = DEFAULT_BALL_MM) {
  const seen = new Map();
  for (const b of Array.isArray(list) ? list : []) {
    const n = cleanBallNumber(b && b.n), mm = cleanBallMm(b && b.mm);
    if (n != null && mm != null && !seen.has(n)) seen.set(n, { n, mm });
  }
  if (!seen.size) seen.set(1, { n: 1, mm: cleanBallMm(fallbackMm) ?? DEFAULT_BALL_MM });
  return [...seen.values()].sort((a, b) => a.n - b.n);
}

/** The lowest ball number not in the list yet (null once 1 to 99 are all taken). */
export function nextBallNumber(balls) {
  const used = new Set(balls.map((b) => b.n));
  for (let n = 1; n <= 99; n++) if (!used.has(n)) return n;
  return null;
}

/** The link to write onto ball n's tag: the app's own address with ?ball=n on the end. */
export function tagUrl(pageUrl, n) {
  const u = new URL("./", pageUrl);
  u.search = `?ball=${n}`; u.hash = "";
  return u.href;
}
/** The same link in the form a Shortcuts "Open URL" step is reported to need to open the Home Screen app. */
export const webappUrl = (url) => String(url).replace(/^https?:/, "webapp:");

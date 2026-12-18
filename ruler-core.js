// Liar's Ruler core: the measuring math. No page, no storage, so `node tests/core.test.mjs` can check it.
// All positions are in pixels of the working photo (the photo after its one-time downscale).
import { cleanWx } from "./weather-core.js";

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

/* ---------- finding the ball's edge automatically ----------
   Two passes. findBall looks at a small, shrunk window around the tap and finds roughly where the ball is.
   rimPoints + fitBallRim then work on the photo at full detail and place the edge to a fraction of a pixel.
   All take plain RGBA pixel arrays, so they run in tests without a browser. */

/** Edge strength and direction at each pixel, from whichever color channel changes most there. Yellow on a white sky only shows in blue. */
function colorEdges(rgba, w, h) {
  const gx = new Float32Array(w * h), gy = new Float32Array(w * h), mag = new Float32Array(w * h), row = w * 4;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4; let best = 0, bx = 0, by = 0;
    for (let c = 0; c < 3; c++) {
      const j = i + c;
      const a = rgba[j - row - 4], b = rgba[j - row], d = rgba[j - row + 4], e = rgba[j - 4], f = rgba[j + 4], g = rgba[j + row - 4], k = rgba[j + row], l = rgba[j + row + 4];
      const sx = (d + 2 * f + l) - (a + 2 * e + g), sy = (g + 2 * k + l) - (a + 2 * b + d), m = sx * sx + sy * sy;
      if (m > best) { best = m; bx = sx; by = sy; }
    }
    const p = y * w + x; mag[p] = Math.sqrt(best); gx[p] = bx; gy[p] = by;
  }
  return { gx, gy, mag };
}

/**
 * Rough ball finder for a small image (about 240 px square) with the tap somewhere on the ball.
 * Every edge pixel votes for circle centers along the direction its edge faces; real circles pile votes on one spot, straight edges don't.
 * Returns { cx, cy, r, score } in this image's pixels, or null. score is the share of the rim that has an edge on it.
 */
export function findBall(rgba, w, h, tapX, tapY, opt = {}) {
  const rMin = opt.rMin ?? 6, rMax = Math.min(opt.rMax ?? 112, Math.floor(Math.min(w, h) * 0.48));
  const { gx, gy, mag } = colorEdges(rgba, w, h);
  const sorted = Float32Array.from(mag).sort();
  let thr = Math.max(48, sorted[Math.floor(sorted.length * 0.85)]);
  const ex = [], ey = [], ux = [], uy = [];
  const collect = () => {
    ex.length = ey.length = ux.length = uy.length = 0;
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const p = y * w + x, m = mag[p];
      if (m < thr) continue;
      const nx = gx[p] / m, ny = gy[p] / m, ax = Math.round(nx), ay = Math.round(ny); // keep only the crest of each edge
      if (mag[p + ay * w + ax] > m || mag[p - ay * w - ax] > m) continue;
      ex.push(x); ey.push(y); ux.push(nx); uy.push(ny);
    }
  };
  collect();
  for (let tries = 0; ex.length > 7000 && tries < 6; tries++) { thr *= 1.25; collect(); }
  if (ex.length < 12) return opt.all ? [] : null;

  const acc = new Float32Array(w * h);
  for (let j = 0; j < ex.length; j++) for (let s = -1; s <= 1; s += 2) for (let r = rMin; r <= rMax; r++) {
    const cx = Math.round(ex[j] + s * ux[j] * r), cy = Math.round(ey[j] + s * uy[j] * r);
    if (cx >= 0 && cy >= 0 && cx < w && cy < h) acc[cy * w + cx] += 1;
  }
  const sm = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x;
    sm[p] = acc[p - w - 1] + acc[p - w] + acc[p - w + 1] + acc[p - 1] + acc[p] + acc[p + 1] + acc[p + w - 1] + acc[p + w] + acc[p + w + 1];
  }
  // the tap is on the ball, so the center is within one ball radius of it
  const cands = [];
  const x0 = Math.max(1, Math.floor(tapX - rMax)), x1 = Math.min(w - 2, Math.ceil(tapX + rMax)), y0 = Math.max(1, Math.floor(tapY - rMax)), y1 = Math.min(h - 2, Math.ceil(tapY + rMax));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = sm[y * w + x];
    if (v <= 0 || Math.hypot(x - tapX, y - tapY) > rMax) continue;
    if (v < sm[y * w + x - 1] || v < sm[y * w + x + 1] || v < sm[(y - 1) * w + x] || v < sm[(y + 1) * w + x]) continue;
    cands.push({ x, y, v });
  }
  cands.sort((a, b) => b.v - a.v);
  const picked = [];
  for (const c of cands) { if (picked.length >= 8) break; if (picked.every((q) => Math.hypot(q.x - c.x, q.y - c.y) > 4)) picked.push(c); }

  let best = null;
  const found = [];
  const hist = new Float32Array(rMax + 4);
  for (const c of picked) {
    hist.fill(0);
    for (let j = 0; j < ex.length; j++) {
      const dx = ex[j] - c.x, dy = ey[j] - c.y, d = Math.hypot(dx, dy);
      if (d < rMin - 1 || d > rMax + 1) continue;
      if (Math.abs(dx * ux[j] + dy * uy[j]) / d < 0.9) continue; // this edge doesn't face the center
      const f = Math.floor(d), t = d - f; hist[f] += 1 - t; hist[f + 1] += t;
    }
    const rLow = Math.max(rMin, Math.ceil(Math.hypot(c.x - tapX, c.y - tapY) * 0.85));
    const sup = (r) => (hist[r - 1] + hist[r] + hist[r + 1]) / (2 * Math.PI * r);
    let top = 0;
    for (let r = rLow; r <= rMax; r++) top = Math.max(top, sup(r));
    if (top <= 0) continue;
    // inner rings (an engraved mark, the seam's shadow) can score well too; the ball's own edge is the outermost strong one
    for (let r = rMax; r >= rLow; r--) {
      const s = sup(r);
      if (s >= 0.6 * top && s >= sup(r - 1) && s >= sup(r + 1)) { found.push({ cx: c.x, cy: c.y, r, score: s }); if (!best || s > best.score) best = { cx: c.x, cy: c.y, r, score: s }; break; }
    }
  }
  if (opt.all) return found.filter((f) => f.score >= (opt.minScore ?? 0.2)).sort((a, b) => b.score - a.score);
  return best && best.score >= (opt.minScore ?? 0.3) ? best : null;
}

/**
 * Walk outward along many rays from the guessed center and, on each, find where the color changes fastest near the guessed radius.
 * A blurred edge changes fastest at its middle, so this lands on the true edge to a fraction of a pixel.
 * Returns [{ x, y, a, w }]: the point, its ray angle, and how strong the edge is there.
 */
export function rimPoints(rgba, w, h, guess, opt = {}) {
  const rays = opt.rays ?? 240, band = opt.band ?? 0.2, step = 0.5;
  const r0 = Math.max(2, guess.r * (1 - band)), r1 = guess.r * (1 + band), n = Math.floor((r1 - r0) / step) + 1;
  if (n < 11) return [];
  const prof = new Float32Array(n * 3), sm = new Float32Array(n * 3), e = new Float32Array(n), out = [];
  for (let k = 0; k < rays; k++) {
    const a = (k / rays) * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
    let ok = true;
    for (let i = 0; i < n; i++) {
      const r = r0 + i * step, x = guess.cx + r * ca, y = guess.cy + r * sa;
      if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) { ok = false; break; }
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, p = (yi * w + xi) * 4, q = p + w * 4;
      for (let c = 0; c < 3; c++) prof[i * 3 + c] = (rgba[p + c] * (1 - fx) + rgba[p + 4 + c] * fx) * (1 - fy) + (rgba[q + c] * (1 - fx) + rgba[q + 4 + c] * fx) * fy;
    }
    if (!ok) continue;
    for (let i = 2; i < n - 2; i++) for (let c = 0; c < 3; c++) sm[i * 3 + c] = (prof[(i - 2) * 3 + c] + 2 * prof[(i - 1) * 3 + c] + 3 * prof[i * 3 + c] + 2 * prof[(i + 1) * 3 + c] + prof[(i + 2) * 3 + c]) / 9;
    let bi = -1, bv = 0;
    for (let i = 4; i < n - 4; i++) {
      let s = 0; for (let c = 0; c < 3; c++) { const d = sm[(i + 2) * 3 + c] - sm[(i - 2) * 3 + c]; s += d * d; }
      e[i] = Math.sqrt(s);
      if (e[i] > bv) { bv = e[i]; bi = i; }
    }
    if (bi < 5 || bi > n - 6) continue; // strongest change is at the end of the search band: no clear edge on this ray
    const y0 = e[bi - 1], y1 = e[bi], y2 = e[bi + 1], den = y0 - 2 * y1 + y2, off = den < 0 ? clampUnit((y0 - y2) / (2 * den)) : 0;
    const r = r0 + (bi + off) * step;
    // how far the edge stands out from the texture along the rest of this ray: a real rim is many times stronger, grain is not
    let rest = 0, cnt = 0;
    for (let i = 4; i < n - 4; i++) if (Math.abs(i - bi) > 6) { rest += e[i]; cnt++; }
    out.push({ x: guess.cx + r * ca, y: guess.cy + r * sa, a, w: bv, clear: cnt ? bv / (rest / cnt + 1e-6) : 0 });
  }
  return out;
}
const clampUnit = (v) => Math.max(-0.5, Math.min(0.5, v));

/** Three-number least-squares solver with a numeric slope. resFn(p) returns one miss per point. */
function solveThree(p, resFn, iters = 25) {
  p = p.slice();
  for (let it = 0; it < iters; it++) {
    const r = resFn(p), n = r.length, J = [null, null, null];
    for (let a = 0; a < 3; a++) { const q = p.slice(); q[a] += 1e-4; const r2 = resFn(q); J[a] = new Float64Array(n); for (let i = 0; i < n; i++) J[a][i] = (r2[i] - r[i]) / 1e-4; }
    const m = [0, 0, 0, 0, 0, 0, 0, 0, 0], g = [0, 0, 0];
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { g[a] -= J[a][i] * r[i]; for (let b = 0; b < 3; b++) m[a * 3 + b] += J[a][i] * J[b][i]; }
    const step = solve3(m, g);
    if (!step) break;
    p[0] += step[0]; p[1] += step[1]; p[2] += step[2];
    if (Math.hypot(step[0], step[1], step[2]) < 1e-6) break;
  }
  return p;
}

/**
 * What a ball looks like through a lens. Away from the middle of the photo a ball's image is a slightly stretched oval
 * (stretched along the line toward the photo's center), while anything flat at the same distance keeps its true scale.
 * The oval's narrow width is the one that matches the flat scale. lens = { f, ppx, ppy }: focal length and photo center, in pixels.
 * axis = where the line from the camera to the ball's center hits the photo; alpha = half the angle the ball takes up.
 */
function ballOval(ax, ay, alpha, lens) {
  const f = lens.f, d = Math.hypot(ax, ay), th = Math.atan2(d, f);
  const t1 = Math.tan(th - alpha), t2 = Math.tan(th + alpha), den = Math.cos(th) ** 2 - Math.sin(alpha) ** 2;
  const a = f * (t2 - t1) / 2, b = f * Math.sin(alpha) / Math.sqrt(den), dc = f * (t2 + t1) / 2;
  const dirx = d > 1e-9 ? ax / d : 1, diry = d > 1e-9 ? ay / d : 0;
  return { cx: lens.ppx + dirx * dc, cy: lens.ppy + diry * dc, a, b, rot: Math.atan2(diry, dirx), r: f * Math.sin(alpha) / Math.cos(th), theta: th };
}

/**
 * Fit the ball to rim points, ignoring the ones that landed on something else (a finger, the fish, a shadow).
 * With lens info the fit uses the true oval shape and returns the radius to measure with (r); without it, a plain circle.
 * Returns { ok, cx, cy, r, a, b, rot, rms, used, total, arc } in the same pixels as the points.
 */
export function fitBallRim(points, guess, lens = null) {
  if (!points || points.length < 16) return { ok: false, why: "few" };
  const ws = points.map((p) => p.w).sort((x, y) => x - y), gate = 0.3 * ws[Math.floor(ws.length * 0.75)];
  // keep rays whose edge is both strong and clearly stands out from its surroundings
  const pts = points.filter((p) => p.w >= gate && (p.clear === undefined || p.clear >= 2.5));
  if (pts.length < 16) return { ok: false, why: "weak" };
  let c = { cx: guess.cx, cy: guess.cy, r: guess.r };
  const miss = (p) => Math.hypot(p.x - c.cx, p.y - c.cy) - c.r;
  // the oval's long and short sides differ from a circle by this much; a circle fit has to allow for it
  const widest = lens ? (lens.f || (lens.fRange && lens.fRange[0])) : 0;
  const stretch = () => (widest ? c.r * (1 / Math.cos(Math.atan2(Math.hypot(c.cx - lens.ppx, c.cy - lens.ppy), widest)) - 1) * 0.6 : 0);
  let inl = pts.filter((p) => Math.abs(miss(p)) <= Math.max(2, 0.08 * c.r) + stretch());
  for (let it = 0; it < 10; it++) {
    if (inl.length < 12) return { ok: false, why: "few" };
    const first = kasaFit(inl);
    if (!first) return { ok: false, why: "line" };
    c = refineCircle(inl, first);
    const abs = inl.map((p) => Math.abs(miss(p))).sort((x, y) => x - y), mad = abs[Math.floor(abs.length / 2)];
    const tol = Math.max(0.8, Math.min(3.7 * mad, 0.05 * c.r)) + stretch();
    const next = pts.filter((p) => Math.abs(miss(p)) <= tol);
    const same = next.length === inl.length && next.every((p, i) => p === inl[i]);
    inl = next;
    if (same) break;
  }
  let out = { cx: c.cx, cy: c.cy, r: c.r, a: c.r, b: c.r, rot: 0 }, res = inl.map(miss), f = null, lensFrom = "";
  if (widest) {
    // Fit the true oval for one focal length, dropping stray points as it goes.
    const oval = (F, start) => {
      const L = { f: F, ppx: lens.ppx, ppy: lens.ppy };
      const resFn = (set) => (p) => {
        const r = new Float64Array(set.length), un = Math.hypot(p[0], p[1], F);
        for (let i = 0; i < set.length; i++) {
          const vx = set[i].x - L.ppx, vy = set[i].y - L.ppy, vn = Math.hypot(vx, vy, F);
          r[i] = (Math.acos(Math.max(-1, Math.min(1, (vx * p[0] + vy * p[1] + F * F) / (vn * un)))) - p[2] / F) * F;
        }
        return r;
      };
      let set = start, p = [c.cx - L.ppx, c.cy - L.ppy, Math.atan2(c.r, F) * F * Math.cos(Math.atan2(Math.hypot(c.cx - L.ppx, c.cy - L.ppy), F))];
      for (let it = 0; it < 6; it++) {
        p = solveThree(p, resFn(set));
        const all = resFn(pts)(p), mine = Array.from(resFn(set)(p), Math.abs).sort((x, y) => x - y), mad = mine[Math.floor(mine.length / 2)];
        const tol = Math.max(0.8, Math.min(3.7 * mad, 0.05 * c.r));
        const next = pts.filter((_, i) => Math.abs(all[i]) <= tol);
        const same = next.length === set.length && next.every((q, i) => q === set[i]);
        if (next.length < 12) return null;
        set = next;
        if (same) break;
      }
      if (![p[0], p[1], p[2]].every(Number.isFinite) || !(p[2] > 0)) return null;
      const r = Array.from(resFn(set)(p));
      return { shape: ballOval(p[0], p[1], p[2] / F, L), res: r, set, rms: Math.sqrt(r.reduce((s, v) => s + v * v, 0) / r.length), F };
    };
    // Try a spread of lenses and keep the one whose oval matches the ball's outline best.
    // Mid-photo every lens fits equally well, and there the choice makes no difference to the answer.
    const byShape = () => {
      if (!lens.fRange) return null;
      const [lo, hi] = lens.fRange, N = 22; let top = null;
      for (let k = 0; k < N; k++) { const g = oval(lo * Math.pow(hi / lo, k / (N - 1)), inl); if (g && (!top || g.rms < top.rms - 1e-4)) top = g; }
      return top;
    };
    let got = null;
    if (lens.f) {
      got = oval(lens.f, inl); lensFrom = "photo";
      // The photo's lens info can be wrong for this picture (a cropped or edited photo). If the outline plainly disagrees with it, go by the outline.
      if (!got || got.rms > 0.6) { const alt = byShape(); if (alt && (!got || alt.rms < 0.5 * got.rms)) { got = alt; lensFrom = "shape"; } }
    } else { got = byShape(); lensFrom = "shape"; }
    if (!got) return { ok: false, why: "fit" };
    out = got.shape; res = got.res; inl = got.set; f = got.F;
  }
  const rms = Math.sqrt(res.reduce((s, v) => s + v * v, 0) / res.length), arc = arcDeg(inl, out.cx, out.cy);
  const ok = Number.isFinite(out.r) && out.r > 3 && inl.length >= 0.3 * points.length && arc >= 150 && rms <= Math.max(1.2, 0.012 * out.r);
  return { ok, why: ok ? "" : "weak", ...out, rms, used: inl.length, total: points.length, arc, f, lensFrom };
}

/**
 * A circle placed by hand on a stretched ball sits between the oval's long and short widths.
 * This is the factor that turns its radius into the one to measure with. 1 when the ball is mid-photo or there is no lens info.
 */
export function lensFactor(circle, lens) {
  if (!lens || !(lens.f > 0)) return 1;
  const c = Math.cos(Math.atan2(Math.hypot(circle.cx - lens.ppx, circle.cy - lens.ppy), lens.f));
  return (2 * c) / (1 + c);
}

/** Focal length in pixels for a photo w x h, from its 35 mm-equivalent focal length (26 for an iPhone's 1x, 52 for its 2x). */
export function focalPx(f35, w, h) { return f35 > 0 ? (f35 / 43.2666) * Math.hypot(w, h) : null; }

/**
 * Read the 35 mm-equivalent focal length a camera wrote into a JPEG (EXIF tag A405). buf: the first part of the file.
 * Returns a number, or null when the photo doesn't carry it (screenshots, some edited or forwarded photos).
 */
export function focal35FromJpeg(buf) {
  try {
    const v = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength);
    if (v.byteLength < 20 || v.getUint16(0) !== 0xFFD8) return null;
    let o = 2;
    while (o + 4 <= v.byteLength) {
      const marker = v.getUint16(o), len = v.getUint16(o + 2);
      if ((marker & 0xFF00) !== 0xFF00 || marker === 0xFFDA) return null;
      if (marker === 0xFFE1 && o + 10 <= v.byteLength && v.getUint32(o + 4) === 0x45786966 && v.getUint16(o + 8) === 0) {
        const t = o + 10, end = Math.min(v.byteLength, o + 2 + len), le = v.getUint16(t) === 0x4949;
        const u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
        const find = (ifd, tag) => {
          if (ifd + 2 > end) return null;
          const n = u16(ifd);
          for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; if (e + 12 > end) return null; if (u16(e) === tag) return e; }
          return null;
        };
        const ptr = find(t + u32(t + 4), 0x8769);
        if (ptr == null) return null;
        const e = find(t + u32(ptr + 8), 0xA405);
        if (e == null) return null;
        const type = u16(e + 2), val = type === 3 ? u16(e + 8) : type === 4 ? u32(e + 8) : 0;
        return val > 0 && val < 2000 ? val : null;
      }
      o += 2 + len;
    }
  } catch {}
  return null;
}

/**
 * Lens info from any photo file. JPEGs are read the proper way; for other kinds (an iPhone HEIC, say) the camera's info block
 * is found by its signature, wherever it sits in the first part of the file. Returns the 35 mm-equivalent focal length or null.
 */
export function focal35FromPhoto(buf) {
  const direct = focal35FromJpeg(buf);
  if (direct) return direct;
  try {
    const v = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength), n = v.byteLength;
    for (let t = 0; t + 16 < n; t++) {
      const a = v.getUint8(t);
      if (a !== 0x49 && a !== 0x4D) continue;
      const le = a === 0x49;
      if (v.getUint8(t + 1) !== a || v.getUint16(t + 2, le) !== 42 || v.getUint32(t + 4, le) !== 8) continue;
      const u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
      const find = (ifd, tag) => {
        if (ifd + 2 > n) return null;
        const c = u16(ifd);
        if (c > 200) return null;
        for (let i = 0; i < c; i++) { const e = ifd + 2 + i * 12; if (e + 12 > n) return null; if (u16(e) === tag) return e; }
        return null;
      };
      const ptr = find(t + 8, 0x8769);
      if (ptr == null) continue;
      const e = find(t + u32(ptr + 8), 0xA405);
      if (e == null) continue;
      const type = u16(e + 2), val = type === 3 ? u16(e + 8) : type === 4 ? u32(e + 8) : 0;
      if (val > 0 && val < 2000) return val;
    }
  } catch {}
  return null;
}

/** How far the camera was from the ball, in millimeters, from the lens and how big the ball looks. */
export function cameraDistanceMm(ballMm, rPx, fPx) {
  return ballMm > 0 && rPx > 0 && fPx > 0 ? (fPx * ballMm) / (2 * rPx) : null;
}

/**
 * The whole "tap the ball" job, start to finish.
 * grab(x, y, w, h, outW, outH, full) returns RGBA pixels for that patch of the photo, in working-photo coordinates;
 * full = read it from the original photo instead of the shrunk working copy. k = original pixels per working pixel.
 * A busy scene (a keyboard, a tackle tray) is full of edges, so the rough search looks through three window sizes
 * around the tap and offers several candidate circles. Each candidate then has to pass the exact edge fit, which only
 * accepts a clean round outline. Of the ones that pass and contain the tap, the outermost good one is the ball.
 * Pass guess (a circle) to skip the search and just fit from there. Returns the fit in working pixels, or null.
 */
export function locateBall(grab, W, H, tap, lens, k = 1, guess = null) {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const fine = (g) => {
    const half = Math.min(g.r * 1.35, W / 2, H / 2), x0 = clamp(g.cx - half, 0, W - 2 * half), y0 = clamp(g.cy - half, 0, H - 2 * half);
    const D = Math.max(64, Math.min(Math.round(half * 2 * k), 1000)), s2 = D / (half * 2);
    const data = grab(x0, y0, half * 2, half * 2, D, D, true);
    const inC = (c) => ({ cx: (c.cx - x0) * s2, cy: (c.cy - y0) * s2, r: c.r * s2 });
    const L = lens ? { f: lens.f ? lens.f * s2 : null, fRange: lens.fRange ? lens.fRange.map((v) => v * s2) : null, ppx: (lens.ppx - x0) * s2, ppy: (lens.ppy - y0) * s2 } : null;
    // look a fifth of the radius either side of the rough guess, then tighten; never less than a few pixels, so small balls work too
    const first = inC(g);
    let f = fitBallRim(rimPoints(data, D, D, first, { band: Math.max(0.2, 8 / first.r) }), first, L);
    if (!f.ok) return null;
    const near = { cx: f.cx, cy: f.cy, r: (f.a + f.b) / 2 };
    f = fitBallRim(rimPoints(data, D, D, near, { band: Math.max(0.07, 6 / near.r) }), near, L);
    if (!f.ok) return null;
    return { auto: true, cx: x0 + f.cx / s2, cy: y0 + f.cy / s2, r: f.r / s2, a: f.a / s2, b: f.b / s2, rot: f.rot, rms: f.rms / s2, used: f.used, total: f.total, lensFrom: f.lensFrom };
  };
  if (guess) return fine(guess);
  const long = Math.max(W, H), cands = [];
  for (const frac of [0.08, 0.16, 0.32]) {
    const side = Math.round(clamp(frac * long, 160, Math.min(W, H))), N = Math.min(220, side), s = N / side;
    const x0 = clamp(Math.round(tap.x - side / 2), 0, W - side), y0 = clamp(Math.round(tap.y - side / 2), 0, H - side);
    for (const c of findBall(grab(x0, y0, side, side, N, N, false), N, N, (tap.x - x0) * s, (tap.y - y0) * s, { all: true }))
      cands.push({ cx: x0 + c.cx / s, cy: y0 + c.cy / s, r: c.r / s, score: c.score });
  }
  cands.sort((a, b) => b.score - a.score);
  const tried = [], passed = [];
  for (const g of cands) {
    if (tried.length >= 9) break;
    if (Math.hypot(tap.x - g.cx, tap.y - g.cy) > g.r * 1.15) continue;                                   // the tap has to be on it
    if (tried.some((t) => Math.hypot(t.cx - g.cx, t.cy - g.cy) < 0.15 * g.r && Math.abs(t.r / g.r - 1) < 0.15)) continue; // already tried this one
    tried.push(g);
    const f = fine(g);
    if (f && Math.hypot(tap.x - f.cx, tap.y - f.cy) <= f.a * 1.08 && !passed.some((q) => Math.hypot(q.cx - f.cx, q.cy - f.cy) < 0.1 * f.a && Math.abs(q.a / f.a - 1) < 0.1)) passed.push(f);
  }
  if (!passed.length) return null;
  const share = (f) => f.used / f.total, top = Math.max(...passed.map(share));
  passed.sort((a, b) => b.a - a.a);
  return passed.find((f) => share(f) >= 0.8 * top);
}

/* ---------- backup file: a plain zip holding every card picture plus one list of the catches ---------- */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
/** The checksum zip files use to notice damage. */
export function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const utf8 = (s) => new TextEncoder().encode(s);
function dosStamp(d) {
  const y = Math.min(2107, Math.max(1980, d.getFullYear()));
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}
/**
 * Pack files into a zip without squeezing them (the pictures are JPEGs already). Any computer or phone can open it.
 * Takes [{name, bytes}] and returns the pieces in order; hand them to `new Blob(parts)`. The file bytes are not copied.
 */
export function zipStore(files, when = new Date()) {
  const { time, date } = dosStamp(when), parts = [], central = [];
  let offset = 0;
  for (const f of files) {
    const name = utf8(f.name), crc = crc32(f.bytes), size = f.bytes.length;
    const h = new Uint8Array(30 + name.length), v = new DataView(h.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
    v.setUint16(10, time, true); v.setUint16(12, date, true); v.setUint32(14, crc, true); v.setUint32(18, size, true); v.setUint32(22, size, true);
    v.setUint16(26, name.length, true); v.setUint16(28, 0, true); h.set(name, 30);
    const c = new Uint8Array(46 + name.length), w = new DataView(c.buffer);
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint16(10, 0, true);
    w.setUint16(12, time, true); w.setUint16(14, date, true); w.setUint32(16, crc, true); w.setUint32(20, size, true); w.setUint32(24, size, true);
    w.setUint16(28, name.length, true); w.setUint32(42, offset, true); c.set(name, 46);
    parts.push(h, f.bytes); central.push(c); offset += h.length + size;
  }
  const cdSize = central.reduce((s, c) => s + c.length, 0), end = new Uint8Array(22), e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
  return [...parts, ...central, end];
}
/** List what a zip holds: [{name, method (0 stored, 8 squeezed), crc, compSize, size, start}]. Throws if it isn't a zip. */
export function zipList(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = bytes.length;
  let p = -1;
  for (let i = n - 22; i >= Math.max(0, n - 22 - 65535); i--) if (v.getUint32(i, true) === 0x06054b50) { p = i; break; }
  if (p < 0) throw new Error("not a zip");
  const count = v.getUint16(p + 10, true), out = [];
  let q = v.getUint32(p + 16, true);
  for (let k = 0; k < count; k++) {
    if (q + 46 > n || v.getUint32(q, true) !== 0x02014b50) throw new Error("damaged zip");
    const method = v.getUint16(q + 10, true), crc = v.getUint32(q + 16, true), compSize = v.getUint32(q + 20, true), size = v.getUint32(q + 24, true);
    const nl = v.getUint16(q + 28, true), xl = v.getUint16(q + 30, true), cl = v.getUint16(q + 32, true), local = v.getUint32(q + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(q + 46, q + 46 + nl));
    if (local + 30 > n || v.getUint32(local, true) !== 0x04034b50) throw new Error("damaged zip");
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    if (start + compSize > n) throw new Error("damaged zip");
    out.push({ name, method, crc, compSize, size, start });
    q += 46 + nl + xl + cl;
  }
  return out;
}
/** The raw bytes of one zip entry as stored in the file (still squeezed if its method is 8). */
export const zipRaw = (bytes, entry) => bytes.subarray(entry.start, entry.start + entry.compSize);
/** True when the unpacked bytes match the checksum the zip recorded for them. */
export const zipIntact = (entry, plain) => plain.length === entry.size && crc32(plain) === entry.crc;

/** Two saved catches are the same fish when the time, species, length and ball size in the photo all match. */
export function catchKey(c) {
  return [c.when, c.species, Number(c.lengthMm).toFixed(3), c.ballPx, c.ball ?? "", Number(c.ballMm).toFixed(2)].join("|");
}
const THUMB_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
/**
 * Clean one catch read from a backup file. A backup is just a file someone picked, so nothing in it is trusted:
 * only the fields the app knows are kept, each checked, and the small picture must be image data, never a web address.
 * Returns null when it isn't a usable catch.
 */
export function cleanCatch(o) {
  if (!o || typeof o !== "object") return null;
  const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null), text = (x, max) => (typeof x === "string" ? x.slice(0, max) : "");
  const lengthMm = num(o.lengthMm), ballMm = cleanBallMm(o.ballMm), when = text(o.when, 16), species = text(o.species, 60).trim();
  if (lengthMm == null || lengthMm <= 0 || lengthMm > 10000 || ballMm == null || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when) || !species) return null;
  const lat = num(o.lat), lon = num(o.lon), spot = lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  const out = {
    when, species, notes: text(o.notes, 2000), lengthMm, pmMm: Math.max(0, num(o.pmMm) ?? 0),
    lengthType: o.lengthType === "fork" ? "fork" : "total", units: o.units === "cm" ? "cm" : "in",
    ball: cleanBallNumber(o.ball), ballMm, ballPx: Math.max(0, Math.round(num(o.ballPx) ?? 0)), fit: o.fit === "auto" ? "auto" : "hand",
    f35: num(o.f35) != null && o.f35 > 0 && o.f35 < 2000 ? o.f35 : null,
    thumb: typeof o.thumb === "string" && o.thumb.length < 400000 && THUMB_OK.test(o.thumb) ? o.thumb : "",
    lat: spot ? lat : null, lon: spot ? lon : null,
  };
  const wx = cleanWx(o.wx);
  if (wx) out.wx = wx;
  const who = cleanAngler(o.angler);
  if (who) out.angler = who;
  return out;
}
/** Does this start like a JPEG picture? */
export const looksJpeg = (b) => b.length > 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
/**
 * Bring ball sizes in from a backup without undoing anything typed on this phone: a ball this phone doesn't have is added,
 * a ball still at the untouched starting size takes the backup's size, and every other ball stays as it is.
 * Returns {balls, changed}.
 */
export function mergeBalls(mine, theirs) {
  const out = cleanBalls(mine).map((b) => ({ ...b }));
  let changed = 0;
  if (!Array.isArray(theirs) || !theirs.length) return { balls: out, changed };
  for (const t of cleanBalls(theirs)) {
    const have = out.find((b) => b.n === t.n);
    if (!have) { out.push({ ...t }); changed++; }
    else if (have.mm === DEFAULT_BALL_MM && t.mm !== DEFAULT_BALL_MM) { have.mm = t.mm; changed++; }
  }
  out.sort((a, b) => a.n - b.n);
  return { balls: out, changed };
}
/** The backup's file name, dated so a newer one never overwrites an older one. */
export function backupName(d = new Date()) {
  const p = (x) => String(x).padStart(2, "0");
  return `liars-ruler-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.zip`;
}
/** A readable, unique name for a catch's card picture inside the backup. */
export function backupCardName(i, c) {
  return `cards/${String(i + 1).padStart(3, "0")}-${String(c.when).slice(0, 10)}-${cardName(c.species, c.lengthMm, c.units).replace(/^liars-ruler-/, "")}.jpg`;
}

/* ---------- when the photo was taken, and what a fish that long usually weighs ---------- */

/**
 * The date and time the camera wrote into a photo (EXIF "date taken", else the file's own date stamp), as "YYYY-MM-DDTHH:MM"
 * in the camera's local time. Works on JPEG and iPhone HEIC by finding the camera's info block wherever it sits in the first
 * part of the file. Returns null when the photo doesn't carry one (screenshots, many forwarded photos).
 */
export function takenFromPhoto(buf) {
  try {
    const v = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength), n = v.byteLength;
    for (let t = 0; t + 16 < n; t++) {
      const a = v.getUint8(t);
      if (a !== 0x49 && a !== 0x4D) continue;
      const le = a === 0x49;
      if (v.getUint8(t + 1) !== a || v.getUint16(t + 2, le) !== 42 || v.getUint32(t + 4, le) !== 8) continue;
      const u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
      const find = (ifd, tag) => {
        if (ifd + 2 > n) return null;
        const c = u16(ifd);
        if (c > 200) return null;
        for (let i = 0; i < c; i++) { const e = ifd + 2 + i * 12; if (e + 12 > n) return null; if (u16(e) === tag) return e; }
        return null;
      };
      const stamp = (e) => {
        if (e == null || u16(e + 2) !== 2 || u32(e + 4) < 19) return null;
        const p = t + u32(e + 8);
        if (p + 19 > n) return null;
        let s = ""; for (let i = 0; i < 19; i++) s += String.fromCharCode(v.getUint8(p + i));
        const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):\d{2}$/.exec(s);
        if (!m) return null;
        const [y, mo, d, h, mi] = m.slice(1).map(Number);
        if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
        return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`;
      };
      const ptr = find(t + 8, 0x8769);
      const got = (ptr != null ? stamp(find(t + u32(ptr + 8), 0x9003)) : null) || stamp(find(t + 8, 0x0132));
      if (got) return got;
    }
  } catch {}
  return null;
}

// Average length-to-weight lines for Michigan fish: log10(pounds) = a + b * log10(inches of total length).
// Schneider, Laarman and Gowing, "Length-Weight Relationships", chapter 17 of the Manual of Fisheries Survey Methods II,
// Michigan Department of Natural Resources, Fisheries Special Report 25 (2000), table 17.1.
const WEIGHT_LINES = { "Northern pike": [-3.85333, 3.14178], "Walleye": [-3.53280, 3.03606], "Smallmouth bass": [-3.31934, 3.02635], "Largemouth bass": [-3.43162, 3.12735] };
/**
 * What an average fish of this species and total length weighs, in pounds. A fat or thin fish can be well off it.
 * Returns null for a species with no line, a fork length, or a length outside 6 to 60 inches.
 */
export function typicalWeightLb(species, lengthMm, lengthType = "total") {
  const k = WEIGHT_LINES[species], inches = lengthMm / MM_PER_IN;
  if (!k || lengthType !== "total" || !(inches >= 6 && inches <= 60)) return null;
  return 10 ** (k[0] + k[1] * Math.log10(inches));
}
/** A weight for show: pounds (one decimal under 10 lb), or kilograms when the app is set to centimeters. */
export function fmtWeight(lb, units = "in") {
  if (units === "cm") return `${(lb * 0.45359237).toFixed(1)} kg`;
  return lb < 10 ? `${lb.toFixed(1)} lb` : `${Math.round(lb)} lb`;
}

/* ---------- who caught it ---------- */

/** A name as typed, tidied: single spaces, 30 characters at most. Anything that isn't a name is "". */
export function cleanAngler(v) {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 30) : "";
}
/**
 * Who caught what: one row per named angler, [{name, count, best}], biggest fish first. "tony" and "Tony" are one person,
 * shown the way the name was first typed. Catches with no name are left out.
 */
export function anglerBoard(catches) {
  const by = new Map();
  for (const c of catches) {
    const name = cleanAngler(c.angler); if (!name) continue;
    const k = name.toLowerCase(), row = by.get(k) || { name, count: 0, best: null };
    row.count++; if (!row.best || c.lengthMm > row.best.lengthMm) row.best = c;
    by.set(k, row);
  }
  return [...by.values()].sort((a, b) => b.best.lengthMm - a.best.lengthMm || a.name.localeCompare(b.name));
}
/** Add names to the remembered list, newest first, no repeats whatever the capitals, 12 at most. */
export function rememberAnglers(list, names) {
  const out = [];
  for (const n of [...names, ...(Array.isArray(list) ? list : [])]) { const c = cleanAngler(n); if (c && !out.some((o) => o.toLowerCase() === c.toLowerCase())) out.push(c); }
  return out.slice(0, 12);
}

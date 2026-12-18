// Run with: node tests/core.test.mjs
import {
  MM_PER_IN, arcDeg, bendSpot, cardName, cleanBallMm, dragRim, fitCircle, fitErrFor, fmtLength, fmtNumber, fmtPlusMinus,
  kasaFit, measure, mmPerPx, pathPx, stripToDiameter, workSize, cleanBallNumber, cleanBalls, nextBallNumber, tagUrl, webappUrl,
  findBall, rimPoints, fitBallRim, locateBall, lensFactor, focalPx, focal35FromJpeg, focal35FromPhoto, cameraDistanceMm, crc32, zipStore, zipList, zipRaw, zipIntact, catchKey, cleanCatch, looksJpeg, mergeBalls, backupName, backupCardName, cleanAngler, anglerBoard, rememberAnglers,
} from "../ruler-core.js";

let failed = 0, ran = 0;
function check(name, ok, detail = "") {
  ran++;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? "  (" + detail + ")" : ""}`);
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// A repeatable random source so a failing run can be re-run exactly.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function gauss(rand) { const u = Math.max(rand(), 1e-12), v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function ring(cx, cy, r, n, fromDeg, toDeg, noise, rand) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (fromDeg + (toDeg - fromDeg) * (n === 1 ? 0 : i / (n - 1))) * Math.PI / 180;
    const rr = r + (noise ? gauss(rand) * noise : 0);
    pts.push({ x: cx + rr * Math.cos(a), y: cy + rr * Math.sin(a) });
  }
  return pts;
}

// --- circle fit ---
{
  const f = fitCircle(ring(1200, 900, 85, 3, 0, 240, 0));
  check("3 exact points give the exact circle", f.ok && near(f.cx, 1200, 1e-6) && near(f.cy, 900, 1e-6) && near(f.r, 85, 1e-6), `r=${f.r}`);
}
{
  const rand = rng(7);
  let worst = 0, worstC = 0;
  for (let t = 0; t < 400; t++) {
    const r = 60 + rand() * 240, cx = 500 + rand() * 3000, cy = 500 + rand() * 2000;
    const a0 = rand() * 360;
    const f = fitCircle(ring(cx, cy, r, 8, a0, a0 + 300, 1.0, rand));
    if (!f.ok) { worst = Infinity; break; }
    worst = Math.max(worst, Math.abs(f.r - r)); worstC = Math.max(worstC, Math.hypot(f.cx - cx, f.cy - cy));
  }
  check("8 points around the ball with 1 px of noise: radius within 1.5 px", worst < 1.5, `worst radius miss ${worst.toFixed(2)} px, center ${worstC.toFixed(2)} px`);
}
{
  const rand = rng(11);
  let sumK = 0, sumG = 0; const n = 300, r = 100;
  for (let t = 0; t < n; t++) {
    const pts = ring(2000, 1500, r, 9, 0, 120, 1.0, rand);
    sumK += kasaFit(pts).r - r; sumG += fitCircle(pts).r - r;
  }
  check("on a 120 degree arc the refined fit is closer on average than the first guess", Math.abs(sumG / n) < Math.abs(sumK / n) && Math.abs(sumG / n) < 1.5, `first guess off by ${(sumK / n).toFixed(2)} px, refined ${(sumG / n).toFixed(2)} px`);
}
{
  const f = fitCircle(ring(1000, 1000, 90, 5, 10, 70, 0));
  check("taps bunched inside 60 degrees are rejected", !f.ok && f.reason === "arc", f.message);
  const g = fitCircle(ring(1000, 1000, 90, 5, 10, 110, 0));
  check("taps covering 100 degrees are accepted", g.ok && near(g.r, 90, 1e-4), `arc ${g.arc && g.arc.toFixed(0)}`);
}
{
  const f = fitCircle([{ x: 0, y: 0 }, { x: 50, y: 50 }, { x: 100, y: 100 }, { x: 150, y: 150 }]);
  check("points in a straight line are rejected", !f.ok && f.reason === "line");
  check("two points are not enough", !fitCircle([{ x: 0, y: 0 }, { x: 5, y: 9 }]).ok && fitCircle([{ x: 0, y: 0 }, { x: 5, y: 9 }]).reason === "few");
  check("no points is handled", fitCircle([]).reason === "few" && fitCircle(null).reason === "few");
}
check("arc coverage of four points at 0/90/180/270 is 270", near(arcDeg(ring(0, 0, 10, 4, 0, 270, 0), 0, 0), 270, 1e-6));

// --- dragging a rim handle ---
{
  const c = dragRim({ cx: 100, cy: 100, r: 50 }, 0, { x: 190, y: 137 });
  check("dragging the right handle keeps the left edge still", near(c.cx - c.r, 50, 1e-9) && near(c.r, 70, 1e-9) && near(c.cy, 100, 1e-9), JSON.stringify(c));
  const d = dragRim({ cx: 100, cy: 100, r: 50 }, Math.PI / 2, { x: 100, y: -500 });
  check("a handle dragged past the far side stops at a tiny circle", d.r === 2);
}

// --- scale and length ---
check("a 50 mm ball 200 px across is 0.25 mm per pixel", near(mmPerPx(50, 100), 0.25, 1e-12));
check("path adds up each stretch", near(pathPx([{ x: 0, y: 0 }, { x: 300, y: 400 }, { x: 300, y: 1000 }]), 1100, 1e-9));
{
  const m = measure({ ballMm: 50, rPx: 100, points: [{ x: 100, y: 500 }, { x: 1700, y: 500 }] });
  check("1600 px beside a 200 px ball is 400 mm (15.75 in)", near(m.mm, 400, 1e-9) && near(m.inches, 15.748, 1e-3) && near(m.cm, 40, 1e-9));
}
{
  // A 36 in tape, shot so the ball is 180 px across.
  const px = (36 * MM_PER_IN) / (50 / 180);
  const m = measure({ ballMm: 50, rPx: 90, points: [{ x: 10, y: 10 }, { x: 10 + px, y: 10 }] });
  check("36 in of tape reads 36.0 in", fmtLength(m.mm, "in") === "36.0 in", fmtLength(m.mm, "in"));
}
{
  // A curved fish: three stretches of a 30 degree arc read longer than the straight nose-to-tail line.
  const R = 2000, pts = [0, 10, 20, 30].map((d) => ({ x: R * Math.cos(d * Math.PI / 180), y: R * Math.sin(d * Math.PI / 180) }));
  const bent = measure({ ballMm: 50, rPx: 85, points: pts }).mm, straight = measure({ ballMm: 50, rPx: 85, points: [pts[0], pts[3]] }).mm;
  const trueArc = R * (30 * Math.PI / 180) * (50 / 170);
  check("bend points follow a curved fish to within 0.2%", bent > straight && Math.abs(bent - trueArc) / trueArc < 0.002, `straight ${straight.toFixed(1)} mm, with bends ${bent.toFixed(1)} mm, true ${trueArc.toFixed(1)} mm`);
}
{
  // The worked example from the plan: ball 170 px, 2 px fit error, 40 in pike.
  const px = (40 * MM_PER_IN) / (50 / 170);
  const m = measure({ ballMm: 50, rPx: 85, points: [{ x: 0, y: 0 }, { x: px, y: 0 }] });
  check("ball 170 px across: about 1.2% error", near(m.rel, 2 / 170, 1e-12) && near(m.rel * 100, 1.18, 0.01), `${(m.rel * 100).toFixed(2)}%`);
  check("which is +/- 0.5 in on a 40 in pike", fmtPlusMinus(m.pmMm, "in") === "0.5" && fmtNumber(m.mm, "in") === "40.0", `+/- ${fmtPlusMinus(m.pmMm, "in")} in`);
  check("not flagged as a small ball", m.small === false);
}
check("a ball under 100 px across is flagged", measure({ ballMm: 50, rPx: 45, points: [{ x: 0, y: 0 }, { x: 900, y: 0 }] }).small === true);
check("a measured ball size changes the answer in proportion", near(measure({ ballMm: 50.4, rPx: 100, points: [{ x: 0, y: 0 }, { x: 1600, y: 0 }] }).mm, 403.2, 1e-9));
check("nothing to measure returns null", measure({ ballMm: 50, rPx: 100, points: [{ x: 5, y: 5 }] }) === null && measure({ ballMm: 50, rPx: 0, points: [{ x: 0, y: 0 }, { x: 9, y: 9 }] }) === null);
check("a scattered tap fit widens the range, a clean one keeps 2 px", fitErrFor({ rms: 3 }) === 6 && fitErrFor({ rms: 0.4 }) === 2 && fitErrFor(null) === 2);

// --- downscaling does not change the answer ---
{
  const full = measure({ ballMm: 50, rPx: 120, points: [{ x: 300, y: 2000 }, { x: 5100, y: 2300 }] });
  const { w, h, scale } = workSize(5712, 4284);
  const small = measure({ ballMm: 50, rPx: 120 * scale, points: [{ x: 300 * scale, y: 2000 * scale }, { x: 5100 * scale, y: 2300 * scale }] });
  check("a 24 MP photo is shrunk under the iOS canvas limit", w * h <= 12_000_000 && Math.max(w, h) <= 4096 && near(w / h, 5712 / 4284, 0.002), `${w} x ${h}`);
  check("shrinking the photo does not change the length", near(full.mm, small.mm, 1e-9));
  check("small photos are left alone", workSize(1600, 1200).scale === 1 && workSize(1600, 1200).w === 1600);
}

// --- formatting and settings ---
check("lengths print to one decimal", fmtLength(1016, "in") === "40.0 in" && fmtLength(1016, "cm") === "101.6 cm");
check("the +/- never rounds down to zero", fmtPlusMinus(0.2, "in") === "0.1" && fmtPlusMinus(11.94, "in") === "0.5" && fmtPlusMinus(12.8, "in") === "0.6");
check("a paper strip of 157.1 mm means a 50.0 mm ball", near(stripToDiameter(157.08), 50, 0.001));
check("ball size accepts a comma decimal and rejects nonsense", cleanBallMm("50,3") === 50.3 && cleanBallMm("49.87") === 49.87 && cleanBallMm("abc") === null && cleanBallMm("5") === null && cleanBallMm(500) === null);
{
  const b = bendSpot([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 400 }]);
  check("a new bend point lands in the middle of the longest stretch", b.index === 2 && b.point.x === 100 && b.point.y === 200);
}
check("card file names are plain", cardName("Northern pike", 975.36, "in") === "liars-ruler-northern-pike-38.4in" && cardName("", 500, "cm") === "liars-ruler-fish-50.0cm");

// --- numbered balls and tag links ---
check("ball numbers are whole numbers 1 to 99", cleanBallNumber("3") === 3 && cleanBallNumber(12) === 12 && cleanBallNumber("0") === null && cleanBallNumber("3.5") === null && cleanBallNumber("-2") === null && cleanBallNumber("100") === null && cleanBallNumber("2abc") === null && cleanBallNumber("") === null && cleanBallNumber(null) === null);
{
  const b = cleanBalls([{ n: 3, mm: 50.2 }, { n: 1, mm: "49,9" }, { n: 3, mm: 51 }, { n: "x", mm: 50 }, { n: 2, mm: 900 }]);
  check("the ball list is tidied: sorted, no repeats, bad rows dropped", JSON.stringify(b) === JSON.stringify([{ n: 1, mm: 49.9 }, { n: 3, mm: 50.2 }]), JSON.stringify(b));
  check("an empty ball list becomes ball 1 at the old single size", JSON.stringify(cleanBalls(undefined, 50.3)) === JSON.stringify([{ n: 1, mm: 50.3 }]) && cleanBalls([], "junk")[0].mm === 50);
  check("the next ball gets the lowest free number", nextBallNumber(b) === 2 && nextBallNumber([{ n: 1 }, { n: 2 }]) === 3);
}
{
  const t = tagUrl("https://acompora19.github.io/liars-ruler/index.html?ball=9#x", 3);
  check("tag link is the app's address plus the ball number", t === "https://acompora19.github.io/liars-ruler/?ball=3" && tagUrl("https://acompora19.github.io/liars-ruler/", 5) === "https://acompora19.github.io/liars-ruler/?ball=5", t);
  check("Shortcuts link swaps https for webapp", webappUrl(t) === "webapp://acompora19.github.io/liars-ruler/?ball=3");
}

// --- finding the ball's edge automatically ---
// A made-up photo: two-tone ball (with its seam), a fish-colored bar touching it, a sloped background, blur and grain.
// inBall(x, y) says whether a spot is on the ball, so the same painter draws round balls and lens-stretched ones.
function paint(w, h, inBall, seamY, opt = {}) {
  const rand = rng(opt.seed || 5), S = 3, px = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const acc = [0, 0, 0];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const sx = x + (i + 0.5) / S - 0.5, sy = y + (j + 0.5) / S - 0.5;
      let c = [60 + 40 * sx / w, 95 + 30 * sy / h, 110];
      if (opt.bar && opt.bar(sx, sy)) c = [86, 108, 60];
      if (inBall(sx, sy)) c = sy < seamY ? [232, 190, 40] : [122, 30, 36];
      if (opt.finger && opt.finger(sx, sy)) c = [214, 160, 130];
      acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
    }
    for (let c = 0; c < 3; c++) px[(y * w + x) * 3 + c] = acc[c] / (S * S);
  }
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    let s = 0, n = 0; // soften like a lens does: weights 1-2-1 each way
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = Math.min(w - 1, Math.max(0, x + dx)), yy = Math.min(h - 1, Math.max(0, y + dy)), k = (2 - Math.abs(dx)) * (2 - Math.abs(dy));
      s += px[(yy * w + xx) * 3 + c] * k; n += k;
    }
    out[(y * w + x) * 4 + c] = s / n + gauss(rand) * (opt.grain ?? 2.5);
    out[(y * w + x) * 4 + 3] = 255;
  }
  return out;
}
const disc = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) <= r;
function snap(img, w, h, guess, lens) {
  const first = fitBallRim(rimPoints(img, w, h, guess, { band: Math.max(0.2, 8 / guess.r) }), guess, lens);
  if (!first.ok) return first;
  const near = { cx: first.cx, cy: first.cy, r: (first.a + first.b) / 2 };
  return fitBallRim(rimPoints(img, w, h, near, { band: Math.max(0.07, 6 / near.r) }), near, lens);
}
{
  const w = 400, h = 400, t = { cx: 203.4, cy: 196.7, r: 131.37 };
  const img = paint(w, h, disc(t.cx, t.cy, t.r), 190, { bar: (x, y) => y > 300 && y < 360 });
  const f = snap(img, w, h, { cx: t.cx + 5, cy: t.cy - 4, r: t.r + 7 });
  check("auto-fit lands on the ball's edge within a quarter pixel from a rough start", f.ok && Math.abs(f.r - t.r) < 0.25 && Math.hypot(f.cx - t.cx, f.cy - t.cy) < 0.25, `radius off ${(f.r - t.r).toFixed(3)} px, center off ${Math.hypot(f.cx - t.cx, f.cy - t.cy).toFixed(3)} px, used ${f.used}/${f.total} rays`);
}
{
  const w = 400, h = 400, t = { cx: 198.2, cy: 205.6, r: 118.8 };
  const finger = (x, y) => Math.hypot(x - 300, y - 300) < 62 || (x > 280 && y > 290 && y < 350);
  const img = paint(w, h, disc(t.cx, t.cy, t.r), 200, { finger, bar: (x, y) => y < 92, seed: 9, grain: 4 });
  const f = snap(img, w, h, { cx: t.cx - 6, cy: t.cy + 5, r: t.r - 8 });
  check("with a finger over part of the edge and the fish touching, it still fits within 0.4 px", f.ok && Math.abs(f.r - t.r) < 0.4 && f.used < f.total, `radius off ${(f.r - t.r).toFixed(3)} px, used ${f.used}/${f.total} rays, ${f.arc.toFixed(0)} degrees of rim`);
}
{
  const w = 120, h = 120, t = { cx: 60.7, cy: 58.2, r: 31.6 };
  const f = snap(paint(w, h, disc(t.cx, t.cy, t.r), 57, { seed: 21 }), w, h, { cx: 62, cy: 57, r: 33 });
  check("a small ball (63 px across) still fits within a third of a pixel", f.ok && Math.abs(f.r - t.r) < 0.33, f.ok ? `radius off ${(f.r - t.r).toFixed(3)} px` : f.why);
}
{
  const w = 240, h = 240, t = { cx: 131.3, cy: 112.6, r: 23.4 };
  const img = paint(w, h, disc(t.cx, t.cy, t.r), 110, { bar: (x, y) => y > 136 && y < 190 && x > 10 && x < 230, seed: 3 });
  const g = findBall(img, w, h, 124, 118);
  check("the rough finder locates a small ball from a tap on it", !!g && Math.hypot(g.cx - t.cx, g.cy - t.cy) < 2.5 && Math.abs(g.r - t.r) < 2.5, g ? `center off ${Math.hypot(g.cx - t.cx, g.cy - t.cy).toFixed(1)} px, radius off ${(g.r - t.r).toFixed(1)} px, score ${g.score.toFixed(2)}` : "not found");
  const big = { cx: 118, cy: 124, r: 71 };
  const g2 = findBall(paint(w, h, disc(big.cx, big.cy, big.r), 120, { seed: 4 }), w, h, 150, 150);
  check("and a big one", !!g2 && Math.hypot(g2.cx - big.cx, g2.cy - big.cy) < 3 && Math.abs(g2.r - big.r) < 3, g2 ? `radius off ${(g2.r - big.r).toFixed(1)} px` : "not found");
  const none = findBall(paint(w, h, () => false, 0, { bar: (x, y) => y > 100 && y < 150, seed: 6 }), w, h, 120, 120);
  check("no ball in the window: it says so instead of guessing", none === null, none ? JSON.stringify(none) : "");
}
{
  // A ball far from the middle of a 1x photo (focal 3000 px, photo 4000 x 3000). Flat things at its distance are 120 px per ball-radius.
  const F = 3000, pp = { x: 2000, y: 1500 }, ax = 1500, ay = 800, want = 120;
  const th = Math.atan2(Math.hypot(ax, ay), F), alpha = Math.asin(want * Math.cos(th) / F), un = Math.hypot(ax, ay, F);
  const x0 = 3330, y0 = 2180, w = 440, h = 440; // window of the photo holding the ball
  const inBall = (x, y) => { const vx = x + x0 - pp.x, vy = y + y0 - pp.y; return Math.acos((vx * ax + vy * ay + F * F) / (Math.hypot(vx, vy, F) * un)) <= alpha; };
  const img = paint(w, h, inBall, 118, { seed: 12 });
  const lens = { f: F, ppx: pp.x - x0, ppy: pp.y - y0 }, guess = { cx: 176, cy: 117, r: 124 };
  const fl = snap(img, w, h, guess, lens), fc = snap(img, w, h, guess, null);
  check("off-center ball: with lens info the fit gives the true scale", fl.ok && Math.abs(fl.r - want) < 0.35, `got ${fl.r.toFixed(2)} px, true ${want}, oval ${fl.a.toFixed(1)} x ${fl.b.toFixed(1)} px`);
  const fs = snap(img, w, h, guess, { f: null, fRange: [1800, 16000], ppx: lens.ppx, ppy: lens.ppy });
  check("photo without lens info: it works the lens out from the ball's own stretch", fs.ok && Math.abs(fs.r - want) < 0.6 && Math.abs(fs.f / F - 1) < 0.2, `got ${fs.r.toFixed(2)} px, lens worked out as ${fs.f.toFixed(0)} px (true ${F})`);
  const hand = { cx: fl.cx, cy: fl.cy, r: (fl.a + fl.b) / 2 };
  check("a hand-placed circle on that ball is 7% too big until the lens correction is applied", hand.r / want > 1.06 && Math.abs(hand.r * lensFactor(hand, lens) / want - 1) < 0.01, `hand circle ${hand.r.toFixed(1)} px, corrected ${(hand.r * lensFactor(hand, lens)).toFixed(1)} px`);
  void fc;
  check("no lens info or a centered ball means no correction", lensFactor({ cx: 5, cy: 5 }, null) === 1 && Math.abs(lensFactor({ cx: 2000, cy: 1500 }, { f: F, ppx: 2000, ppy: 1500 }) - 1) < 1e-12);
}
{
  // The whole tap-to-fit job on a busy scene: a small ball in front of rows of yellow and dark "keys", in a big photo.
  const W = 900, H = 700, t = { cx: 452.3, cy: 371.8, r: 34.6 };
  const keys = (x, y) => y > 300 && y < 372 && Math.floor(x / 19) % 2 === 0 && Math.floor(y / 19) % 2 === 0;
  const rand = rng(31), img = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = y < 372 ? [150, 150, 158] : [40, 36, 36];
    if (keys(x, y)) c = Math.floor(x / 38) % 2 ? [232, 196, 60] : [70, 70, 76];
    const d = Math.hypot(x - t.cx, y - t.cy) - t.r, cover = Math.max(0, Math.min(1, 0.5 - d));   // soft one-pixel edge
    const ball = y < t.cy ? [232, 190, 40] : [122, 30, 36], o = (y * W + x) * 4;
    for (let k = 0; k < 3; k++) img[o + k] = c[k] * (1 - cover) + ball[k] * cover + gauss(rand) * 2.5;
    img[o + 3] = 255;
  }
  const grab = (x, y, w, h, dw, dh) => {
    const out = new Uint8ClampedArray(dw * dh * 4), sx = w / dw, sy = h / dh, n = Math.max(1, Math.min(4, Math.round(sx)));
    for (let j = 0; j < dh; j++) for (let i = 0; i < dw; i++) for (let k = 0; k < 3; k++) {
      let s = 0;
      for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
        const fx = Math.min(W - 1.001, Math.max(0, x + (i + (u + 0.5) / n) * sx - 0.5)), fy = Math.min(H - 1.001, Math.max(0, y + (j + (v + 0.5) / n) * sy - 0.5));
        const xi = Math.floor(fx), yi = Math.floor(fy), ax = fx - xi, ay = fy - yi, p = (yi * W + xi) * 4 + k, q = p + W * 4;
        s += (img[p] * (1 - ax) + img[p + 4] * ax) * (1 - ay) + (img[q] * (1 - ax) + img[q + 4] * ax) * ay;
      }
      out[(j * dw + i) * 4 + k] = s / (n * n);
    }
    return out;
  };
  const lens = { f: null, fRange: [focalPx(20, W, H), focalPx(400, W, H)], ppx: W / 2, ppy: H / 2 };
  let worst = 0, missed = 0;
  for (const [dx, dy] of [[0, 0], [10, -8], [-12, 9], [5, 14]]) { const f = locateBall(grab, W, H, { x: t.cx + dx, y: t.cy + dy }, lens, 1); if (!f) missed++; else worst = Math.max(worst, Math.abs(f.r - t.r)); }
  check("tap-to-fit finds a small ball in front of a busy keyboard-like background, from four tap spots", missed === 0 && worst < 0.4, `missed ${missed} of 4, worst radius miss ${worst.toFixed(2)} px`);
  check("a tap on the busy background, away from the ball, finds nothing", locateBall(grab, W, H, { x: 200, y: 336 }, lens, 1) === null && locateBall(grab, W, H, { x: 700, y: 550 }, lens, 1) === null);
  const g = locateBall(grab, W, H, null, lens, 1, { cx: t.cx + 3, cy: t.cy - 2, r: t.r - 4 });
  check("starting from a sloppy hand circle it lands on the same edge", !!g && Math.abs(g.r - t.r) < 0.4, g ? `radius off ${(g.r - t.r).toFixed(2)} px` : "no fit");
}
check("focal length in pixels: 26 mm on a 4000 x 3000 photo is about 3004", near(focalPx(26, 4000, 3000), 3004.6, 0.5) && focalPx(0, 4000, 3000) === null);
{
  // The smallest JPEG start that carries a focal length: one APP1 block, two tiny lists.
  const make = (le, val) => {
    const b = new Uint8Array(64), v = new DataView(b.buffer);
    v.setUint16(0, 0xFFD8); v.setUint16(2, 0xFFE1); v.setUint16(4, 58); b.set([0x45, 0x78, 0x69, 0x66, 0, 0], 6);
    const t = 12; b.set(le ? [0x49, 0x49] : [0x4D, 0x4D], t); v.setUint16(t + 2, 42, le); v.setUint32(t + 4, 8, le);
    v.setUint16(t + 8, 1, le); v.setUint16(t + 10, 0x8769, le); v.setUint16(t + 12, 4, le); v.setUint32(t + 14, 1, le); v.setUint32(t + 18, 26, le);
    v.setUint16(t + 26, 1, le); v.setUint16(t + 28, 0xA405, le); v.setUint16(t + 30, 3, le); v.setUint32(t + 32, 1, le); v.setUint16(t + 36, val, le);
    return b.buffer;
  };
  check("reads the lens from a photo's info, either byte order", focal35FromJpeg(make(true, 52)) === 52 && focal35FromJpeg(make(false, 26)) === 26);
  {
    // An iPhone HEIC keeps the same info block, just not where a JPEG does. Bury one in other bytes and find it.
    const block = new Uint8Array(make(false, 52)).subarray(12), file = new Uint8Array(4000);
    for (let i = 0; i < file.length; i++) file[i] = (i * 37 + 11) & 0xFF;
    file.set([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63], 0); file.set(block, 2501);
    check("finds the lens in a photo that isn't a JPEG (an iPhone HEIC)", focal35FromPhoto(file.buffer) === 52 && focal35FromPhoto(make(true, 26)) === 26 && focal35FromPhoto(new Uint8Array(3000).buffer) === null);
  }
  check("camera distance from the lens and the ball's size: 26 mm lens, ball 175 px across on a 4000 x 3000 photo, about 2.8 ft", near(cameraDistanceMm(50.2, 87.5, focalPx(26, 4000, 3000)), 862, 2) && cameraDistanceMm(50, 80, null) === null);
  check("no lens info, or not a JPEG, gives null instead of a guess", focal35FromJpeg(new Uint8Array([0x89, 0x50, 0x4E, 0x47, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]).buffer) === null && focal35FromJpeg(make(true, 0)) === null && focal35FromJpeg(new ArrayBuffer(4)) === null);
}

/* ---------- backup file ---------- */
{
  const enc = (t) => new TextEncoder().encode(t), join = (parts) => { const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
  check("zip checksum matches the standard test value", crc32(enc("123456789")) === 0xCBF43926 && crc32(new Uint8Array(0)) === 0);
  const pic = new Uint8Array(70000); for (let i = 0; i < pic.length; i++) pic[i] = (i * 131 + 7) & 0xFF; pic.set([0xFF, 0xD8, 0xFF, 0xE0], 0);
  const files = [{ name: "backup.json", bytes: enc('{"hello":"wörld"}') }, { name: "cards/001-2026-06-24-northern-pike-41.5in.jpg", bytes: pic }, { name: "empty.txt", bytes: new Uint8Array(0) }];
  const zip = join(zipStore(files, new Date(2026, 5, 24, 18, 30, 10))), list = zipList(zip);
  check("backup zip: every file comes back out byte for byte", list.length === 3 && list.every((e, i) => e.name === files[i].name && e.method === 0 && zipIntact(e, zipRaw(zip, e)) && zipRaw(zip, e).every((b, k) => b === files[i].bytes[k])));
  const bad = zip.slice(); bad[list[1].start + 500] ^= 0x40;
  check("backup zip: a damaged picture is noticed", !zipIntact(zipList(bad)[1], zipRaw(bad, zipList(bad)[1])) && zipIntact(zipList(bad)[0], zipRaw(bad, zipList(bad)[0])));
  let threw = 0; for (const junk of [enc("not a zip at all, just words"), new Uint8Array(0), zip.subarray(0, zip.length - 30)]) { try { zipList(junk); } catch { threw++; } }
  check("backup zip: a file that isn't a zip, or is cut short, is refused", threw === 3);

  const fish = { id: 7, when: "2026-06-24T18:30", species: "Northern pike", notes: "weed edge", lengthMm: 1054.1234567, pmMm: 22.5, lengthType: "total", units: "in", ball: 1, ballMm: 50.2, ballPx: 91, fit: "auto", f35: 26, thumb: "data:image/jpeg;base64,/9j/4AAQ", lat: 50.1234, lon: -93.5 };
  const back = cleanCatch(JSON.parse(JSON.stringify(fish)));
  check("a catch survives the trip through a backup unchanged (minus its row number)", back && !("id" in back) && Object.keys(back).every((k) => back[k] === fish[k]) && catchKey(back) === catchKey(fish));
  check("the same fish is recognised, a different one isn't", catchKey(fish) === catchKey({ ...fish, id: 99, notes: "edited" }) && catchKey(fish) !== catchKey({ ...fish, lengthMm: 1054.2 }) && catchKey(fish) !== catchKey({ ...fish, when: "2026-06-24T18:31" }));
  const odd = cleanCatch({ ...fish, thumb: "https://example.com/track.gif", lat: 500, extra: "<script>", species: "  Walleye  ", fit: "magic", units: "furlongs", ball: "x" });
  check("a backup can't smuggle in a web picture, odd fields or a bad location", odd && odd.thumb === "" && odd.lat === null && odd.lon === null && !("extra" in odd) && odd.species === "Walleye" && odd.fit === "hand" && odd.units === "in" && odd.ball === null);
  check("things that aren't catches are refused", [null, 5, {}, { ...fish, lengthMm: "long" }, { ...fish, lengthMm: -3 }, { ...fish, when: "yesterday" }, { ...fish, species: "" }, { ...fish, ballMm: 0 }].every((x) => cleanCatch(x) === null));
  check("a card must start like a JPEG", looksJpeg(pic) && !looksJpeg(enc("<html>")) && !looksJpeg(new Uint8Array(2)));

  const mb = mergeBalls([{ n: 1, mm: 50 }, { n: 2, mm: 49.8 }], [{ n: 1, mm: 50.2 }, { n: 2, mm: 50.3 }, { n: 4, mm: 50.1 }]);
  check("restoring ball sizes: fills in an untouched ball, adds a missing one, leaves a typed one alone", mb.changed === 2 && JSON.stringify(mb.balls) === JSON.stringify([{ n: 1, mm: 50.2 }, { n: 2, mm: 49.8 }, { n: 4, mm: 50.1 }]));
  check("restoring ball sizes: junk or nothing changes nothing", mergeBalls([{ n: 1, mm: 50.2 }], null).changed === 0 && mergeBalls([{ n: 1, mm: 50.2 }], [{ n: "x", mm: "y" }]).balls.length === 1 && mergeBalls([{ n: 1, mm: 50.2 }], [{ n: 1, mm: 50 }]).balls[0].mm === 50.2);
  check("backup and card file names", backupName(new Date(2026, 5, 24, 7, 5)) === "liars-ruler-backup-2026-06-24-0705.zip" && backupCardName(0, fish) === "cards/001-2026-06-24-northern-pike-41.5in.jpg");
}

/* ---------- who caught it ---------- */
{
  check("a name is tidied and capped; things that aren't names are blank", cleanAngler("  Tony   C ") === "Tony C" && cleanAngler("x".repeat(50)).length === 30 && cleanAngler(null) === "" && cleanAngler(7) === "" && cleanAngler("   ") === "");
  const f = (angler, lengthMm, species = "Northern pike") => ({ angler, lengthMm, species, when: "2026-06-24T10:00", ballMm: 50.2, ballPx: 90 });
  const board = anglerBoard([f("Tony", 900), f("tony", 1050), f("Jesse", 1100, "Walleye"), f("", 2000), f(undefined, 1500), f("Sam", 700)]);
  check("who caught what: one row each, biggest fish first, capitals don't split a person, unnamed fish left out", board.length === 3 && board.map((r) => r.name).join() === "Jesse,Tony,Sam" && board[1].count === 2 && board[1].best.lengthMm === 1050 && board[0].best.species === "Walleye" && anglerBoard([f("", 5)]).length === 0);
  check("remembered names: newest first, no repeats, twelve at most", rememberAnglers(["Tony", "Jesse"], ["jesse", " Sam "]).join() === "jesse,Sam,Tony" && rememberAnglers(null, ["A"]).join() === "A" && rememberAnglers(Array.from({ length: 20 }, (_, i) => "N" + i), []).length === 12);
  const kept = cleanCatch({ ...f("  Tony  ", 1016), units: "in" });
  check("the name goes through a backup, and a catch without one gets no name field", kept.angler === "Tony" && !("angler" in cleanCatch(f("", 1016))) && !("angler" in cleanCatch(f(42, 1016))) && catchKey(kept) === catchKey(cleanCatch(f("", 1016))));
}

console.log(`\n${ran - failed} of ${ran} checks passed`);
if (failed) process.exit(1);

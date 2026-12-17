// Run with: node tests/core.test.mjs
import {
  MM_PER_IN, arcDeg, bendSpot, cardName, cleanBallMm, dragRim, fitCircle, fitErrFor, fmtLength, fmtNumber, fmtPlusMinus,
  kasaFit, measure, mmPerPx, pathPx, stripToDiameter, workSize, cleanBallNumber, cleanBalls, nextBallNumber, tagUrl, webappUrl,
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

console.log(`\n${ran - failed} of ${ran} checks passed`);
if (failed) process.exit(1);

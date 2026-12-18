// weather-core.js: the weather, sun and moon math behind the Weather screen of Liar's Ruler.
// Pure functions only: no page, no network. Checked by `node tests/weather.test.mjs`.
// The sun, moon and solunar math is the same as in Mia's Almanac and the Hunting Almanac.

export const MIN = 60000, HOUR = 3600000, DAY = 86400000;
const RAD = Math.PI / 180;
const round = (v, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);

export const norm360 = (deg) => ((deg % 360) + 360) % 360;
const DIRS16 = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
const WORDS8 = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
/** Compass letters for a bearing: 225 is "SW". */
export const compass16 = (deg) => DIRS16[Math.round(norm360(deg) / 22.5) % 16];
/** Compass word for a bearing: 225 is "southwest". */
export const compassWord = (deg) => WORDS8[Math.round(norm360(deg) / 45) % 8];
/** Wind is named for where it comes from. This is the shore it blows onto: a southwest wind lands on the northeast shore. */
export const windOnto = (fromDeg) => compassWord(fromDeg + 180);

/* ---------- sun ---------- */

/**
 * When the sun crosses a given height (degrees above the horizon) on one day. localMidnightT is that day's local midnight
 * in milliseconds. -0.833 is sunrise and sunset; -6 is first and last usable light (civil twilight).
 * Returns {rise, set} in milliseconds, or null if the sun never crosses that height that day (far north in summer).
 */
export function sunTimes(localMidnightT, lat, lon, height = -0.833) {
  const Jnoon = (localMidnightT + 12 * HOUR) / DAY + 2440587.5;
  const n = Math.round(Jnoon - 2451545.0008);
  const Js = n - lon / 360;
  const M = (357.5291 + 0.98560028 * Js) % 360;
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const lam = (M + C + 180 + 102.9372) % 360;
  const Jt = 2451545 + Js + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lam * RAD);
  const dec = Math.asin(Math.sin(lam * RAD) * Math.sin(23.44 * RAD));
  const cw = (Math.sin(height * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
  if (cw < -1 || cw > 1) return null;
  const w = Math.acos(cw) / RAD, toT = (J) => (J - 2440587.5) * DAY;
  return { rise: toT(Jt - w / 360), set: toT(Jt + w / 360) };
}
/** First light, sunrise, sunset and last light for one day. Any of them can be null in the far north. */
export function lightTimes(localMidnightT, lat, lon) {
  const s = sunTimes(localMidnightT, lat, lon), c = sunTimes(localMidnightT, lat, lon, -6);
  return { first: c ? c.rise : null, rise: s ? s.rise : null, set: s ? s.set : null, last: c ? c.set : null };
}

/* ---------- moon ---------- */

/** The moon's phase at a moment, from how far the moon is around the sky from the sun: {age in days, illum 0 to 1, name, waxing}. */
export function moon(t) {
  const P = 29.530588853, d = t / DAY + 2440587.5 - 2451545;
  const Mm = (134.963 + 13.064993 * d) * RAD, Ms = (357.5291 + 0.98560028 * d) * RAD;
  const moonLon = 218.316 + 13.176396 * d + 6.289 * Math.sin(Mm);
  const sunLon = 357.5291 + 0.98560028 * d + 1.9148 * Math.sin(Ms) + 0.02 * Math.sin(2 * Ms) + 180 + 102.9372;
  const apart = norm360(moonLon - sunLon), illum = (1 - Math.cos(apart * RAD)) / 2;
  const names = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
  return { age: (apart / 360) * P, illum, name: names[Math.floor(apart / 45 + 0.5) % 8], waxing: apart < 180 };
}
/** The moon's height above the horizon in degrees. */
export function moonAlt(t, lat, lon) {
  const d = t / DAY + 2440587.5 - 2451545;
  const Lm = (218.316 + 13.176396 * d) * RAD, Mm = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.229350 * d) * RAD;
  const l = Lm + 6.289 * RAD * Math.sin(Mm), b = 5.128 * RAD * Math.sin(F), e = 23.4397 * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const H = (280.16 + 360.9856235 * d) * RAD + lon * RAD - ra, phi = lat * RAD;
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / RAD;
}
/**
 * The moon's day: when it rises and sets, and when it is straight overhead or straight underfoot.
 * The old solunar tables call overhead and underfoot the "major" times and rise and set the "minor" ones.
 */
export function moonDay(start, lat, lon) {
  const step = 10 * MIN, pts = [], out = { rise: null, set: null, overhead: null, underfoot: null };
  for (let t = start - step; t <= start + DAY + step; t += step) pts.push([t, moonAlt(t, lat, lon)]);
  const inDay = (t) => t >= start && t < start + DAY;
  for (let k = 1; k < pts.length - 1; k++) {
    const [t, a] = pts[k], a0 = pts[k - 1][1], a1 = pts[k + 1][1];
    if (a > a0 && a >= a1 && inDay(t) && out.overhead == null) out.overhead = t;
    if (a < a0 && a <= a1 && inDay(t) && out.underfoot == null) out.underfoot = t;
    if ((a0 <= 0) !== (a <= 0)) {
      const f = a0 / (a0 - a), tc = pts[k - 1][0] + f * step;
      if (inDay(tc)) { if (a > 0) { if (out.rise == null) out.rise = tc; } else if (out.set == null) out.set = tc; }
    }
  }
  return out;
}

/* ---------- the forecast ---------- */

const VARS = ["temperature_2m", "apparent_temperature", "precipitation_probability", "precipitation", "weather_code", "wind_speed_10m", "wind_gusts_10m", "wind_direction_10m", "surface_pressure", "uv_index", "cloud_cover"];
const r2 = (x) => round(x, 2);
/** A spot's key and what gets sent to the weather service: latitude and longitude rounded to two places (under a mile). */
export const spotKey = (s) => `${r2(s.lat).toFixed(2)},${r2(s.lon).toFixed(2)}`;
/** Open-Meteo forecast address: 10 days back, 16 days ahead, hourly, in °F, mph and inches. seaLevel adds sea-level pressure. */
export function forecastUrl(spot, seaLevel = true) {
  const vars = seaLevel ? [...VARS, "pressure_msl"] : VARS;
  return `https://api.open-meteo.com/v1/forecast?latitude=${r2(spot.lat).toFixed(2)}&longitude=${r2(spot.lon).toFixed(2)}&hourly=${vars.join(",")}&forecast_days=16&past_days=10&timezone=auto&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch`;
}
/** Open-Meteo place search address. */
export const geocodeUrl = (q) => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(String(q).trim().slice(0, 80))}&count=6&language=en&format=json`;

/** A place the app can use: {name, lat, lon, tz}. Anything that isn't a real point on the map is null. */
export function cleanSpot(o) {
  if (!o || typeof o !== "object") return null;
  const lat = num(o.lat), lon = num(o.lon);
  if (lat == null || lon == null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const name = typeof o.name === "string" ? o.name.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  const tz = typeof o.tz === "string" && /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(o.tz) ? o.tz : "";
  return { name: name || `Spot at ${spotKey({ lat, lon })}`, lat: r2(lat), lon: r2(lon), tz };
}
/** Turn one result from the place search into a spot. */
export function placeToSpot(r) {
  if (!r || typeof r !== "object") return null;
  const bits = [r.name, r.admin1, r.country].filter((x) => typeof x === "string" && x.trim());
  return cleanSpot({ name: [...new Set(bits)].join(", "), lat: r.latitude, lon: r.longitude, tz: r.timezone });
}
/** "47.99, -84.77" typed into the search box is a spot of its own. Anything else is null. */
export function parseLatLon(text) {
  const m = /^\s*(-?\d{1,3}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(String(text));
  return m ? cleanSpot({ lat: parseFloat(m[1]), lon: parseFloat(m[2]) }) : null;
}

function parseLocal(s, off) {
  const [d, tm = "00:00"] = String(s).split("T"), [y, mo, da] = d.split("-").map(Number), [h, mi] = tm.split(":").map(Number);
  return Date.UTC(y, mo - 1, da, h, mi) - off * 1000;
}
/**
 * Shrink an Open-Meteo answer to what the app keeps on the phone: one short list per measurement, one entry per hour.
 * Pressure is kept in inches of mercury (sea level when the service sent it). Returns null if the answer isn't a forecast.
 */
export function packForecast(om) {
  const H = om && om.hourly;
  if (!H || !Array.isArray(H.time) || H.time.length < 2 || !Array.isArray(H.temperature_2m)) return null;
  const off = num(om.utc_offset_seconds) ?? 0, start = parseLocal(H.time[0], off), n = H.time.length;
  if (!Number.isFinite(start) || parseLocal(H.time[1], off) - start !== HOUR) return null;
  const col = (name, digits, k = 1) => Array.from({ length: n }, (_, i) => { const v = Array.isArray(H[name]) ? num(H[name][i]) : null; return v == null ? null : round(v * k, digits); });
  const sea = Array.isArray(H.pressure_msl) && H.pressure_msl.some((v) => num(v) != null);
  return {
    off, tz: typeof om.timezone === "string" ? om.timezone.slice(0, 60) : "", start, n, sea,
    temp: col("temperature_2m", 0), feels: col("apparent_temperature", 0), pop: col("precipitation_probability", 0), rain: col("precipitation", 2),
    code: col("weather_code", 0), wind: col("wind_speed_10m", 0), gust: col("wind_gusts_10m", 0), dir: col("wind_direction_10m", 0),
    pres: col(sea ? "pressure_msl" : "surface_pressure", 2, 0.02953), uv: col("uv_index", 0), cloud: col("cloud_cover", 0),
  };
}
const COLS = ["temp", "feels", "pop", "rain", "code", "wind", "gust", "dir", "pres", "uv", "cloud"];
/** Is this a saved forecast the app wrote? (It comes back out of the phone's storage, so check before trusting it.) */
export function validPack(p) {
  return !!p && typeof p === "object" && Number.isFinite(p.start) && Number.isInteger(p.n) && p.n >= 2 && p.n <= 2000 && Number.isFinite(p.off) && COLS.every((c) => Array.isArray(p[c]) && p[c].length === p.n);
}
/** Which hour of a saved forecast a moment falls in, or -1 when the forecast doesn't cover it. */
export function hourIndex(pack, t) {
  const i = Math.floor((t - pack.start) / HOUR);
  return i >= 0 && i < pack.n && pack.temp[i] != null ? i : -1;
}
/** One hour of a saved forecast as a plain object, with the 3-hour pressure change (d3) when it can be worked out. */
export function hourAt(pack, i) {
  if (i < 0 || i >= pack.n) return null;
  const h = { t: pack.start + i * HOUR };
  for (const c of COLS) h[c] = pack[c][i];
  h.d3 = i >= 3 && h.pres != null && pack.pres[i - 3] != null ? round(h.pres - pack.pres[i - 3], 2) : null;
  return h;
}
/** When a saved forecast runs out. */
export const packEnd = (pack) => pack.start + pack.n * HOUR;

/* ---------- reading the weather ---------- */

/** Plain words for the 3-hour pressure change, in inches of mercury. */
export function trendWord(d3) {
  if (d3 == null) return "";
  return d3 >= 0.06 ? "rising fast" : d3 >= 0.02 ? "rising" : d3 > -0.02 ? "steady" : d3 > -0.06 ? "falling" : "falling fast";
}
/** What that trend usually means for the weather. */
export function trendMeans(d3) {
  if (d3 == null) return "";
  return d3 <= -0.06 ? "Weather is moving in fast." : d3 <= -0.02 ? "Weather is on the way." : d3 >= 0.06 ? "Clearing, often with a stiff wind behind it." : d3 >= 0.02 ? "Clearing." : "No change coming soon.";
}
/** Thunderstorm codes in the weather service's list. */
export const isStorm = (code) => code === 95 || code === 96 || code === 99;
/** Short plain words for the sky from the weather code. */
export function skyWord(code, cloud) {
  if (code == null) return cloud == null ? "" : cloud >= 85 ? "Overcast" : cloud >= 50 ? "Mostly cloudy" : cloud >= 20 ? "Partly cloudy" : "Clear";
  if (isStorm(code)) return code === 95 ? "Thunderstorm" : "Thunderstorm, hail";
  if (code === 0) return "Clear";
  if (code === 1) return "Mostly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code === 61) return "Light rain";
  if (code === 63) return "Rain";
  if (code === 65) return "Heavy rain";
  if (code === 66 || code === 67) return "Freezing rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code === 80) return "Showers";
  if (code === 81 || code === 82) return "Heavy showers";
  if (code === 85 || code === 86) return "Snow showers";
  return "";
}

/**
 * Rule-of-thumb limits for a small open boat such as a 14 ft jon boat, as [steady wind, gusts] in mph.
 * Sources are in the README. Big open water gets rough sooner than this; a sheltered bay, later.
 */
export const BOAT_LIMITS = { choppy: [10, 15], rough: [15, 22], stay: [20, 30] };
export const BOAT_WORDS = ["Easy water", "Choppy", "Rough for a small boat", "Stay off the lake"];
/** 0 easy, 1 choppy, 2 rough, 3 stay in. A thunderstorm is always 3. */
export function boatLevel(h) {
  if (!h) return 0;
  const w = h.wind ?? 0, g = h.gust ?? 0, L = BOAT_LIMITS;
  if (isStorm(h.code) || w >= L.stay[0] || g >= L.stay[1]) return 3;
  if (w >= L.rough[0] || g >= L.rough[1]) return 2;
  if (w >= L.choppy[0] || g >= L.choppy[1]) return 1;
  return 0;
}

/**
 * One line per day for the days ahead. `off` is the place's clock offset in seconds, `from` any moment in the first day.
 * Wind, storms and the calmest stretch only count the hours with light to fish by.
 */
export function dayRows(pack, lat, lon, from, count = 7) {
  const off = pack.off, local = new Date(from + off * 1000);
  let mid = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - off * 1000;
  const rows = [];
  for (let d = 0; d < count; d++, mid += DAY) {
    const all = [];
    for (let t = mid; t < mid + DAY; t += HOUR) { const i = hourIndex(pack, t); if (i >= 0) all.push(hourAt(pack, i)); }
    if (all.length < 12) continue;
    const L = lightTimes(mid, lat, lon), a = L.first ?? L.rise ?? mid + 6 * HOUR, b = L.last ?? L.set ?? mid + 21 * HOUR;
    const lit = all.filter((h) => h.t + HOUR > a && h.t < b), use = lit.length ? lit : all;
    const max = (k) => Math.max(...use.map((h) => h[k] ?? 0));
    const storms = use.filter((h) => isStorm(h.code)).map((h) => h.t);
    let best = null, run = null;
    for (const h of use) {
      if (boatLevel(h) === 0) { run = run ? { from: run.from, to: h.t + HOUR } : { from: h.t, to: h.t + HOUR }; if (!best || run.to - run.from > best.to - best.from) best = run; }
      else run = null;
    }
    rows.push({
      mid, hi: Math.max(...all.map((h) => h.temp)), lo: Math.min(...all.map((h) => h.temp)), wind: max("wind"), gust: max("gust"), pop: max("pop"),
      level: Math.max(...use.map(boatLevel)), storms, calm: best && best.to - best.from >= 2 * HOUR ? best : null, allCalm: use.every((h) => boatLevel(h) === 0),
    });
  }
  return rows;
}

/* ---------- the weather saved with a catch ---------- */

/**
 * The weather for one moment from a saved forecast, to keep with a catch: temperature, wind, pressure and its trend, sky.
 * `lead` is how many hours ahead of the fish the forecast was made (0 means the numbers are from after the fact).
 * Returns null when the forecast doesn't cover that moment.
 */
export function conditionsAt(pack, t, fetched) {
  const i = hourIndex(pack, t);
  if (i < 0) return null;
  const h = hourAt(pack, i);
  return { temp: h.temp, feels: h.feels, wind: h.wind, gust: h.gust, dir: h.dir, pres: h.pres, d3: h.d3, cloud: h.cloud, code: h.code, pop: h.pop, lead: Math.max(0, Math.round((t - fetched) / HOUR)) };
}
/** Clean the weather that came with a catch out of a backup file. Unknown fields are dropped; nonsense becomes null. */
export function cleanWx(o) {
  if (!o || typeof o !== "object") return null;
  const key = typeof o.key === "string" && /^-?\d{1,2}\.\d\d,-?\d{1,3}\.\d\d$/.test(o.key) ? o.key : null;
  if (!key) return null;
  const name = typeof o.name === "string" ? o.name.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  if (o.pending) return { key, name, pending: 1 };
  const lim = (x, a, b) => (num(x) != null && x >= a && x <= b ? x : null);
  const temp = lim(o.temp, -90, 140);
  if (temp == null) return null;
  return { key, name, temp, feels: lim(o.feels, -120, 160), wind: lim(o.wind, 0, 200), gust: lim(o.gust, 0, 250), dir: lim(o.dir, 0, 360), pres: lim(o.pres, 20, 33), d3: lim(o.d3, -2, 2), cloud: lim(o.cloud, 0, 100), code: lim(o.code, 0, 99), pop: lim(o.pop, 0, 100), lead: lim(o.lead, 0, 500) ?? 0 };
}
/** The saved weather as one line: "64°F · wind SW 12 mph, gusts 18 · 29.84 in, falling · Mostly cloudy". */
export function wxLine(wx) {
  if (!wx || wx.pending || wx.temp == null) return "";
  const bits = [`${wx.temp}°F`];
  if (wx.wind != null) bits.push(wx.wind < 1 ? "calm" : `wind ${wx.dir != null ? compass16(wx.dir) + " " : ""}${wx.wind} mph${wx.gust != null && wx.gust >= wx.wind + 5 ? `, gusts ${wx.gust}` : ""}`);
  if (wx.pres != null) bits.push(`${wx.pres.toFixed(2)} in${wx.d3 != null ? ", " + trendWord(wx.d3) : ""}`);
  const sky = skyWord(wx.code, wx.cloud); if (sky) bits.push(sky);
  return bits.join(" · ");
}

/* ---------- barometer: the saved forecast's pressure, a day back and a day ahead ---------- */

/**
 * Pressure around a moment, hour by hour, for the barometer's chart. Returns null if the forecast has no pressure for that hour.
 * {pts: [{t, p}], now: {t, p}, lo, hi, d3, d12 (change over the last 3 and 12 hours), low and high: the extremes still to come}.
 */
export function pressureSeries(pack, t, back = 24, ahead = 24) {
  const i = hourIndex(pack, t);
  if (i < 0 || pack.pres[i] == null) return null;
  const pts = [];
  for (let k = Math.max(0, i - back); k <= Math.min(pack.n - 1, i + ahead); k++) if (pack.pres[k] != null) pts.push({ t: pack.start + k * HOUR, p: pack.pres[k] });
  const now = { t: pack.start + i * HOUR, p: pack.pres[i] }, ps = pts.map((x) => x.p), later = pts.filter((x) => x.t > now.t);
  const ago = (h) => (i - h >= 0 && pack.pres[i - h] != null ? round(now.p - pack.pres[i - h], 2) : null);
  const pick = (cmp) => (later.length ? later.reduce((m, x) => (cmp(x.p, m.p) ? x : m)) : null);
  return { pts, now, lo: Math.min(...ps), hi: Math.max(...ps), d3: ago(3), d12: ago(12), low: pick((a, b) => a < b), high: pick((a, b) => a > b) };
}

/* ---------- compass: turning what the phone reports into a heading ---------- */

/**
 * The way the top of the phone points, in degrees clockwise from north, from one orientation event.
 * iPhones give it directly; Android gives it backwards and only on "absolute" events. screenAngle is how far the screen is turned.
 * Returns null when the event carries no usable heading.
 */
export function headingOf(e, screenAngle = 0) {
  let h = null;
  if (e && typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
  else if (e && e.absolute && typeof e.alpha === "number") h = 360 - e.alpha;
  return h == null || Number.isNaN(h) ? null : norm360(h + (Number(screenAngle) || 0));
}
/** One step of the dial easing toward the latest heading, the short way round. Returns the new shown value. */
export function easeHeading(shown, target) {
  const diff = ((target - shown + 540) % 360) - 180;
  return Math.abs(diff) < 0.5 ? target : norm360(shown + diff * 0.3);
}
const REL = ["in your face", "on your front right", "from your right", "from behind on your right", "at your back", "from behind on your left", "from your left", "on your front left"];
/** Where the wind hits you when you face `heading`: a wind from the west, facing north, comes "from your left". */
export const relWind = (windFrom, heading) => REL[Math.round(norm360(windFrom - heading) / 45) % 8];

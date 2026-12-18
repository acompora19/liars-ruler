// Run with: node tests/weather.test.mjs
import {
  HOUR, DAY, MIN, sunTimes, lightTimes, moon, moonDay, compass16, compassWord, windOnto, spotKey, forecastUrl, geocodeUrl, cleanSpot, placeToSpot, parseLatLon,
  packForecast, validPack, hourIndex, hourAt, packEnd, trendWord, trendMeans, isStorm, skyWord, boatLevel, BOAT_WORDS, dayRows, conditionsAt, cleanWx, wxLine, pressureSeries, headingOf, easeHeading, relWind,
} from "../weather-core.js";
import { takenFromPhoto, typicalWeightLb, fmtWeight, cleanCatch } from "../ruler-core.js";
import { mockForecast } from "./mock-weather.mjs";

let failed = 0, ran = 0;
function check(name, ok, detail = "") { ran++; if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? "  (" + detail + ")" : ""}`); }
const within = (t, iso, mins) => Math.abs(t - Date.parse(iso)) <= mins * MIN;
const hm = (t, off) => new Date(t + off * 1000).toISOString().slice(11, 16);

// Reference times are from the astral and ephem astronomy libraries (see the README).
{
  const WAWA = { lat: 47.99, lon: -84.77 }, mid = Date.parse("2026-06-24T00:00:00-04:00"), L = lightTimes(mid, WAWA.lat, WAWA.lon);
  check("Wawa, Jun 24: first light, sunrise, sunset and last light within 3 minutes of the reference", within(L.first, "2026-06-24T04:58:39-04:00", 3) && within(L.rise, "2026-06-24T05:40:44-04:00", 3) && within(L.set, "2026-06-24T21:42:22-04:00", 3) && within(L.last, "2026-06-24T22:24:25-04:00", 3), [L.first, L.rise, L.set, L.last].map((t) => hm(t, -14400)).join(" "));
  const mid2 = Date.parse("2026-12-18T00:00:00-05:00"), C = lightTimes(mid2, 39.96, -83.0);
  check("Columbus, Dec 18: the same four within 3 minutes", within(C.first, "2026-12-18T07:17:41-05:00", 3) && within(C.rise, "2026-12-18T07:48:49-05:00", 3) && within(C.set, "2026-12-18T17:08:32-05:00", 3) && within(C.last, "2026-12-18T17:39:41-05:00", 3), [C.first, C.rise, C.set, C.last].map((t) => hm(t, -18000)).join(" "));
  check("far north in June there is no night, and that is reported as missing, not made up", sunTimes(Date.parse("2026-06-21T00:00:00Z"), 71, 25) === null && lightTimes(Date.parse("2026-06-21T00:00:00Z"), 62, 10).first === null && lightTimes(Date.parse("2026-06-21T00:00:00Z"), 62, 10).rise !== null);
  const M = moonDay(mid, WAWA.lat, WAWA.lon);
  check("Wawa, Jun 24: moonrise, moonset, overhead and underfoot within 20 minutes of the reference", within(M.rise, "2026-06-24T17:07:00-04:00", 20) && within(M.set, "2026-06-24T02:01:00-04:00", 20) && within(M.overhead, "2026-06-24T21:48:00-04:00", 20) && within(M.underfoot, "2026-06-24T09:26:00-04:00", 20), [M.rise, M.set, M.overhead, M.underfoot].map((t) => hm(t, -14400)).join(" "));
  const M2 = moonDay(mid2, 39.96, -83.0);
  check("Columbus, Dec 18: the same four within 20 minutes", within(M2.rise, "2026-12-18T12:59:00-05:00", 20) && within(M2.set, "2026-12-18T01:32:00-05:00", 20) && within(M2.overhead, "2026-12-18T19:43:00-05:00", 20) && within(M2.underfoot, "2026-12-18T07:20:00-05:00", 20), [M2.rise, M2.set, M2.overhead, M2.underfoot].map((t) => hm(t, -18000)).join(" "));
  const full = moon(Date.parse("2026-06-29T23:56:00Z")), dark = moon(Date.parse("2026-06-15T02:54:00Z")), gib = moon(Date.parse("2026-06-24T16:00:00Z"));
  check("moon phase: full on Jun 29, new on Jun 15, about three quarters lit and growing on Jun 24", full.name === "Full moon" && full.illum > 0.98 && dark.name === "New moon" && dark.illum < 0.02 && gib.name === "Waxing gibbous" && Math.abs(gib.illum - 0.762) < 0.03 && gib.waxing && Math.abs(moon(Date.parse("2026-12-18T17:00:00Z")).illum - 0.652) < 0.03 && moon(Date.parse("2026-12-24T01:28:00Z")).name === "Full moon", `${full.illum.toFixed(3)} ${dark.illum.toFixed(3)} ${gib.illum.toFixed(3)}`);
}
check("compass: 225 is SW and southwest; a southwest wind blows onto the northeast shore", compass16(225) === "SW" && compass16(359) === "N" && compassWord(225) === "southwest" && windOnto(225) === "northeast" && windOnto(350) === "south");

// Places
{
  const s = cleanSpot({ name: "  Wawa,   Ontario ", lat: 47.99321, lon: -84.77456, tz: "America/Toronto" });
  check("a spot is rounded to two places before anything is sent anywhere", s.lat === 47.99 && s.lon === -84.77 && s.name === "Wawa, Ontario" && spotKey(s) === "47.99,-84.77" && forecastUrl({ lat: 47.99321, lon: -84.77456 }).includes("latitude=47.99&longitude=-84.77&") && !forecastUrl(s).includes("321"));
  check("the forecast request asks for 10 days back and 16 ahead in °F, mph and inches; sea-level pressure can be left off", /forecast_days=16&past_days=10&timezone=auto&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch$/.test(forecastUrl(s)) && forecastUrl(s).includes(",pressure_msl&") && !forecastUrl(s, false).includes("pressure_msl") && forecastUrl(s, false).includes("surface_pressure"));
  check("junk isn't a spot", [null, {}, { lat: 95, lon: 0 }, { lat: "x", lon: 3 }, { lat: 10, lon: 190 }].every((x) => cleanSpot(x) === null) && cleanSpot({ lat: 1, lon: 2, tz: "<script>" }).tz === "" && cleanSpot({ lat: 1, lon: 2 }).name === "Spot at 1.00,2.00");
  const p = placeToSpot({ name: "Wawa", admin1: "Ontario", country: "Canada", latitude: 47.99, longitude: -84.77, timezone: "America/Toronto" });
  check("a search result becomes a named spot", p.name === "Wawa, Ontario, Canada" && p.tz === "America/Toronto" && placeToSpot({ name: "Nowhere" }) === null && placeToSpot({ name: "Singapore", admin1: "Singapore", country: "Singapore", latitude: 1.29, longitude: 103.85 }).name === "Singapore");
  check("typed coordinates work; words don't", parseLatLon("47.99, -84.77").lat === 47.99 && parseLatLon(" 39.96 -83.0 ").lon === -83 && parseLatLon("Wawa") === null && parseLatLon("120, 5") === null);
  check("place search address is escaped and capped", geocodeUrl("Lac Seul & co").includes("name=Lac%20Seul%20%26%20co&") && geocodeUrl("x".repeat(300)).length < 200);
}

// Forecast
{
  const start = "2026-06-14T00:00", om = mockForecast({ start, days: 26, off: -14400 }), pack = packForecast(om), T = (iso) => Date.parse(iso + ":00-04:00");
  check("a forecast is shrunk to one list per measurement and passes its own check", validPack(pack) && pack.n === 26 * 24 && pack.start === T("2026-06-14T00:00") && pack.sea && pack.tz === "America/Toronto" && JSON.stringify(pack).length < 60000, `${JSON.stringify(pack).length} bytes`);
  check("things that aren't forecasts are refused", packForecast(null) === null && packForecast({ hourly: { time: [] } }) === null && packForecast({ error: true, reason: "bad" }) === null && !validPack({ ...pack, wind: [1, 2] }) && !validPack(null));
  const i = hourIndex(pack, T("2026-06-24T14:20")), h = hourAt(pack, i);
  check("the right hour is found, and time outside the forecast isn't", h.t === T("2026-06-24T14:00") && hourIndex(pack, T("2026-06-13T23:59")) === -1 && hourIndex(pack, packEnd(pack)) === -1 && hourIndex(pack, packEnd(pack) - 1) === pack.n - 1);
  check("pressure is in inches with a 3-hour change", h.pres > 28 && h.pres < 31 && h.d3 != null && Math.abs(h.d3 - (pack.pres[i] - pack.pres[i - 3])) < 0.011 && hourAt(pack, 1).d3 === null);
  const noSea = packForecast(mockForecast({ start, days: 3, off: -14400, sea: false }));
  check("without sea-level pressure the station pressure is used and flagged", noSea && noSea.sea === false && noSea.pres[5] != null);
  check("pressure words", trendWord(-0.08) === "falling fast" && trendWord(-0.03) === "falling" && trendWord(0) === "steady" && trendWord(0.03) === "rising" && trendWord(0.07) === "rising fast" && trendWord(null) === "" && trendMeans(-0.03) === "Weather is on the way.");
  check("sky words", skyWord(0) === "Clear" && skyWord(3) === "Overcast" && skyWord(63) === "Rain" && skyWord(95) === "Thunderstorm" && skyWord(null, 90) === "Overcast" && isStorm(96) && !isStorm(82));
  const lv = (wind, gust, code = 1) => boatLevel({ wind, gust, code });
  check("boat call: easy, choppy, rough, stay in; gusts and storms count", lv(5, 8) === 0 && lv(10, 12) === 1 && lv(8, 16) === 1 && lv(15, 18) === 2 && lv(12, 23) === 2 && lv(20, 24) === 3 && lv(12, 31) === 3 && lv(3, 5, 95) === 3 && boatLevel(null) === 0 && BOAT_WORDS.length === 4);
  // The mock has a stormy afternoon on Jun 25 and a calm morning every day.
  const rows = dayRows(pack, 47.99, -84.77, T("2026-06-24T09:00"), 7), r0 = rows[0], r1 = rows[1];
  check("seven days ahead, starting today", rows.length === 7 && r0.mid === T("2026-06-24T00:00") && r1.mid === T("2026-06-25T00:00") && r0.hi > r0.lo);
  check("the storm day is flagged and its calm morning is still found", r1.level === 3 && r1.storms.length >= 2 && r1.calm && hm(r1.calm.from, -14400) <= "06:00" && r0.storms.length === 0, `calm ${r1.calm && hm(r1.calm.from, -14400)} to ${r1.calm && hm(r1.calm.to, -14400)}, level ${r0.level}/${r1.level}`);
  check("days the forecast doesn't reach are left out", dayRows(pack, 47.99, -84.77, packEnd(pack) - 3 * DAY, 7).length === 3);

  // Weather kept with a catch
  const fetched = T("2026-06-23T19:00"), wx = conditionsAt(pack, T("2026-06-24T14:20"), fetched), past = conditionsAt(pack, T("2026-06-23T08:05"), fetched);
  check("a catch gets the weather for its hour, and how far ahead the forecast was", wx.temp === h.temp && wx.wind === h.wind && wx.lead === 19 && past.lead === 0 && conditionsAt(pack, packEnd(pack) + HOUR, fetched) === null);
  const line = wxLine({ key: "47.99,-84.77", name: "Wawa", temp: 64, wind: 12, gust: 18, dir: 225, pres: 29.84, d3: -0.03, code: 3, cloud: 95 });
  check("the weather line reads plainly", line === "64°F · wind SW 12 mph, gusts 18 · 29.84 in, falling · Overcast" && wxLine({ key: "1.00,2.00", pending: 1 }) === "" && wxLine({ temp: 70, wind: 0, gust: 2, dir: 10 }) === "70°F · calm", line);
  const full = { key: "47.99,-84.77", name: "Wawa, Ontario", ...wx };
  check("weather survives a backup; junk weather doesn't", JSON.stringify(cleanWx(JSON.parse(JSON.stringify(full)))) === JSON.stringify(full) && cleanWx({ key: "x", temp: 60 }) === null && cleanWx({ key: "47.99,-84.77", temp: "hot" }) === null && cleanWx({ key: "47.99,-84.77", temp: 60, wind: -5, extra: "<b>" }).wind === null && !("extra" in cleanWx({ key: "47.99,-84.77", temp: 60, extra: 1 })) && JSON.stringify(cleanWx({ key: "47.99,-84.77", name: "Wawa", pending: true })) === '{"key":"47.99,-84.77","name":"Wawa","pending":1}');
  const fish = { when: "2026-06-24T14:20", species: "Northern pike", lengthMm: 1016, ballMm: 50.2, ballPx: 90, wx: full };
  check("a catch keeps its weather through a backup, and a catch without any gets no weather field", JSON.stringify(cleanCatch(JSON.parse(JSON.stringify(fish))).wx) === JSON.stringify(full) && !("wx" in cleanCatch({ ...fish, wx: undefined })) && !("wx" in cleanCatch({ ...fish, wx: { key: "bad" } })));
}

// Photo date and typical weight
{
  const make = (le, text, tag = 0x9003) => {
    const b = new Uint8Array(120), v = new DataView(b.buffer);
    v.setUint16(0, 0xFFD8); v.setUint16(2, 0xFFE1); v.setUint16(4, 110); b.set([0x45, 0x78, 0x69, 0x66, 0, 0], 6);
    const t = 12; b.set(le ? [0x49, 0x49] : [0x4D, 0x4D], t); v.setUint16(t + 2, 42, le); v.setUint32(t + 4, 8, le);
    const put = (e, tg, type, count, val) => { v.setUint16(e, tg, le); v.setUint16(e + 2, type, le); v.setUint32(e + 4, count, le); v.setUint32(e + 8, val, le); };
    if (tag === 0x9003) { v.setUint16(t + 8, 1, le); put(t + 10, 0x8769, 4, 1, 26); v.setUint16(t + 26, 1, le); put(t + 28, 0x9003, 2, 20, 50); }
    else { v.setUint16(t + 8, 1, le); put(t + 10, 0x0132, 2, 20, 50); }
    for (let i = 0; i < text.length; i++) b[t + 50 + i] = text.charCodeAt(i);
    return b.buffer;
  };
  check("reads when a photo was taken, either byte order, or the file's own date as a fallback", takenFromPhoto(make(true, "2026:06:24 14:20:31")) === "2026-06-24T14:20" && takenFromPhoto(make(false, "2026:06:25 05:41:02")) === "2026-06-25T05:41" && takenFromPhoto(make(true, "2026:06:26 21:05:00", 0x0132)) === "2026-06-26T21:05");
  const heic = new Uint8Array(5000); for (let i = 0; i < heic.length; i++) heic[i] = (i * 53 + 3) & 0xFF; heic.set(new Uint8Array(make(false, "2026:06:24 06:02:10")).subarray(12), 3001);
  check("finds it in a photo that isn't a JPEG, and gives nothing for nonsense dates or no date", takenFromPhoto(heic.buffer) === "2026-06-24T06:02" && takenFromPhoto(make(true, "0000:00:00 00:00:00")) === null && takenFromPhoto(make(true, "2026:13:40 25:61:00")) === null && takenFromPhoto(new Uint8Array(3000).buffer) === null);
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  check("typical weight matches the source's own worked example (20 in largemouth bass, 4.34 lb)", near(typicalWeightLb("Largemouth bass", 20 * 25.4), 4.34, 0.005));
  check("typical weights: 40 in pike about 15 lb, 25 in walleye about 5 lb, 18 in smallmouth about 3 lb", near(typicalWeightLb("Northern pike", 40 * 25.4), 15.1, 0.1) && near(typicalWeightLb("Walleye", 25 * 25.4), 5.15, 0.05) && near(typicalWeightLb("Smallmouth bass", 18 * 25.4), 3.02, 0.05), [typicalWeightLb("Northern pike", 1016), typicalWeightLb("Walleye", 635), typicalWeightLb("Smallmouth bass", 457.2)].map((x) => x.toFixed(2)).join(" "));
  check("no weight for a species without a line, a fork length, or a silly length", typicalWeightLb("Saugeye", 500) === null && typicalWeightLb("Other", 500) === null && typicalWeightLb("Walleye", 500, "fork") === null && typicalWeightLb("Walleye", 50) === null && typicalWeightLb("Walleye", 5000) === null);
  check("weights for show", fmtWeight(4.34) === "4.3 lb" && fmtWeight(15.13) === "15 lb" && fmtWeight(15.13, "cm") === "6.9 kg");
}

// Barometer and compass
{
  const pack = packForecast(mockForecast({ start: "2026-06-14T00:00", days: 26, off: -14400 })), T = (iso) => Date.parse(iso + ":00-04:00");
  const s = pressureSeries(pack, T("2026-06-24T13:20"));
  check("barometer: a day back and a day ahead around now, with the changes and what's coming", s.pts.length === 49 && s.now.t === T("2026-06-24T13:00") && s.pts[0].t === T("2026-06-23T13:00") && s.pts[48].t === T("2026-06-25T13:00") && s.lo <= s.now.p && s.hi >= s.now.p && Math.abs(s.d3 - (s.now.p - s.pts[21].p)) < 0.011 && Math.abs(s.d12 - (s.now.p - s.pts[12].p)) < 0.011 && s.low.t > s.now.t && s.high.t > s.now.t && s.low.p <= s.high.p, `${s.lo} to ${s.hi}, now ${s.now.p}, 3 h ${s.d3}, 12 h ${s.d12}`);
  const edge = pressureSeries(pack, T("2026-06-14T01:10")), last = pressureSeries(pack, packEnd(pack) - 60000);
  check("barometer at the ends of the forecast: shorter, never invented", edge.pts.length === 26 && edge.d3 === null && edge.d12 === null && last.low === null && last.high === null && pressureSeries(pack, packEnd(pack) + HOUR) === null);
  check("compass: iPhone heading as is, Android's turned the right way, a turned screen allowed for", headingOf({ webkitCompassHeading: 90 }) === 90 && headingOf({ absolute: true, alpha: 90 }) === 270 && headingOf({ webkitCompassHeading: 350 }, 90) === 80 && headingOf({ alpha: 90 }) === null && headingOf({ webkitCompassHeading: NaN }) === null && headingOf(null) === null);
  let shown = 350; for (let k = 0; k < 40; k++) shown = easeHeading(shown, 10);
  check("compass dial eases the short way round and lands exactly", shown === 10 && easeHeading(350, 10) > 350 && easeHeading(10, 350) < 10 && easeHeading(100, 100.2) === 100.2);
  check("where the wind hits you", relWind(270, 0) === "from your left" && relWind(0, 0) === "in your face" && relWind(180, 0) === "at your back" && relWind(90, 0) === "from your right" && relWind(225, 180) === "on your front right" && relWind(10, 350) === "in your face");
}

console.log(`\n${ran - failed} of ${ran} checks passed`);
if (failed) process.exit(1);

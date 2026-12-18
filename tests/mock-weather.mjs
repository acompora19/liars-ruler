// A made-up Open-Meteo answer for tests: the real service can't be reached from where the tests run.
// Every day has a calm morning and a breezy afternoon; the storm day (Jun 25 unless told otherwise) has thunderstorms from 3 to 6 PM;
// pressure drifts down, then up.
export function mockForecast({ start = "2026-06-14T00:00", days = 26, off = -14400, sea = true, stormDay = "2026-06-25" } = {}) {
  const n = days * 24, t0 = Date.parse(start + ":00Z"), time = [], H = { temperature_2m: [], apparent_temperature: [], precipitation_probability: [], precipitation: [], weather_code: [], wind_speed_10m: [], wind_gusts_10m: [], wind_direction_10m: [], surface_pressure: [], uv_index: [], cloud_cover: [] };
  if (sea) H.pressure_msl = [];
  for (let i = 0; i < n; i++) {
    const iso = new Date(t0 + i * 3600000).toISOString().slice(0, 16), hr = i % 24, day = iso.slice(0, 10);
    time.push(iso);
    const warm = 58 + 14 * Math.sin(((hr - 9) / 24) * 2 * Math.PI), storm = day === stormDay && hr >= 15 && hr < 18;
    const wind = hr < 10 ? 4 + (hr % 3) : hr < 19 ? 9 + ((hr * 7 + i) % 5) : 6;
    H.temperature_2m.push(+warm.toFixed(1)); H.apparent_temperature.push(+(warm - 2).toFixed(1));
    H.precipitation_probability.push(storm ? 85 : (i * 13) % 35); H.precipitation.push(storm ? 0.21 : 0);
    H.weather_code.push(storm ? 95 : [1, 2, 3, 2][Math.floor(i / 6) % 4]);
    H.wind_speed_10m.push(storm ? 24.3 : wind + 0.4); H.wind_gusts_10m.push(storm ? 38.2 : wind + 5.6); H.wind_direction_10m.push((200 + i * 3) % 360);
    const p = 1014 + 6 * Math.sin((i / 60) * 2 * Math.PI);
    H.surface_pressure.push(+(p - 34).toFixed(1)); if (sea) H.pressure_msl.push(+p.toFixed(1));
    H.uv_index.push(hr > 7 && hr < 19 ? +(7 * Math.sin(((hr - 7) / 12) * Math.PI)).toFixed(2) : 0); H.cloud_cover.push((i * 17) % 101);
  }
  return { latitude: 47.99, longitude: -84.77, utc_offset_seconds: off, timezone: "America/Toronto", timezone_abbreviation: "EDT", hourly: { time, ...H } };
}

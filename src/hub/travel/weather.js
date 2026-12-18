// Open-Meteo: free, no key. Forecast reaches ~16 days out; marine data is a separate endpoint and may be missing for a point.
// Cached 30 min in localStorage. If a refresh fails we show the cached copy marked stale, never invented numbers.
const TTL = 30 * 60 * 1000;
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

export async function getWeather(lat, lng, tz) {
  const key = `wx:${lat.toFixed(2)},${lng.toFixed(2)}`;
  const hit = read(key);
  if (hit && Date.now() - hit.at < TTL) return { ...hit.data, at: hit.at, stale: false };
  try {
    const q = `latitude=${lat}&longitude=${lng}&timezone=${encodeURIComponent(tz)}&forecast_days=16`;
    const [f, m] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,uv_index&hourly=temperature_2m,precipitation_probability,relative_humidity_2m,uv_index,wind_speed_10m&daily=sunrise,sunset,uv_index_max,precipitation_probability_max,temperature_2m_max,temperature_2m_min`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch(`https://marine-api.open-meteo.com/v1/marine?${q}&hourly=wave_height`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    ]);
    const data = { f, m };
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch (e) { /* ignore */ }
    return { ...data, at: Date.now(), stale: false };
  } catch (e) {
    if (hit) return { ...hit.data, at: hit.at, stale: true };
    throw e;
  }
}

// hour slice for one local date: [{t:"2026-01-15T14:00", temp, rain, uv, wind, wave}]
export function hoursFor(w, date) {
  const h = w.f.hourly, wave = w.m?.hourly;
  return h.time.map((t, i) => ({ t, temp: h.temperature_2m[i], rain: h.precipitation_probability[i], hum: h.relative_humidity_2m[i], uv: h.uv_index[i], wind: h.wind_speed_10m[i], wave: wave?.wave_height?.[wave.time.indexOf(t)] ?? null })).filter((x) => x.t.startsWith(date));
}
export function dailyFor(w, date) {
  const d = w.f.daily, i = d.time.indexOf(date);
  return i < 0 ? null : { sunrise: d.sunrise[i], sunset: d.sunset[i], uvMax: d.uv_index_max[i], rain: d.precipitation_probability_max[i], hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i] };
}

// Plain suggestions derived only from the numbers above. Returns [] when there is nothing worth saying.
export function advice(w, date, activities) {
  const out = [], d = dailyFor(w, date), hrs = hoursFor(w, date);
  if (!d) return [{ id: "nodata", text: "The forecast doesn't reach this date yet. It will fill in as the trip gets closer." }];
  const pm = hrs.filter((x) => +x.t.slice(11, 13) >= 12 && +x.t.slice(11, 13) <= 18);
  const maxRain = pm.length ? Math.max(...pm.map((x) => x.rain ?? 0)) : 0;
  const indoor = activities.find((a) => a.kind === "indoor" && a.status === "planned" && !a.fixed && /workshop|spa|museum|chocolate/i.test(a.title));
  if (maxRain >= 50) out.push({ id: "rain", text: `Rain looks likely this afternoon (${maxRain}% at the highest).${indoor ? ` ${indoor.title} might be the perfect little escape.` : ""}` });
  // Open-Meteo returns local wall-clock strings ("2026-01-15T18:27"), so format from the string, never via Date (no tz shift)
  const wall = (h, m) => `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  const [sh, sm] = d.sunset.slice(11, 16).split(":").map(Number), lead = sh * 60 + sm - 60;
  out.push({ id: "sun", text: `Sunset is at ${wall(sh, sm)}. You might want to leave around ${wall(Math.floor(lead / 60), lead % 60)} to catch the golden light.` });
  if (d.uvMax >= 8) out.push({ id: "uv", text: `UV peaks at ${Math.round(d.uvMax)}. Sunscreen and shade around midday.` });
  return out;
}

// "Tomorrow looks like your best beach day": the trip day with the lowest peak rain chance among days the forecast covers.
export function bestDay(w, days) {
  let best = null;
  for (const d of days) { const x = dailyFor(w, d.day); if (x && (!best || x.rain < best.rain)) best = { day: d.day, rain: x.rain, hi: x.hi }; }
  return best;
}

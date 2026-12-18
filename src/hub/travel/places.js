// Address search (Photon, built on OpenStreetMap data, free, no key) and a public-photo fallback for places
// that have no photo of hers yet (Wikimedia Commons, freely licensed, credited). Only the searched text / a place's
// coordinates are sent; results are cached on this device so each place is looked up once.
const get = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && Date.now() - v.at < 30 * 864e5 ? v : null; } catch (e) { return null; } };
const put = (k, data) => { try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), data })); } catch (e) { /* storage blocked: just no cache */ } };

export async function searchPlaces(q, near) {
  const u = `https://photon.komoot.io/api/?limit=5&q=${encodeURIComponent(q)}${near ? `&lat=${near.lat}&lon=${near.lng}` : ""}`;
  const r = await fetch(u); if (!r.ok) throw new Error(r.status);
  return (await r.json()).features.map((f) => {
    const p = f.properties, street = [p.street, p.housenumber].filter(Boolean).join(" "), title = p.name || street || p.city || q;
    const address = [street && street !== title ? street : null, p.district || p.suburb, p.city || p.county, p.state, p.country].filter(Boolean).join(", ");
    return { title, address, lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] };
  });
}

// one request at a time, a little apart, so we stay polite to Wikimedia
let chain = Promise.resolve();
const slot = (fn) => (chain = chain.then(() => new Promise((r) => setTimeout(r, 450))).then(fn, fn));
const BAD = /\b(map|mapa|plan|logo|diagram|flag|coat of arms|poster|sign|screenshot|panorama)\b/i;
const strip = (h) => (h || "").replace(/<[^>]+>/g, "").trim();
function pick(pages, minW, want) {
  return Object.values(pages || {}).sort((a, b) => a.index - b.index).map((p) => ({ p, i: p.imageinfo?.[0] }))
    .find(({ p, i }) => i && i.mime === "image/jpeg" && i.width >= minW && !BAD.test(p.title) && named(want, p.title));
}
// a photo only counts if its filename names the place (so a beach signboard or a random rooftop never stands in for it)
const norm = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const GENERIC = new Set("beach church plaza puerto vallarta restaurant hotel waterfront promenade the our lady and for with from dinner lunch breakfast airport arrival check night early relaxing mexican traditional historic centre center zona isla river park pier marina".split(" "));
const tokens = (t) => norm(t).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !GENERIC.has(w));
const named = (title, name) => { const tk = tokens(title); return tk.length > 0 && tk.some((w) => norm(name).includes(w)); };
const base = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiurlwidth=900";

export function publicPhoto({ title, city, lat, lng }) {
  const key = `pubph2:${lat.toFixed(4)},${lng.toFixed(4)}|${title}`, hit = get(key);
  if (hit) return Promise.resolve(hit.data);
  return slot(async () => {
    let found = null;
    // 1) text search for the place's own name, 2) otherwise whatever good photo is within 250 m
    try { const j = await (await fetch(`${base}&generator=search&gsrnamespace=6&gsrlimit=10&gsrsearch=${encodeURIComponent(`${title} ${city || ""}`.trim())}`)).json(); found = pick(j.query?.pages, 1400, title); } catch (e) { /* try the next way */ }
    if (!found) { try { const j = await (await fetch(`${base}&generator=geosearch&ggscoord=${lat}%7C${lng}&ggsradius=250&ggsnamespace=6&ggslimit=15`)).json(); found = pick(j.query?.pages, 1600, title); } catch (e) { /* none */ } }
    const out = found ? { src: found.i.thumburl, by: strip(found.i.extmetadata?.Artist?.value).slice(0, 60), license: found.i.extmetadata?.LicenseShortName?.value, licenseUrl: found.i.extmetadata?.LicenseUrl?.value, page: found.i.descriptionurl, name: found.p.title.replace(/^File:/, "").replace(/\.\w+$/, "") } : null;
    put(key, out); return out;
  });
}

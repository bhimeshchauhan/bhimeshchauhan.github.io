import exifr from "exifr";
import { BUCKET } from "./supa";

// ---- reading a file (nothing leaves the browser here) ----
const MB = 1024 * 1024;
export const isVideo = (f) => /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name);
export const isImage = (f) => /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name);
export const accepted = (f) => isImage(f) || isVideo(f);
export const MAX_BYTES = 500 * MB;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
// Images are hashed whole. Large videos are hashed on the first 8 MB + size, and flagged 'sampled' so the UI never overstates it.
export async function fingerprint(file) {
  const sampled = file.size > 64 * MB;
  const buf = await (sampled ? file.slice(0, 8 * MB) : file).arrayBuffer();
  const withSize = sampled ? new Uint8Array([...new Uint8Array(buf), ...new TextEncoder().encode(String(file.size))]) : buf;
  return { sha256: hex(await crypto.subtle.digest("SHA-256", withSize)), scope: sampled ? "sampled" : "full" };
}

// EXIF dates are wall-clock strings with no zone. reviveValues:false keeps the raw string, so the browser's own timezone never leaks in.
export async function readMeta(file) {
  const out = { taken_local: null, taken_offset: null, taken_source: "unknown", lat: null, lng: null, location_source: "unknown", orientation: null, camera: null, width: null, height: null };
  if (isImage(file)) {
    try {
      const x = await exifr.parse(file, { gps: true, reviveValues: false, pick: ["DateTimeOriginal", "OffsetTimeOriginal", "OffsetTime", "Orientation", "Make", "Model", "ExifImageWidth", "ExifImageHeight", "latitude", "longitude"] }).catch(() => null);
      const g = await exifr.gps(file).catch(() => null);
      if (x?.DateTimeOriginal) {
        const m = String(x.DateTimeOriginal).match(/^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d):(\d\d):(\d\d)/);
        if (m) { out.taken_local = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`; out.taken_source = "exif"; out.taken_offset = x.OffsetTimeOriginal || x.OffsetTime || null; }
      }
      if (g && Number.isFinite(g.latitude) && Number.isFinite(g.longitude)) { out.lat = g.latitude; out.lng = g.longitude; out.location_source = "metadata"; }
      out.orientation = typeof x?.Orientation === "number" ? x.Orientation : null;
      out.camera = [x?.Make, x?.Model].filter(Boolean).join(" ") || null;
      out.width = x?.ExifImageWidth || null; out.height = x?.ExifImageHeight || null;
    } catch (e) { /* unreadable EXIF is normal (screenshots, WhatsApp): carry on with unknown */ }
  }
  // Upload time is never used. File-modified time is a labelled, weaker fallback only when EXIF has nothing.
  if (!out.taken_local && file.lastModified) {
    const d = new Date(file.lastModified), p = (n) => String(n).padStart(2, "0");
    out.taken_local = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    out.taken_source = "file_modified";
  }
  return out;
}

// 800px JPEG thumbnail. Browsers that cannot decode a format (HEIC outside Safari) just get no thumbnail.
export async function thumbnail(file) {
  if (!isImage(file)) return null;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 800 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const w = bmp.width, h = bmp.height; bmp.close?.();
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
    return blob ? { blob, w, h } : null;
  } catch (e) { return null; }
}

// ---- storage: a signed upload URL + XHR gives real progress (supabase-js has none) ----
export function put(sb, path, blob, mime, onProgress) {
  return sb.storage.from(BUCKET).createSignedUploadUrl(path).then(({ data, error }) => {
    if (error) throw error;
    return new Promise((resolve, reject) => {
      const fd = new FormData(); fd.append("cacheControl", "3600"); fd.append("", blob, "f");
      const x = new XMLHttpRequest();
      x.open("PUT", data.signedUrl);
      x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
      x.onload = () => (x.status < 300 ? resolve() : reject(new Error(`Upload failed (${x.status})`)));
      x.onerror = () => reject(new Error("Network error"));
      x.send(fd);
    });
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function retry(fn, tries = 3) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= tries - 1) throw e;
      await wait(800 * 2 ** i);
      while (typeof navigator !== "undefined" && navigator.onLine === false) await wait(1000); // pause offline, resume when back
    }
  }
}

const safeName = (n) => n.replace(/[^\w.-]+/g, "_").slice(-80);
// Uploads original (untouched bytes) + thumbnail, then writes the row. A unique(trip_id, sha256) turns a race into a clean "already added".
export async function savePhoto({ sb, tripId, userId, file, meta, fp, thumb, days, onProgress }) {
  const id = crypto.randomUUID(), base = `${tripId}/${userId}/${id}`;
  const path = `${base}-${safeName(file.name)}`;
  await retry(() => put(sb, path, file, file.type || "application/octet-stream", (p) => onProgress?.(p * (thumb ? 0.9 : 1))));
  let thumb_path = null;
  if (thumb) { thumb_path = `${base}-thumb.jpg`; try { await retry(() => put(sb, thumb_path, thumb.blob, "image/jpeg")); } catch (e) { thumb_path = null; } }
  const date = meta.taken_local?.slice(0, 10);
  const day = meta.taken_source === "unknown" ? null : days.find((d) => d.day === date);
  const row = { id, trip_id: tripId, uploader: userId, storage_path: path, thumb_path, mime: file.type || "application/octet-stream", bytes: file.size, sha256: fp.sha256, hash_scope: fp.scope, is_video: isVideo(file), width: meta.width || thumb?.w || null, height: meta.height || thumb?.h || null, orientation: meta.orientation, camera: meta.camera, taken_local: meta.taken_local, taken_offset: meta.taken_offset, taken_source: meta.taken_source, lat: meta.lat, lng: meta.lng, location_source: meta.location_source, day_id: day?.id || null };
  const { data, error } = await sb.from("travel_photos").insert(row).select().single();
  if (error) {
    await sb.storage.from(BUCKET).remove([path, thumb_path].filter(Boolean)); // don't leave orphans behind
    if (error.code === "23505") { const e = new Error("Already added"); e.duplicate = true; throw e; }
    throw error;
  }
  onProgress?.(1);
  return data;
}

// Haversine metres
export const metres = (a, b, c, d) => { const R = 6371000, r = Math.PI / 180, dl = (c - a) * r, dn = (d - b) * r, h = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
// Nearest planned activity on the photo's day within 250 m. A SUGGESTION only: the UI asks before linking.
export function likelyActivity(photo, acts) {
  if (photo.lat == null || photo.activity_id) return null;
  let best = null;
  for (const a of acts) {
    if (a.lat == null) continue;
    const m = metres(photo.lat, photo.lng, a.lat, a.lng);
    if (m < 250 && (!best || m < best.m)) best = { a, m };
  }
  return best?.a || null;
}

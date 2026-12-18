// Files a document (boarding pass, ticket, confirmation) into a trip's Travel Wallet from the command line.
//   node scripts/add-document.mjs <file> [--flight WS123] [--title "…"] [--kind boarding_pass|ticket|confirmation|other] [--trip <slug>]
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment. The file goes to the private bucket under the trip owner's folder and a
// travel_documents row links it to the flight (matched by flight number). Running it twice with the same file is a no-op. Never commit the file itself.
import { createClient } from "@supabase/supabase-js";
import { readFileSync, statSync } from "node:fs";
import { basename, extname } from "node:path";
import { randomUUID } from "node:crypto";

process.on("uncaughtException", (e) => { console.error(`Error: ${e.message}`); process.exit(1); });
const args = process.argv.slice(2), file = args.find((a, i) => !a.startsWith("--") && !(args[i - 1] || "").startsWith("--"));
const opt = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!file || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("usage: node scripts/add-document.mjs <file> [--flight WS123] [--title t] [--kind k] [--trip slug]   (needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)");
const TYPES = { ".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".heic": "image/heic" };
const mime = TYPES[extname(file).toLowerCase()];
if (!mime) throw new Error("Only PDF or image files (png, jpg, webp, heic) can be filed.");
if (statSync(file).size > 15 * 1024 * 1024) throw new Error("That file is over 15 MB.");

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ok = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };
const slug = opt("trip") || "puerto-vallarta-2026";
const trip = ok(await sb.from("travel_trips").select("id").eq("slug", slug).single(), "trip");
const owner = ok(await sb.from("travel_trip_members").select("user_id").eq("trip_id", trip.id).eq("role", "owner").limit(1).single(), "owner").user_id;

let flight = null;
if (opt("flight")) {
  const want = opt("flight").replace(/\s+/g, "").toUpperCase();
  const flights = ok(await sb.from("travel_reservations").select("id,details").eq("trip_id", trip.id).eq("kind", "flight"), "flights");
  flight = flights.find((f) => String(f.details.flight).replace(/\s+/g, "").toUpperCase() === want);
  if (!flight) throw new Error(`No flight ${want} on this trip. Known: ${flights.map((f) => f.details.flight).join(", ")}`);
}
const bytes = readFileSync(file), title = opt("title") || (flight ? `${flight.details.flight} boarding pass` : basename(file));
const have = ok(await sb.from("travel_documents").select("id,title,bytes").eq("trip_id", trip.id), "documents");
if (have.some((d) => d.bytes === bytes.length && d.title === title)) { console.log("Already filed, nothing to do."); process.exit(0); }

const path = `${trip.id}/${owner}/docs/${randomUUID()}-${basename(file).replace(/[^\w.-]+/g, "_").slice(-60)}`;
const up = await sb.storage.from("travel-private").upload(path, bytes, { contentType: mime });
if (up.error) throw new Error(`upload: ${up.error.message}`);
const row = await sb.from("travel_documents").insert({ trip_id: trip.id, reservation_id: flight?.id ?? null, uploader: owner, kind: opt("kind") || "boarding_pass", title, storage_path: path, mime, bytes: bytes.length }).select("id").single();
if (row.error) { await sb.storage.from("travel-private").remove([path]); throw new Error(`record: ${row.error.message}`); }
console.log(`Filed "${title}"${flight ? ` under flight ${flight.details.flight}` : " under Other documents"} (id ${row.data.id}).`);

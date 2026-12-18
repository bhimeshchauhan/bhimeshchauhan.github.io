// Seeds one trip from a git-ignored JSON (see supabase/private/). Idempotent: re-running updates the trip and
// never duplicates days/activities. Needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in the environment.
//   node scripts/seed-trip.mjs supabase/private/puerto-vallarta.json
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
const file = process.argv[2];
if (!file) throw new Error("usage: node scripts/seed-trip.mjs <trip.json>");
const cfg = JSON.parse(readFileSync(file, "utf8"));

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ok = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };

// find or create (confirmed, no email sent) the two accounts; signing in later is by magic link
async function userId(email) {
  const list = ok(await sb.auth.admin.listUsers({ perPage: 1000 }), "listUsers").users;
  const found = list.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (found) return found.id;
  return ok(await sb.auth.admin.createUser({ email, email_confirm: true }), "createUser").user.id;
}
// Supabase accounts need an address, but nobody ever sees or types it: sign-in is the passcode only.
const owner = await userId("ash-travel@example.com");

const trip = ok(await sb.from("travel_trips").upsert({ ...cfg.trip, created_by: owner }, { onConflict: "slug" }).select().single(), "trip");
ok(await sb.from("travel_trip_members").upsert([
  { trip_id: trip.id, user_id: owner, role: "owner" }
]), "members");

ok(await sb.from("travel_reservations").delete().eq("trip_id", trip.id), "clear reservations");
// local events are stored as private "other" reservations flagged event:true, so they never touch the public repo
const rows = [...cfg.reservations, ...(cfg.events || []).map((e) => ({ kind: "other", title: e.title, details: { ...e, event: true } }))];
ok(await sb.from("travel_reservations").insert(rows.map((r, i) => ({ ...r, trip_id: trip.id, position: i }))), "reservations");

for (const [di, d] of cfg.days.entries()) {
  const day = ok(await sb.from("travel_itinerary_days").upsert({ trip_id: trip.id, day: d.day, title: d.title, position: di }, { onConflict: "trip_id,day" }).select().single(), "day");
  const have = ok(await sb.from("travel_activities").select("title").eq("day_id", day.id), "activities");
  const seen = new Set(have.map((a) => a.title));
  const rows = d.activities.filter((a) => !seen.has(a.title)).map((a, i) => ({
    // every row gets every column: a bulk insert turns missing keys into null, which NOT NULL columns reject
    trip_id: trip.id, day_id: day.id, position: have.length + i, origin: "planned",
    title: a.title, kind: a.kind ?? "outdoor", fixed: a.fixed ?? false, note: a.note ?? "",
    lat: a.lat ?? null, lng: a.lng ?? null, planned_time: a.planned_time ?? null,
    original: { title: a.title, planned_time: a.planned_time ?? null }
  }));
  if (rows.length) ok(await sb.from("travel_activities").insert(rows), "insert activities");
}
console.log(`Seeded ${trip.title} (${trip.id}). Open /ash/travel/ and enter the passcode.`);

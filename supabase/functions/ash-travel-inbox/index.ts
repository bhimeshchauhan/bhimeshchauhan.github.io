// The trip inbox. When the airline emails a boarding pass after check-in, a mail forwarder POSTs that email here and the PDF/image
// is filed under the right flight in the Travel Wallet. Nothing is fetched from the airline and nobody logs in anywhere.
//
// Auth: a secret in the URL (?key=...) matched against ASH_TRAVEL_INBOX_KEY. Safety net: the email must also mention a booking code
// that exists in the Wallet, so stray mail can't attach anything. Accepts Postmark's inbound JSON, or the plain shape
// { subject, text, from, attachments: [{ name, type, content }] } (content = base64), which a Cloudflare Email Worker can send.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const MAX = 15 * 1024 * 1024;
const b64 = (s: string) => Uint8Array.from(atob(s.replace(/\s/g, "")), (c) => c.charCodeAt(0));
const safe = (n: string) => n.replace(/[^\w.-]+/g, "_").slice(-60) || "document";

serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const secret = Deno.env.get("ASH_TRAVEL_INBOX_KEY"), given = new URL(req.url).searchParams.get("key") || "";
  if (!secret) return json({ error: "Not configured" }, 500);
  if (!same(given, secret)) { await new Promise((r) => setTimeout(r, 800)); return json({ error: "Unauthorized" }, 401); }

  let m: any; try { m = await req.json(); } catch (_) { return json({ error: "Bad request" }, 400); }
  const subject = String(m.Subject ?? m.subject ?? ""), text = String(m.TextBody ?? m.text ?? ""), from = String(m.From ?? m.from ?? "");
  const atts: { name: string; type: string; content: string }[] = (m.Attachments ?? m.attachments ?? []).map((a: any) => ({ name: String(a.Name ?? a.name ?? "document"), type: String(a.ContentType ?? a.type ?? ""), content: String(a.Content ?? a.content ?? "") }));
  const hay = `${subject}\n${text}`.toUpperCase().replace(/\s+/g, " ");

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: flights, error } = await sb.from("travel_reservations").select("id,trip_id,details").eq("kind", "flight");
  if (error) return json({ error: "Lookup failed" }, 500);
  const hit = (flights || []).filter((f: any) => f.details?.confirmation && hay.includes(String(f.details.confirmation).toUpperCase()));
  if (!hit.length) return json({ matched: false, saved: 0 }); // not about a trip we hold: ignore quietly
  const tripId = hit[0].trip_id;
  const { data: owner } = await sb.from("travel_trip_members").select("user_id").eq("trip_id", tripId).eq("role", "owner").limit(1).maybeSingle();
  if (!owner) return json({ error: "No owner" }, 500);

  // which flight is it for? the one whose number appears in the email (WS123 or WS 123); otherwise leave it under "other documents"
  const mine = hit.filter((f: any) => f.trip_id === tripId);
  const numbered = mine.filter((f: any) => hay.replace(/ /g, "").includes(String(f.details.flight).toUpperCase()));
  const target = numbered.length === 1 ? numbered[0] : null;

  const { data: have } = await sb.from("travel_documents").select("title,bytes").eq("trip_id", tripId);
  let saved = 0;
  for (const a of atts) {
    if (!/^(application\/pdf|image\/)/i.test(a.type) || !a.content) continue; // Apple Wallet .pkpass and others are skipped
    const bytes = b64(a.content); if (bytes.length > MAX) continue;
    const title = target ? `${target.details.flight} boarding pass` : a.name;
    if ((have || []).some((d: any) => d.bytes === bytes.length && d.title === title)) continue; // the same email forwarded twice
    const path = `${tripId}/${owner.user_id}/docs/${crypto.randomUUID()}-${safe(a.name)}`;
    const up = await sb.storage.from("travel-private").upload(path, bytes, { contentType: a.type });
    if (up.error) continue;
    const ins = await sb.from("travel_documents").insert({ trip_id: tripId, reservation_id: target?.id ?? null, uploader: owner.user_id, kind: /board/i.test(`${subject} ${a.name}`) ? "boarding_pass" : "ticket", title, storage_path: path, mime: a.type, bytes: bytes.length });
    if (ins.error) { await sb.storage.from("travel-private").remove([path]); continue; }
    saved++;
  }
  console.log(JSON.stringify({ from: from.slice(0, 80), attachments: atts.length, saved })); // no booking data in the log
  return json({ matched: true, saved, flight: target ? target.details.flight : null });
});

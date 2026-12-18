// Passcode sign-in for Ash's travel journal. The passcode is a Supabase secret (ASH_TRAVEL_PASSCODE), never in the repo
// or the browser. On a match it mints a one-time token for the trip owner's account; the browser exchanges it
// for a normal session, so row-level security still applies exactly as with the email link.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// constant-time compare
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

// Lockout per caller: 5 misses in 15 min. In-memory (per function instance): slows guessing, not a hard guarantee.
const misses = new Map<string, number[]>();
const WINDOW = 15 * 60_000, MAX = 5;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const pass = Deno.env.get("ASH_TRAVEL_PASSCODE");
  if (!pass) return json({ error: "Not configured" }, 500);

  const who = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const now = Date.now(), recent = (misses.get(who) || []).filter((t) => now - t < WINDOW);
  if (recent.length >= MAX) return json({ error: "Too many tries. Give it a few minutes." }, 429);

  let given = ""; try { given = String((await req.json()).passcode || "").slice(0, 100).trim().toLowerCase(); } catch (_) { return json({ error: "Bad request" }, 400); }
  if (!same(given, pass.trim().toLowerCase())) {
    misses.set(who, [...recent, now]);
    await new Promise((r) => setTimeout(r, 800));
    return json({ error: "That's not it." }, 401);
  }
  misses.delete(who);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  // the account is whoever owns a trip (the seed script creates it); no email is ever typed or configured
  const { data: m } = await sb.from("travel_trip_members").select("user_id").eq("role", "owner").order("trip_id").limit(1).maybeSingle();
  const { data: u } = m ? await sb.auth.admin.getUserById(m.user_id) : { data: null };
  if (!u?.user?.email) return json({ error: "No trip has been set up yet." }, 500);
  const { data, error } = await sb.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
  if (error || !data?.properties?.hashed_token) return json({ error: "Couldn't sign you in." }, 500);
  return json({ token_hash: data.properties.hashed_token });
});

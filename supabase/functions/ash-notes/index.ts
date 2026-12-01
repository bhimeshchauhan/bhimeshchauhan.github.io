// Ash's posted notes: she writes privately in her browser (localStorage) and a note only reaches here
// when she chooses to save/post it, not on every keystroke or every draft. Public on purpose (same trust
// level as the rest of /ash/: unlisted, noindex), with light limits so a stray bot can't fill the table.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MAX_NOTES = 300; // a generous cap; well past anything one person writes
const MAX_TITLE = 200;
const MAX_BODY = 20000;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (req.method === "GET") {
    const { data, error } = await sb.from("ash_notes").select("id,title,body,date,updated_at").order("updated_at", { ascending: false });
    if (error) return json({ error: error.message }, 500);
    return json({ notes: data });
  }

  if (req.method === "POST") {
    let body: any;
    try { body = await req.json(); } catch (e) { return json({ error: "Bad JSON" }, 400); }
    const id = String(body.id || "").slice(0, 64);
    const title = String(body.title || "").slice(0, MAX_TITLE);
    const text = String(body.body || "").slice(0, MAX_BODY);
    const date = String(body.date || "").slice(0, 32);
    if (!id || !text.trim() || !date) return json({ error: "id, body and date are required" }, 400);

    const { count } = await sb.from("ash_notes").select("id", { count: "exact", head: true });
    const { data: existing } = await sb.from("ash_notes").select("id").eq("id", id).maybeSingle();
    if (!existing && (count ?? 0) >= MAX_NOTES) return json({ error: "Too many saved notes." }, 429);

    const { error } = await sb.from("ash_notes").upsert({ id, title, body: text, date, updated_at: new Date().toISOString() });
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  if (req.method === "DELETE") {
    const id = new URL(req.url).searchParams.get("id") || "";
    if (!id) return json({ error: "id required" }, 400);
    const { error } = await sb.from("ash_notes").delete().eq("id", id);
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  return json({ error: "Method not allowed" }, 405);
});

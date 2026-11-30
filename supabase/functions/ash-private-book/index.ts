// Serves Ash's private books (kept in the private ash-private bucket) to a browser that holds the secret key.
// The key lives only in Supabase secrets (ASH_PRIVATE_KEY) and in the localStorage of devices she has opened the key link on.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ash-key",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const BOOKS = new Set(["great-letters"]); // only these files can ever be read
const text = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body, { status, headers: { ...cors, "Content-Type": "text/plain; charset=utf-8", ...extra } });

// Compare without leaking where the strings differ.
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET") return text("Method not allowed", 405);

  const secret = Deno.env.get("ASH_PRIVATE_KEY");
  if (!secret) return text("Not configured.", 503);
  const given = req.headers.get("x-ash-key") ?? "";
  if (!given || !same(given, secret)) return text("That key does not open this book.", 401);

  const book = new URL(req.url).searchParams.get("book") ?? "";
  if (!BOOKS.has(book)) return text("No such book.", 404);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await sb.storage.from("ash-private").download(`${book}.txt`);
  if (error || !data) return text("No such book.", 404);
  return text(await data.text(), 200, { "Cache-Control": "private, max-age=3600" });
});

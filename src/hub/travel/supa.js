import { createClient } from "@supabase/supabase-js";

// One browser client. Uses the public anon key + the signed-in user's session; row-level security does the access control.
let client;
export const hasConfig = () => Boolean(process.env.GATSBY_SUPABASE_URL && process.env.GATSBY_SUPABASE_ANON_KEY);
export function supa() {
  if (!client) client = createClient(process.env.GATSBY_SUPABASE_URL, process.env.GATSBY_SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}
export const BUCKET = "travel-private";

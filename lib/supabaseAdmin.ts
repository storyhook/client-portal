import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Service-role client: bypasses RLS. Server-only — never import from a
// client component. Created lazily so a missing env var fails at request time
// rather than at build time.
let admin: SupabaseClient | undefined;

export function getSupabaseAdmin(): SupabaseClient {
  if (!admin) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) {
      throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set");
    }
    // Keep only the origin: a pasted "…/rest/v1/" makes every query fail.
    admin = createClient(new URL(url).origin, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }
  return admin;
}

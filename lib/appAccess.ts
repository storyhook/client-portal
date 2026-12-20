import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// Whether this user may open /<client>/<app>. See the can_access_app
// function in supabase/migrations for the rules.
export async function canAccessApp(
  userId: string,
  client: string,
  app: string,
): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().rpc("can_access_app", {
    p_user_id: userId,
    p_client: client,
    p_app: app,
  });
  if (error) throw error;
  return data === true;
}

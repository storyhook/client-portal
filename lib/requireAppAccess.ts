import "server-only";
import { cache } from "react";
import { forbidden, redirect } from "next/navigation";
import { canAccessApp } from "@/lib/appAccess";
import { createSessionClient } from "@/lib/supabaseServer";

// Call in every sign-in app's layout.tsx and in each of its server actions and
// route handlers. proxy.ts also checks, but it can be bypassed by a matcher
// change, so the app must not rely on it alone.
export const requireAppAccess = cache(async (client: string, app: string) => {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/${client}/${app}`)}`);
  if (!(await canAccessApp(user.id, client, app))) forbidden();
  return user;
});

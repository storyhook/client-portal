import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Reads the logged-in user's session from the cookies the browser client
// writes. Uses the anon key, so it is subject to RLS like the browser.
export async function createSessionClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Components can't set cookies; the browser client
            // refreshes the session itself.
          }
        },
      },
    },
  );
}

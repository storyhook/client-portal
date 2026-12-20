import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabaseServer";
import { safeNextPath } from "@/lib/routing";

// Magic links from /login land here (PKCE flow): swap the code for a session
// cookie on the server, then continue to where the user was headed.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));

  if (code) {
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }

  const login = new URL("/login", request.url);
  login.searchParams.set("error", "That sign-in link is invalid or has expired.");
  if (next !== "/") login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}

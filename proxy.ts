import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { canAccessApp } from "@/lib/appAccess";
import { isLinkedApp, parseAppPath } from "@/lib/routing";

// Default-deny gate for /<client>/<app>/*: every app path that isn't a
// link-only app needs a signed-in user whose client has been granted the app.
// Apps also re-check in their own layout via requireAppAccess().
export async function proxy(request: NextRequest) {
  const parsed = parseAppPath(request.nextUrl.pathname);
  if (!parsed || isLinkedApp(parsed.client, parsed.app)) {
    return NextResponse.next();
  }

  // Standard Supabase SSR pattern: refresh the session cookies on the way through.
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }

  if (!(await canAccessApp(user.id, parsed.client, parsed.app))) {
    return NextResponse.rewrite(new URL("/no-access", request.url), { status: 403 });
  }

  return response;
}

export const config = {
  // Everything except build assets. Don't exclude paths with dots: an app's
  // route handler like /client/app/export.csv must still be gated.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

@AGENTS.md

# Client portal (app.swark.co)

URL layout: `/<client>/<app>`. `<client>` is `organizations.slug`, `<app>` is
`apps.slug` (unique within its client). Shared rules live in `lib/routing.ts`.

## Two kinds of app

**Link-only** (anyone with the URL): a separate Vercel project, proxied by a
rewrite. Add `"client/app": "https://<project>.vercel.app"` to `LINKED_APPS`
in `lib/routing.ts`; the app must build with base path `/<client>/<app>/`.

**Link-only, in this repo** (small apps): create `app/<client>/<app>/` and add
`"client/app"` to `PUBLIC_APPS` in `lib/routing.ts`. No sign-in gate, so the
app checks anything private itself (see `app/spelledwithak/dinner`).

**Sign-in** (magic link, client must be granted the app): lives in this repo.
1. In `/admin`, add the app under its client (creates the `apps` row), then
   grant it to the client on the org page.
2. Create `app/<client>/<app>/layout.tsx`:
   ```tsx
   import { requireAppAccess } from "@/lib/requireAppAccess";

   export default async function Layout({ children }: { children: React.ReactNode }) {
     await requireAppAccess("<client>", "<app>");
     return children;
   }
   ```
3. Call `await requireAppAccess("<client>", "<app>")` at the top of every
   server action and route handler in the app too. `proxy.ts` gates every
   non-link-only `/<client>/<app>` path, but the app must not rely on it alone.
4. Fetch private data on the server (server components, route handlers),
   never from the browser — a login page doesn't protect data the browser can
   fetch directly.

Access rule (`can_access_app` in `supabase/migrations`): a member of any org
granted the app, a super admin, or the admin who owns the app.

## Auth

- Magic link → `/auth/callback?next=…` exchanges the code server-side, then
  continues to `next` (same-site paths only, see `safeNextPath`).
- Admin invites → `/auth/accept` (implicit-flow tokens) → `/`.
- Supabase Auth redirect allow-list must include `https://app.swark.co/**`.

## Secrets

`SUPABASE_SECRET_KEY` bypasses RLS: only import `lib/supabaseAdmin.ts` from
server code. All admin queries on orgs/apps go through `scope()` in
`lib/adminScope.ts`.

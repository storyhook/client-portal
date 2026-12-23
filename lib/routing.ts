// URL layout: /<client>/<app>. Imported by next.config.ts and proxy.ts, so
// keep this file free of server-only or browser-only imports.

// Link-only apps: separate Vercel projects anyone with the URL can open,
// proxied here by rewrites. Each is built with base path /<client>/<app>/.
// To move one, change its origin; the public URL stays the same.
export const LINKED_APPS: Record<string, string> = {
  "rdbg/marketing-projects": "https://rdbg.vercel.app",
};

// Link-only apps that live in this repo (app/<client>/<app>). proxy.ts lets
// them through without sign-in, so they must protect anything private
// themselves.
export const PUBLIC_APPS = new Set<string>(["spelledwithak/dinner"]);

// Old URLs that must keep working.
export const LEGACY_REDIRECTS: Record<string, string> = {
  "/apps/rdbg": "/rdbg/marketing-projects",
};

// Top-level paths that belong to the portal, never a client. Mirrored by the
// organizations_slug_format check in the database.
export const RESERVED_TOP_LEVEL = new Set([
  "login",
  "admin",
  "auth",
  "api",
  "apps",
  "no-access",
  "_next",
]);

// "/rdbg/reports/x" → { client: "rdbg", app: "reports" }. Null for paths that
// aren't under a client app.
export function parseAppPath(pathname: string): { client: string; app: string } | null {
  const [client, app] = pathname.split("/").filter(Boolean);
  if (!client || !app || RESERVED_TOP_LEVEL.has(client)) return null;
  return { client, app };
}

export function isLinkedApp(client: string, app: string): boolean {
  return `${client}/${app}` in LINKED_APPS;
}

export function isPublicApp(client: string, app: string): boolean {
  return isLinkedApp(client, app) || PUBLIC_APPS.has(`${client}/${app}`);
}

// Only same-site paths, so ?next= can't send people to another domain.
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/";
  }
  return next;
}

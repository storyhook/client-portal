import type { NextConfig } from "next";

// Link-only client apps, served at /<client>/<app>. Each app is its own
// Vercel project built with base path /<client>/<app>/. To move an app,
// change its origin here; the public URL stays the same.
//
// Client slugs share the top level with the portal's own routes, so never
// use: login, admin, auth, api, apps, _next.
const LINKED_APPS: Record<string, string> = {
  "rdbg/marketing-projects": "https://rdbg.vercel.app",
};

// Old URLs that must keep working.
const LEGACY_REDIRECTS: Record<string, string> = {
  "/apps/rdbg": "/rdbg/marketing-projects",
};

const nextConfig: NextConfig = {
  async rewrites() {
    return Object.entries(LINKED_APPS).map(([path, origin]) => ({
      source: `/${path}/:rest*`,
      destination: `${origin}/:rest*`,
    }));
  },
  async redirects() {
    return Object.entries(LEGACY_REDIRECTS).map(([from, to]) => ({
      source: `${from}/:rest*`,
      destination: `${to}/:rest*`,
      permanent: false,
    }));
  },
};

export default nextConfig;

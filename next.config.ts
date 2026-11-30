import type { NextConfig } from "next";

// Link-only apps hosted as their own Vercel projects, served under the
// portal's domain at /apps/<slug>. Each app must be built with base path
// /apps/<slug>/. To move an app, change its origin here; the public URL stays.
const LINKED_APPS: Record<string, string> = {
  rdbg: "https://rdbg.vercel.app",
};

const nextConfig: NextConfig = {
  async rewrites() {
    return Object.entries(LINKED_APPS).map(([slug, origin]) => ({
      source: `/apps/${slug}/:path*`,
      destination: `${origin}/:path*`,
    }));
  },
};

export default nextConfig;

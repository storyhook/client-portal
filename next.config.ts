import type { NextConfig } from "next";
import { LEGACY_REDIRECTS, LINKED_APPS } from "./lib/routing";

const nextConfig: NextConfig = {
  experimental: {
    // Enables forbidden() for the admin area's and apps' 403 page.
    authInterrupts: true,
  },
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

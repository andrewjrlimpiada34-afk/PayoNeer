import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  // Keep verification builds separate from an already running local preview.
  distDir: process.env.PAYONEER_BUILD_DIR || ".next",
  devIndicators: false,
};

export default nextConfig;

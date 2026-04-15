import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Avoid incorrect monorepo root inference when multiple lockfiles exist.
    root: __dirname,
  },
};

export default nextConfig;

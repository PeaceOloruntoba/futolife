import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { agentUpgrade: "security" },
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
};

export default nextConfig;

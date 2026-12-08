import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `next dev` would otherwise rewrite AGENTS.md with its own template.
  agentRules: false,
};

export default nextConfig;

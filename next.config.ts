import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the dev server from writing extra instruction files into the repository.
  agentRules: false,
  // No floating dev badge on the page, so screenshots stay clean.
  devIndicators: false,
};

export default nextConfig;

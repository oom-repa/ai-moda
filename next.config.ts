import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Samostatný server pro Docker (záložní cesta mimo Vercel).
  output: "standalone",
  // Ilustrace ukázkových dat (lib/demo-data.ts, lib/shop.ts) – čtou se ze seed/ za běhu na kterékoli stránce.
  outputFileTracingIncludes: { "/": ["./seed/*"], "/**": ["./seed/*"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

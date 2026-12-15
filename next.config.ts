import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Samostatný server pro Docker (záložní cesta mimo Vercel).
  output: "standalone",
  // seed.sql čte za běhu tlačítko „Přegenerovat demo data“ (app/actions.ts → lib/demo-reset.ts).
  outputFileTracingIncludes: { "/*": ["./seed.sql"] },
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

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // E2E builds into its own folder so it never touches `next dev`'s state in `.next/dev` (D-719).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["soap", "bcryptjs", "pg"],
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

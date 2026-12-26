import type { NextConfig } from "next";

// A static site: `next build` writes plain files to out/, and any web host can serve them.
const nextConfig: NextConfig = {
  output: "export",
  // Only set while the site is served from a folder (the github.io address before the domain moves).
  basePath: process.env.PAGES_BASE_PATH || undefined,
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

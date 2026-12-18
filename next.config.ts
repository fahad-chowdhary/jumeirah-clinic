import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    // Images uploaded from the dashboard live in Vercel Blob (see src/server/media.ts).
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/content/**" }],
  },
  partialPrefetching: true,
  experimental: {
    // The site has two root layouts (app/[lang] and app/admin), so unmatched URLs need their own 404 page.
    globalNotFound: true,
  },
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

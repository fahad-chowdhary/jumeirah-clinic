import type { NextConfig } from "next";

/**
 * Security headers on every response.
 * - Framing: other sites cannot show these pages in a frame, so nobody can trick a signed-in
 *   admin into clicking hidden dashboard buttons (clickjacking). The site itself still can (the
 *   dashboard previews the brochure in a frame). CSP frame-ancestors is the modern rule;
 *   X-Frame-Options covers older browsers.
 * - The rest of the CSP only adds rules that cannot break the page (no plugins, no changing the
 *   base URL, forms post only to this site). A full script policy would need per-request nonces,
 *   which would stop the landing page being a prebuilt static page.
 */
const SECURITY_HEADERS = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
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

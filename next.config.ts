import type { NextConfig } from "next";

/**
 * Uploaded images are served by the backend at {NEXT_PUBLIC_API_URL}/uploads/...
 * (plan.md §5.4), so that host must be allowed for next/image.
 */
function uploadsPattern(): URL[] {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    throw new Error(
      "Missing environment variable NEXT_PUBLIC_API_URL. Copy .env.example to .env.local (or set it in Vercel).",
    );
  }
  return [new URL("/uploads/**", apiUrl)];
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The browser calls the API through the shop's own domain, so the login and cart cookies are
  // first-party; browsers block cookies from another site (plan.md Phase 2).
  rewrites: async () => [
    { source: "/api/v1/:path*", destination: `${process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "")}/api/v1/:path*` },
  ],
  images: {
    remotePatterns: uploadsPattern(),
    // The local API runs on localhost, which Next.js blocks for image optimisation
    // by default. Allow it in development only.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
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

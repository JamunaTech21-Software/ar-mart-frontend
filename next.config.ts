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

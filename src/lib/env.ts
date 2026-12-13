/**
 * Public environment configuration.
 *
 * NEXT_PUBLIC_* values are inlined at build time, so each one must be read with a
 * literal `process.env.NEXT_PUBLIC_...` expression (no dynamic lookup).
 */

function requireUrl(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env.local (or set it in Vercel).`,
    );
  }
  try {
    // Validate and normalise: no trailing slash.
    return new URL(value).toString().replace(/\/+$/, "");
  } catch {
    throw new Error(`Environment variable ${name} is not a valid URL: "${value}"`);
  }
}

export const env = {
  /** Backend base URL, e.g. http://localhost:4100 (API lives under /api/v1). */
  apiUrl: requireUrl("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
  /** Public storefront URL, used for canonical URLs and metadata. */
  siteUrl: requireUrl("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL),
} as const;

import type { Metadata } from "next";
import { en } from "@/i18n/en";

/** The logo on white, for pages without a photo of their own. */
const SHARE_IMAGE = { url: "/brand/share-image.jpg", width: 1200, height: 630, alt: en.site.name };

type PageSeo = {
  title: string;
  description: string;
  /** Canonical path, without filters or sorting. */
  path: string;
  /** Photo for the link preview on Facebook, WhatsApp and X. */
  image?: string | null;
  /** Use the title exactly as it is, without the shop name added. */
  absoluteTitle?: boolean;
};

/**
 * Title, description, canonical URL and link-preview tags of a public page.
 * Next.js does not merge `openGraph` from the layout, so every page needs the full set.
 */
export function pageMetadata({ title, description, path, image, absoluteTitle = false }: PageSeo): Metadata {
  const images = [image ? { url: image, alt: title } : SHARE_IMAGE];
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: en.site.name, locale: "en_US", title, description, url: path, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

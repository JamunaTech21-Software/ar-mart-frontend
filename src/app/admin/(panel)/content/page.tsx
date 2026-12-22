import type { Metadata } from "next";
import { Content } from "@/components/admin/content/Content";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.content.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Banners & content (PDF 20, AM-135). */
export default function ContentPage() {
  return <Content />;
}

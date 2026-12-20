import type { Metadata } from "next";
import { en } from "@/i18n/en";

/** The admin panel is for staff: no page of it belongs in a search engine. */
export const metadata: Metadata = {
  title: { default: en.admin.title, template: `%s · ${en.admin.title} · ${en.site.name}` },
  description: null,
  robots: { index: false, follow: false },
};

/** Admin pages have their own frame: no shop header, footer or tab bar, on the admin background (PDF 11–21). */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-sand">{children}</div>;
}

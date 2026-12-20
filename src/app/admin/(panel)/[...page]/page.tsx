import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminMessage } from "@/components/admin/AdminMessage";
import { adminNavItem } from "@/components/admin/nav";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";

/** One title for all: Next.js cannot make a title from the address for pages behind AdminGuard. */
export const metadata: Metadata = { title: en.admin.comingSoon.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/**
 * "Coming soon" for every page of the sidebar that is not built yet, and for the pages below it.
 * A real page, such as /admin/products, replaces this as soon as its folder exists.
 */
export default async function ComingSoonPage({ params }: { params: Promise<{ page: string[] }> }) {
  const item = adminNavItem([routes.admin, ...(await params).page].join("/"));
  if (!item) notFound();
  return <AdminMessage heading={item.label} {...en.admin.comingSoon} />;
}

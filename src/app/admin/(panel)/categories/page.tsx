import type { Metadata } from "next";
import { Categories } from "@/components/admin/categories/Categories";
import { en } from "@/i18n/en";

export const metadata: Metadata = { title: en.admin.categories.title };
/** AdminGuard shows the page only after checking the login, so it cannot be instant. */
export const instant = false;

/** Categories (PDF 17, AM-97). */
export default function CategoriesPage() {
  return <Categories />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { en } from "@/i18n/en";
import { UiKitPreview } from "./UiKitPreview";

/** Dev-only visual check of the UI kit against PDF 22–33. Not served in production. */
export const metadata: Metadata = { title: en.uiKit.title, robots: { index: false, follow: false } };

export default function UiKitPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiKitPreview />;
}

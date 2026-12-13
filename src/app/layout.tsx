import type { Metadata } from "next";
import { env } from "@/lib/env";
import { en } from "@/i18n/en";
import { fontVariables } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: {
    default: `${en.site.name} · ${en.site.tagline}`,
    template: `%s · ${en.site.name}`,
  },
  description: en.site.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}

import type { ReactNode } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumb, type Crumb } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { env } from "@/lib/env";

type PageFrameProps = {
  /** Trail after "Home"; the last one is this page. */
  crumbs: Crumb[];
  /** This page's path: adds BreadcrumbList structured data. Leave out for placeholders. */
  path?: string;
  children: ReactNode;
};

/** Breadcrumb and content of a store page (PDF 02, 03): white, but cream on phones as in PDF 10. */
export function PageFrame({ crumbs, path, children }: PageFrameProps) {
  const trail: Crumb[] = [{ label: en.shell.nav.home, href: routes.home }, ...crumbs];
  return (
    <div className="md:bg-white">
      {path ? <JsonLd data={breadcrumbData(trail, path)} /> : null}
      <div className="page-container pt-3.5 pb-10 md:pt-5 md:pb-14">
        <Breadcrumb items={trail} />
        <div className="mt-3.5 md:mt-[19px]">{children}</div>
      </div>
    </div>
  );
}

function breadcrumbData(trail: Crumb[], path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: new URL(c.href ?? path, env.siteUrl).toString(),
    })),
  };
}

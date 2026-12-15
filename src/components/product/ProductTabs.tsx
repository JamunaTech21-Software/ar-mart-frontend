"use client";

import { useState, type ReactNode } from "react";
import { Tabs } from "@/components/ui";
import { en } from "@/i18n/en";

export type ProductTab = { id: string; label: string; content: ReactNode };

/** Description, usage and reviews, with the rating summary always beside them (PDF 03). */
export function ProductTabs({ tabs, aside }: { tabs: ProductTab[]; aside: ReactNode }) {
  const [value, setValue] = useState(tabs[0].id);
  return (
    <section className="mt-8 rounded-card border border-border bg-white px-3.5 pb-3.5 md:px-6 md:pb-6">
      <Tabs tabs={tabs} value={value} onValueChange={setValue} label={en.productPage.tabsLabel} className="pt-1.5" />
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_427px] lg:gap-[30px]">
        <div className="min-w-0">
          {/* All texts are in the page, so search engines see them; only the chosen one shows. */}
          {tabs.map((tab) => (
            <div
              key={tab.id}
              role="tabpanel"
              id={`tabpanel-${tab.id}`}
              aria-labelledby={`tab-${tab.id}`}
              tabIndex={0}
              hidden={tab.id !== value}
              className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              {tab.content}
            </div>
          ))}
        </div>
        {aside}
      </div>
    </section>
  );
}

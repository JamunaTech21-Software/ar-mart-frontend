"use client";

import { useState } from "react";
import { en } from "@/i18n/en";
import { useAdminSession } from "@/lib/admin-session";
import { dhakaHour, formatDate } from "@/lib/format";

const t = en.admin.dashboard;

function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return t.greeting.morning;
  return hour >= 12 && hour < 17 ? t.greeting.afternoon : t.greeting.evening;
}

/** Greeting of the dashboard (PDF 12). Its cards and charts come in Phase 9. */
export function Dashboard() {
  const { admin } = useAdminSession();
  const [now] = useState(() => new Date());
  if (!admin) return null;

  return (
    <>
      <h1 className="font-sans text-24 font-bold text-ink">{t.hello(greeting(dhakaHour(now)), admin.name)}</h1>
      <p className="mt-0.5 text-14 text-muted">{t.today(formatDate(now.toISOString()))}</p>
      <p className="mt-6 rounded-card border border-border bg-white px-5 py-16 text-center text-15 text-muted">
        {t.comingSoon}
      </p>
    </>
  );
}

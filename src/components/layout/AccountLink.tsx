"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { useSession } from "@/lib/session";

const s = en.shell;

/**
 * Account link of the desktop header (PDF 29): "Login / Register", or the customer's name once signed in.
 * The text has one fixed width, so the search bar does not jump when the name appears.
 */
export function AccountLink({ icon }: { icon: ReactNode }) {
  const { customer } = useSession();
  const label = customer?.name ?? s.loginRegister;
  return (
    <Link href={customer ? routes.account : routes.login} title={customer?.name} className="group flex items-center gap-2.5">
      {icon}
      <span className="hidden w-[116px] flex-col leading-tight xl:flex">
        <span className="text-13 text-muted">{s.welcome}</span>
        <span className="truncate text-16 font-bold text-ink group-hover:text-primary">{label}</span>
      </span>
      <span className="sr-only xl:hidden">{customer ? `${en.account.title} (${label})` : label}</span>
    </Link>
  );
}

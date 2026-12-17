"use client";

import { useEffect, type ReactNode } from "react";
import { Alert, Button } from "@/components/ui";
import { signInPath } from "@/config/store";
import { en } from "@/i18n/en";
import { loadSession, useSession } from "@/lib/session";

/** Shows account pages to signed-in customers only; others go to the login page and come back after it. */
export function AccountGuard({ children }: { children: ReactNode }) {
  const { status } = useSession();

  useEffect(() => {
    if (status !== "guest") return;
    window.location.replace(signInPath(window.location.pathname + window.location.search));
  }, [status]);

  if (status === "customer") return children;
  if (status === "error") {
    return (
      <div className="page-container flex flex-col items-start gap-4 py-10">
        <Alert tone="error">{en.errors.network}</Alert>
        <Button variant="outline" onClick={() => void loadSession()}>
          {en.account.tryAgain}
        </Button>
      </div>
    );
  }
  return (
    <div className="md:bg-white">
      <p role="status" className="page-container min-h-[50dvh] py-10 text-15 text-muted">
        {en.home.loading}
      </p>
    </div>
  );
}

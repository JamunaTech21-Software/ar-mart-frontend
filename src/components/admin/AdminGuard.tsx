"use client";

import { useEffect, type ReactNode } from "react";
import { Alert, Button } from "@/components/ui";
import { adminSignInPath } from "@/config/store";
import { en } from "@/i18n/en";
import { loadAdminSession, useAdminSession } from "@/lib/admin-session";

/** Shows admin pages to signed-in staff only; others go to the staff login and come back after it. */
export function AdminGuard({ children }: { children: ReactNode }) {
  const { status } = useAdminSession();

  useEffect(() => {
    if (status !== "guest") return;
    window.location.replace(adminSignInPath(window.location.pathname + window.location.search));
  }, [status]);

  if (status === "staff") return children;
  return (
    <main className="page-container flex flex-col items-start gap-4 py-10">
      {status === "error" ? (
        <>
          <Alert tone="error">{en.errors.network}</Alert>
          <Button variant="outline" onClick={() => void loadAdminSession()}>
            {en.account.tryAgain}
          </Button>
        </>
      ) : (
        <p role="status" className="text-15 text-muted">
          {en.home.loading}
        </p>
      )}
    </main>
  );
}

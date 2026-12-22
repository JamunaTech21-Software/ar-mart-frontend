"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button, ButtonLink, Tabs } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { nextPath } from "@/lib/auth";
import { EmailForm } from "./EmailForm";
import { PhoneForm } from "./PhoneForm";
import { flashSuccess } from "@/lib/notice";

const t = en.auth;

type Mode = "login" | "register";

/**
 * Login and Register tabs with a code by SMS, or email and password instead (PDF 08).
 * The PDF's Google button is left out until Google sign-in is built (AM-48).
 * "Admin login" is not in the PDF: it was asked for, and has the look and the place of the Google button.
 */
export function SignInCard() {
  const [mode, setMode] = useState<Mode>("login");
  const [method, setMethod] = useState<"phone" | "email">("phone");

  function signedIn(isNew: boolean) {
    flashSuccess(isNew ? en.notices.registered : en.notices.signedIn);
    // A full page load, so nothing that was remembered for the guest is shown to the customer.
    window.location.replace(nextPath(window.location.search, window.location.origin));
  }

  const other = method === "phone" ? t.withEmail[mode] : t.withPhone[mode];

  return (
    <>
      <h1 className="sr-only">{t.title}</h1>
      <Tabs
        tabs={[
          { id: "login", label: t.login },
          { id: "register", label: t.register },
        ]}
        value={mode}
        onValueChange={(id) => setMode(id === "register" ? "register" : "login")}
        label={t.title}
        className="pt-1.5"
      />
      <div role="tabpanel" id={`tabpanel-${mode}`} aria-labelledby={`tab-${mode}`} className="mt-[22px]">
        {method === "phone" ? (
          <PhoneForm mode={mode} onSignedIn={signedIn} onNewNumber={() => setMode("register")} />
        ) : (
          <EmailForm mode={mode} onSignedIn={signedIn} />
        )}
        <p className="my-4 flex items-center gap-2.5 text-14 text-muted before:h-px before:flex-1 before:bg-border-strong after:h-px after:flex-1 after:bg-border-strong">
          {t.or}
        </p>
        <Button variant="outline" fullWidth onClick={() => setMethod(method === "phone" ? "email" : "phone")}>
          {other}
        </Button>
        {mode === "login" ? (
          <ButtonLink
            href={routes.adminLogin}
            variant="text"
            fullWidth
            iconStart={<ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />}
            className="mt-4 border border-border"
          >
            {t.adminLogin}
          </ButtonLink>
        ) : null}
      </div>
    </>
  );
}

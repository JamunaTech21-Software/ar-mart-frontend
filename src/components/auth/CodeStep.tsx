"use client";

import { useId } from "react";
import { en } from "@/i18n/en";
import { OtpInput } from "./OtpInput";

const t = en.auth;

type CodeStepProps = {
  code: string;
  onCodeChange: (code: string) => void;
  /** Where the code went: the number, or a part of it. */
  sentTo: string;
  error?: string;
  /** Seconds until "Send again" works. */
  seconds: number;
  busy: boolean;
  onResend: () => void;
};

/** The code boxes with "Code sent to … · Send again" under them (PDF 08). Customer and staff login use it. */
export function CodeStep({ code, onCodeChange, sentTo, error, seconds, busy, onResend }: CodeStepProps) {
  const hintId = useId();
  const waiting = seconds > 0;

  return (
    <div>
      <OtpInput value={code} onChange={onCodeChange} invalid={Boolean(error)} describedBy={hintId} />
      <div id={hintId} className="mt-1.5 text-14 leading-5 text-muted">
        {error ? (
          <p role="alert" className="text-error">
            {error}
          </p>
        ) : null}
        {t.codeSent(sentTo)} ·{" "}
        <button
          type="button"
          disabled={waiting || busy}
          onClick={onResend}
          className="relative font-medium text-primary before:absolute before:-inset-x-2 before:-inset-y-3 enabled:hover:underline disabled:cursor-not-allowed"
        >
          {waiting ? t.resendIn(seconds) : t.resend}
        </button>
      </div>
    </div>
  );
}

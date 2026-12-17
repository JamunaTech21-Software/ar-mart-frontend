"use client";

import { useId, useState } from "react";
import { en } from "@/i18n/en";
import { OTP_LENGTH } from "@/lib/auth";
import { cn } from "@/lib/cn";

type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
  /** Id of the text under the boxes. */
  describedBy?: string;
};

/**
 * The code boxes (PDF 08). One invisible input lies over the drawn boxes, so typing, deleting, pasting,
 * screen readers and the phone's "fill in code from SMS" all work as in a normal field.
 * The PDF draws 5 boxes but its text says 6 digits; the API uses 6.
 */
export function OtpInput({ value, onChange, invalid = false, describedBy }: OtpInputProps) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, OTP_LENGTH - 1);

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-15 font-semibold text-ink">
        {en.auth.code}
      </label>
      <div className="relative flex gap-2">
        {Array.from({ length: OTP_LENGTH }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={cn(
              "flex h-[46px] max-w-[52px] flex-1 items-center justify-center rounded-md border bg-white font-display text-20 font-bold text-ink",
              invalid ? "border-error" : focused && i === active ? "border-primary" : "border-border-strong",
            )}
          >
            {value[i]}
          </span>
        ))}
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          // 16px text stops iPhones from zooming in.
          className="absolute inset-0 w-full cursor-text text-16 opacity-0"
        />
      </div>
    </div>
  );
}

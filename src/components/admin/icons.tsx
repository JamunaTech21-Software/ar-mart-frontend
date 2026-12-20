import type { ReactNode } from "react";

/* Icons of the admin panel that lucide does not have, drawn in its style (PDF 12). */

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function ReportsIcon() {
  return (
    <Icon>
      <path d="M2 21h20M6 21v-7M11 21V4M16 21V10M20 21v-4" />
    </Icon>
  );
}

export function SettingsIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" />
    </Icon>
  );
}

export function JarIcon() {
  return (
    <Icon>
      <rect x="6" y="2" width="12" height="5" rx="1.5" />
      <path d="M7 7a3 3 0 0 0-2 3v9a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-9a3 3 0 0 0-2-3M5 12h14" />
    </Icon>
  );
}

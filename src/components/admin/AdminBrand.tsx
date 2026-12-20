import Image from "next/image";
import { en } from "@/i18n/en";
import { cn } from "@/lib/cn";
import logoMark from "../../../public/brand/logo-mark-192.png";

const t = en.admin;

/** Logo tile with "AR MART / ADMIN PANEL" on dark green. lg: sign-in pages (PDF 11), md: sidebar (PDF 12). */
export function AdminBrand({ size }: { size: "md" | "lg" }) {
  const large = size === "lg";
  return (
    <span className={cn("flex items-center", large ? "gap-3" : "gap-2.5")}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-white",
          large ? "size-14 rounded-xl" : "size-10 rounded-md",
        )}
      >
        <Image src={logoMark} alt="" style={{ width: "auto", height: large ? 46 : 34 }} priority />
      </span>
      <span className={cn("flex flex-col", large ? "gap-3.5" : "gap-3")}>
        <span className={cn("font-display leading-none font-bold text-white", large ? "text-22" : "text-18")}>
          {t.brand}
        </span>
        <span
          className={cn(
            "leading-none tracking-[0.14em] text-footer-text/70 uppercase",
            large ? "text-12" : "text-11",
          )}
        >
          {t.title}
        </span>
      </span>
    </span>
  );
}

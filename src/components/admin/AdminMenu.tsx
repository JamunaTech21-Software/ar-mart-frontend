"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { IconButton } from "@/components/ui";
import { en } from "@/i18n/en";
import type { AdminMe } from "@/lib/api/admin-types";
import { AdminSidebar } from "./AdminSidebar";

const t = en.admin.nav;

/** Hamburger that opens the admin menu from the left, on tablets and phones. */
export function AdminMenu({ admin }: { admin: AdminMe }) {
  const [openOn, setOpenOn] = useState<string | null>(null);
  const pathname = usePathname();

  return (
    <div className="lg:hidden">
      <IconButton
        label={t.open}
        icon={<Menu size={20} strokeWidth={2} aria-hidden="true" />}
        aria-haspopup="dialog"
        onClick={() => setOpenOn(pathname)}
      />
      {/* Following a link, or "Back", closes the menu. */}
      {openOn === pathname ? <MenuDialog admin={admin} onClose={() => setOpenOn(null)} /> : null}
    </div>
  );
}

function MenuDialog({ admin, onClose }: { admin: AdminMe; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
    document.body.style.overflow = "hidden";
    // The menu belongs to small screens: turning a tablet can make the fixed sidebar appear.
    const wide = window.matchMedia("(width >= 1024px)");
    wide.addEventListener("change", onClose);
    return () => {
      document.body.style.overflow = "";
      wide.removeEventListener("change", onClose);
    };
    // Runs once: the dialog opens when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={t.label}
      onClose={onClose}
      onClick={(e) => {
        // The backdrop, or a link: the page that is open already does not change the address.
        if (e.target === e.currentTarget || (e.target as Element).closest("a")) e.currentTarget.close();
      }}
      className="m-0 h-dvh max-h-none w-[280px] max-w-[calc(100vw-56px)] -translate-x-full overflow-y-auto overscroll-contain bg-forest transition-transform duration-200 backdrop:bg-overlay open:translate-x-0 motion-reduce:transition-none starting:open:-translate-x-full"
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={() => ref.current?.close()}
        className="absolute top-5 right-2 inline-flex size-control items-center justify-center rounded-md text-green-100 hover:text-white focus-visible:outline-2 focus-visible:outline-lime"
      >
        <X size={20} strokeWidth={2} aria-hidden="true" />
      </button>
      <AdminSidebar admin={admin} />
    </dialog>
  );
}

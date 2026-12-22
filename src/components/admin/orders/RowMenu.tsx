"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";

export type MenuItem = { id: string; label: string; icon: ReactNode; danger?: boolean; onSelect: () => void };

const GAP = 4;
const WIDTH = 184;

/**
 * The "…" menu of a table row (PDF 13 draws only the button). It lies above the page, so the rounded table
 * box does not cut it off, and it closes on a click elsewhere, Escape, scrolling or a new size of the window.
 */
export function RowMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ top: number; left: number; up: boolean } | null>(null);

  function open() {
    const box = button.current?.getBoundingClientRect();
    if (!box) return;
    const height = items.length * 40 + 8;
    const up = box.bottom + GAP + height > window.innerHeight && box.top - GAP - height > 0;
    setPlace({
      top: up ? box.top - GAP - height : box.bottom + GAP,
      left: Math.max(8, Math.min(box.right - WIDTH, window.innerWidth - WIDTH - 8)),
      up,
    });
    const popup = menu.current;
    popup?.showPopover();
    requestAnimationFrame(() => popup?.querySelector<HTMLElement>("[role=menuitem]")?.focus());
  }

  function close(focusButton: boolean) {
    menu.current?.hidePopover();
    if (focusButton) button.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const all = [...(menu.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = all.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (e.key === "ArrowDown") next = (i + 1) % all.length;
    else if (e.key === "ArrowUp") next = (i - 1 + all.length) % all.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = all.length - 1;
    else if (e.key === "Tab") close(false);
    if (next < 0) return;
    e.preventDefault();
    all[next]?.focus();
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={place !== null}
        aria-controls={id}
        onClick={() => (place ? close(false) : open())}
        className="relative inline-flex size-[34px] items-center justify-center rounded-md border border-border bg-white text-ink before:absolute before:-inset-[5px] hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <MoreHorizontal size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      <div
        ref={menu}
        id={id}
        role="menu"
        aria-label={label}
        popover="auto"
        onKeyDown={onKeyDown}
        onToggle={(e) => {
          if (e.newState === "open") {
            const shut = () => close(false);
            window.addEventListener("scroll", shut, { capture: true, once: true });
            window.addEventListener("resize", shut, { once: true });
          } else {
            setPlace(null);
            // Escape: back to the "…" button, not to the start of the page.
            if (menu.current?.contains(document.activeElement)) button.current?.focus();
          }
        }}
        style={place ? { top: place.top, left: place.left, width: WIDTH } : undefined}
        className="fixed m-0 rounded-md border border-border bg-white p-1 text-ink shadow-toast"
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => {
              close(true);
              item.onSelect();
            }}
            className={cn(
              "flex h-10 w-full items-center gap-2.5 rounded-sm px-3 text-left text-14 font-medium",
              "hover:bg-sand focus-visible:bg-sand focus-visible:outline-none",
              item.danger && "text-red",
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}

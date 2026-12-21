"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

/*
 * Dragging a row to another place among its siblings, with a mouse, a finger or a pen (AM-97).
 *
 * Each row that can move has data-sort="<id>"; the elements beside it with data-sort are its siblings, so a
 * sub-category stays inside its parent. While dragging, rows only shift with a transform: the page changes
 * after the drop. Near the top or bottom of the window the page scrolls along.
 */

type Drag = { id: number; siblings: number[]; from: number; to: number; dy: number; size: number };

const EDGE = 90;
const SCROLL_STEP = 9;

export function useSortable(onDrop: (id: number, to: number) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const drop = useRef(onDrop);
  useEffect(() => {
    drop.current = onDrop;
  });
  useEffect(() => () => stop.current?.(), []);

  /** For onPointerDown of the handle inside the row. */
  const start = useCallback((e: PointerEvent<HTMLElement>) => {
    const row = e.currentTarget.closest<HTMLElement>("[data-sort]");
    if (e.button !== 0 || !e.isPrimary || !row?.parentElement || stop.current) return;
    const handle = e.currentTarget;
    const rows = [...row.parentElement.children].filter((el): el is HTMLElement => "sort" in (el as HTMLElement).dataset);
    const siblings = rows.map((el) => Number(el.dataset.sort));
    const boxes = rows.map((el) => {
      const { top, height } = el.getBoundingClientRect();
      return { top: top + window.scrollY, height };
    });
    const from = rows.indexOf(row);
    const own = boxes[from];
    const last = boxes[boxes.length - 1];
    const startY = e.clientY + window.scrollY;
    let y = e.clientY;
    let to = from;
    let frame = 0;

    const update = () => {
      const lowest = last.top + last.height - own.top - own.height;
      const dy = Math.min(lowest, Math.max(boxes[0].top - own.top, y + window.scrollY - startY));
      const top = own.top + dy;
      const middle = (i: number) => boxes[i].top + boxes[i].height / 2;
      to = from;
      while (to < boxes.length - 1 && top + own.height > middle(to + 1)) to++;
      if (to === from) while (to > 0 && top < middle(to - 1)) to--;
      setDrag({ id: siblings[from], siblings, from, to, dy, size: own.height });
    };
    const scroll = () => {
      const step = y < EDGE ? -SCROLL_STEP : y > window.innerHeight - EDGE ? SCROLL_STEP : 0;
      if (step) {
        window.scrollBy(0, step);
        update();
      }
      frame = requestAnimationFrame(scroll);
    };
    const move = (ev: globalThis.PointerEvent) => {
      y = ev.clientY;
      update();
    };
    const end = () => {
      cancelAnimationFrame(frame);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", end);
      window.removeEventListener("keydown", key, true);
      document.body.style.userSelect = "";
      stop.current = null;
      setDrag(null);
    };
    const up = () => {
      end();
      if (to !== from) drop.current(siblings[from], to);
    };
    const key = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") end();
    };

    handle.setPointerCapture(e.pointerId);
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", end);
    window.addEventListener("keydown", key, true);
    document.body.style.userSelect = "none";
    stop.current = end;
    frame = requestAnimationFrame(scroll);
    update();
  }, []);

  /** Where a row is drawn during the drag. */
  function styleOf(id: number): CSSProperties | undefined {
    if (!drag) return undefined;
    const i = drag.siblings.indexOf(id);
    if (i < 0) return undefined;
    if (i === drag.from) return { transform: `translateY(${drag.dy}px)`, position: "relative", zIndex: 10 };
    const shift = i > drag.from && i <= drag.to ? -drag.size : i < drag.from && i >= drag.to ? drag.size : 0;
    return { transform: `translateY(${shift}px)`, transition: "transform 150ms" };
  }

  return { start, styleOf, draggedId: drag?.id ?? null };
}

"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

/*
 * Dragging a picture to another place among tiles of the same size that can fill several lines (AM-102).
 * lib/sortable.ts does the same for the rows of a table. Tiles have data-tile and stand side by side in one
 * element. While dragging they only move with a transform; the order changes after the drop.
 */

type Point = { x: number; y: number };
type Drag = { from: number; to: number; dx: number; dy: number; places: Point[] };

export function useSortableGrid(onDrop: (from: number, to: number) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const drop = useRef(onDrop);
  useEffect(() => {
    drop.current = onDrop;
  });
  useEffect(() => () => stop.current?.(), []);

  /** For onPointerDown inside a tile. */
  const start = useCallback((e: PointerEvent<HTMLElement>) => {
    const tile = e.currentTarget.closest<HTMLElement>("[data-tile]");
    if (e.button !== 0 || !e.isPrimary || !tile?.parentElement || stop.current) return;
    const handle = e.currentTarget;
    const tiles = [...tile.parentElement.querySelectorAll<HTMLElement>(":scope > [data-tile]")];
    const places = tiles.map((el) => ({ x: el.offsetLeft, y: el.offsetTop }));
    const from = tiles.indexOf(tile);
    const startAt = { x: e.pageX, y: e.pageY };
    let to = from;

    const move = (ev: globalThis.PointerEvent) => {
      const dx = ev.pageX - startAt.x;
      const dy = ev.pageY - startAt.y;
      const distance = (p: Point) => Math.hypot(p.x - places[from].x - dx, p.y - places[from].y - dy);
      to = places.reduce((best, p, i) => (distance(p) < distance(places[best]) ? i : best), from);
      setDrag({ from, to, dx, dy, places });
    };
    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", end);
      window.removeEventListener("keydown", key, true);
      stop.current = null;
      setDrag(null);
    };
    const up = () => {
      end();
      if (to !== from) drop.current(from, to);
    };
    const key = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") end();
    };

    handle.setPointerCapture(e.pointerId);
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", end);
    window.addEventListener("keydown", key, true);
    stop.current = end;
  }, []);

  /** Where a tile is drawn during the drag. */
  function styleOf(i: number): CSSProperties | undefined {
    if (!drag || !drag.places[i]) return undefined;
    const { from, to, dx, dy, places } = drag;
    if (i === from) return { transform: `translate(${dx}px, ${dy}px)`, zIndex: 10 };
    const place = i > from && i <= to ? i - 1 : i < from && i >= to ? i + 1 : i;
    const x = places[place].x - places[i].x;
    const y = places[place].y - places[i].y;
    return { transform: `translate(${x}px, ${y}px)`, transition: "transform 150ms" };
  }

  return { start, styleOf };
}

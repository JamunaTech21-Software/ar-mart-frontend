"use client";

import { useState, type KeyboardEvent } from "react";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { IconButton, TextInput, Toggle } from "@/components/ui";
import { en } from "@/i18n/en";
import type { AdminCategory } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { useSortable } from "@/lib/sortable";

const t = en.admin.categories;

/** Columns as measured in PDF 17. Phones have no room for "Parent" and "Products": they are under the name. */
const columns =
  "grid grid-cols-[40px_minmax(0,1fr)_52px_84px] items-center md:grid-cols-[55px_minmax(0,1fr)_86px_72px_28px_86px_87px]";

/** Id of the edit button, to put the focus back on it. */
export const editButtonId = (id: number) => `edit-category-${id}`;

type CategoryTableProps = {
  categories: AdminCategory[];
  /** The category whose menu switch is being saved. */
  busyId: number | null;
  /** The category in the form. */
  editingId: number | null;
  onMove: (category: AdminCategory, to: number) => void;
  onMenuChange: (category: AdminCategory, showInMenu: boolean) => void;
  onEdit: (category: AdminCategory) => void;
  onDelete: (category: AdminCategory) => void;
};

/**
 * The table of PDF 17: sub-categories are under their parent and move only there. The dots can be dragged, or
 * chosen with Tab and moved with the arrow keys.
 */
export function CategoryTable({ categories, busyId, editingId, onMove, onMenuChange, onEdit, onDelete }: CategoryTableProps) {
  const [search, setSearch] = useState("");
  const [moved, setMoved] = useState("");
  const wanted = search.trim().toLowerCase();
  const all = categories.flatMap((c) => [c, ...c.children]);
  const matches = (c: AdminCategory) => !wanted || `${c.nameBn}\n${c.nameEn}`.toLowerCase().includes(wanted);
  const levelOf = (c: AdminCategory) =>
    c.parentId === null ? categories : (categories.find((p) => p.id === c.parentId)?.children ?? []);

  function move(c: AdminCategory, to: number) {
    const level = levelOf(c);
    if (to < 0 || to >= level.length) return;
    onMove(c, to);
    setMoved(t.moved(c.nameEn, to + 1, level.length));
  }

  const { start, styleOf, draggedId } = useSortable((id, to) => {
    const c = all.find((o) => o.id === id);
    if (c) move(c, to);
  });

  function onKeyDown(e: KeyboardEvent, c: AdminCategory) {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    move(c, levelOf(c).findIndex((o) => o.id === c.id) + (e.key === "ArrowUp" ? -1 : 1));
  }

  const row = (c: AdminCategory, parent: AdminCategory | null) => (
    <div
      role="row"
      className={cn(columns, "min-h-[57px] border-b border-border", c.id === editingId ? "bg-green-50" : "bg-white")}
    >
      <div role="cell" className="flex justify-center md:justify-start md:pl-px">
        {/* While searching some places are hidden, so nothing can be moved. */}
        {wanted ? null : (
          <button
            type="button"
            aria-label={t.move(c.nameEn)}
            onPointerDown={start}
            onKeyDown={(e) => onKeyDown(e, c)}
            className={cn(
              "inline-flex h-11 w-9 touch-none items-center justify-center rounded-sm text-muted select-none hover:text-ink",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
              draggedId === null ? "cursor-grab" : "cursor-grabbing",
            )}
          >
            <GripVertical size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
      </div>
      <div role="cell" className="min-w-0 py-2 pr-2 text-14 leading-5 break-words">
        <span lang="bn" className="font-semibold text-ink">
          {c.nameBn}
        </span>{" "}
        <span className="text-muted">· {c.nameEn}</span>
        <span className="block text-13 text-muted md:hidden">
          {parent ? `${parent.nameEn} · ` : ""}
          {en.shell.productCount(c.productCount)}
        </span>
      </div>
      <div role="cell" className="min-w-0 py-2 text-14 leading-5 break-words text-muted max-md:hidden">
        {parent ? parent.nameEn : "—"}
      </div>
      <div role="cell" className="text-right font-display text-14 font-semibold text-ink max-md:hidden">
        {c.productCount}
      </div>
      <span role="presentation" className="max-md:hidden" />
      <div role="cell" className="flex">
        <Toggle
          checked={c.showInMenu}
          onCheckedChange={(on) => {
            if (busyId === null) onMenuChange(c, on);
          }}
          aria-busy={busyId === c.id}
          label={<span className="sr-only">{t.inMenu(c.nameEn)}</span>}
          className="relative before:absolute before:-inset-x-1 before:-inset-y-[11px]"
        />
      </div>
      <div role="cell" className="flex gap-1">
        <IconButton
          id={editButtonId(c.id)}
          size="sm"
          label={t.edit(c.nameEn)}
          icon={<Pencil size={14} strokeWidth={2} aria-hidden="true" />}
          onClick={() => onEdit(c)}
        />
        <IconButton
          size="sm"
          label={t.delete(c.nameEn)}
          icon={<Trash2 size={14} strokeWidth={2} aria-hidden="true" />}
          onClick={() => onDelete(c)}
        />
      </div>
    </div>
  );

  const block = (id: number) => ({
    "data-sort": id,
    style: styleOf(id),
    className: draggedId === id ? "shadow-toast" : undefined,
  });

  return (
    <section aria-label={t.title} className="overflow-hidden rounded-card border border-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5">
        <TextInput
          type="search"
          aria-label={t.search}
          placeholder={t.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          compact
          className="w-full md:w-[280px]"
        />
        <p className="flex items-center text-14 text-muted">
          {t.dragHint[0]}
          <GripVertical size={14} strokeWidth={1.5} role="img" aria-label={t.dots} className="mx-0.5" />
          {t.dragHint[1]}
        </p>
      </div>
      <p aria-live="polite" className="sr-only">
        {moved}
      </p>
      <div role="table" aria-label={t.title}>
        <div role="rowgroup">
          <div
            role="row"
            className={cn(
              columns,
              "h-[41px] border-y border-border bg-sand text-12 font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase",
            )}
          >
            <span role="columnheader">
              <span className="sr-only">{t.columns.move}</span>
            </span>
            <span role="columnheader">{t.columns.name}</span>
            <span role="columnheader" className="max-md:hidden">
              {t.columns.parent}
            </span>
            <span role="columnheader" className="text-right max-md:hidden">
              {t.columns.products}
            </span>
            <span role="presentation" className="max-md:hidden" />
            <span role="columnheader">
              <span className="max-md:sr-only">{t.columns.inMenu}</span>
              <span aria-hidden="true" className="md:hidden">
                {t.columns.inMenuShort}
              </span>
            </span>
            <span role="columnheader">
              <span className="sr-only">{t.columns.actions}</span>
            </span>
          </div>
        </div>
        <div role="presentation" className="-mb-px">
          {categories.map((c) => {
            const children = c.children.filter(matches);
            if (!matches(c) && children.length === 0) return null;
            return (
              <div key={c.id} role="rowgroup" {...block(c.id)}>
                {matches(c) ? row(c, null) : null}
                {children.map((child) => (
                  <div key={child.id} role="presentation" {...block(child.id)}>
                    {row(child, c)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      {!all.some(matches) ? (
        <p role="status" className="px-4 py-10 text-center text-14 text-muted">
          {wanted ? t.noMatch(search.trim()) : t.empty}
        </p>
      ) : null}
    </section>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Modal } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { AdminCategory } from "@/lib/api/admin-types";
import { showInShop } from "@/lib/show-in-shop";
import { CategoryForm } from "./CategoryForm";
import { CategoryTable, editButtonId } from "./CategoryTable";
import { showSuccess } from "@/lib/notice";

const t = en.admin.categories;
/** Several steps with the arrow keys are saved together. */
const SAVE_ORDER_AFTER_MS = 500;

/** Puts one item in another place of a list. */
function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Categories page (PDF 17, AM-97). Its order is the order of the shop's menu and of the home page tiles. */
export function Categories() {
  const [tree, setTree] = useState<AdminCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  /** The category whose form was closed. */
  const returnTo = useRef<number | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  /** New orders that are not sent yet, one for each level (parent id, or null for the top level). */
  const unsaved = useRef(new Map<number | null, number[]>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Orders are sent one after the other, so the last one wins. */
  const sending = useRef<Promise<void>>(Promise.resolve());

  const fetchTree = useCallback(async () => {
    try {
      setTree((await api.get<AdminCategory[]>("/admin/categories")).data);
      return null;
    } catch (err) {
      return adminErrorMessage(err);
    }
  }, []);

  const saveOrder = useCallback(() => {
    clearTimeout(timer.current);
    const levels = [...unsaved.current];
    unsaved.current.clear();
    if (levels.length > 0) {
      sending.current = sending.current.then(async () => {
        try {
          for (const [parentId, ids] of levels) await api.put("/admin/categories/order", { parentId, ids });
          showInShop();
          showSuccess(en.notices.admin.orderSaved);
        } catch (err) {
          setError(adminErrorMessage(err));
          await fetchTree();
        }
      });
    }
    return sending.current;
  }, [fetchTree]);

  const load = useCallback(async () => {
    await saveOrder();
    setError(await fetchTree());
  }, [saveOrder, fetchTree]);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // Somebody who leaves the page right after moving a category keeps the new order.
    return () => void saveOrder();
  }, [load, saveOrder]);

  function move(category: AdminCategory, to: number) {
    if (!tree) return;
    const reorder = (level: AdminCategory[]) => moveItem(level, level.findIndex((c) => c.id === category.id), to);
    const next =
      category.parentId === null
        ? reorder(tree)
        : tree.map((p) => (p.id === category.parentId ? { ...p, children: reorder(p.children) } : p));
    const level = category.parentId === null ? next : (next.find((p) => p.id === category.parentId)?.children ?? []);
    setTree(next);
    setError(null);
    unsaved.current.set(category.parentId, level.map((c) => c.id));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveOrder(), SAVE_ORDER_AFTER_MS);
  }

  async function setMenu(category: AdminCategory, showInMenu: boolean) {
    setBusyId(category.id);
    setError(null);
    try {
      await api.patch(`/admin/categories/${category.id}`, { showInMenu });
      const change = (c: AdminCategory): AdminCategory => ({
        ...c,
        showInMenu: c.id === category.id ? showInMenu : c.showInMenu,
        children: c.children.map(change),
      });
      setTree((now) => now && now.map(change));
      showInShop();
      showSuccess((showInMenu ? en.notices.admin.inMenu : en.notices.admin.notInMenu)(category.nameEn));
    } catch (err) {
      setError(adminErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function closeEdit(id: number) {
    returnTo.current = id;
    setEditing(null);
  }

  // Back to the row, which is far below the form on phones. Only once the new list is on the page: a category
  // with another parent gets a new row.
  useEffect(() => {
    if (editing || returnTo.current === null) return;
    const button = document.getElementById(editButtonId(returnTo.current));
    returnTo.current = null;
    button?.scrollIntoView({ block: "center" });
    button?.focus({ preventScroll: true });
  }, [editing]);

  async function saved(category: AdminCategory) {
    showInShop();
    showSuccess(en.notices.admin.categorySaved(category.nameEn));
    await load();
    if (editing) closeEdit(category.id);
  }

  return (
    <>
      <h1 className="font-sans text-24 font-bold text-ink">{t.title}</h1>
      <p className="mt-0.5 mb-5 text-14 text-muted">{t.text}</p>
      {error ? (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      ) : null}
      {tree ? (
        <div className="grid items-start gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
          <CategoryForm
            key={editing?.id ?? "new"}
            category={editing}
            parents={tree}
            onSaved={(c) => void saved(c)}
            onCancel={() => {
              if (editing) closeEdit(editing.id);
            }}
          />
          <CategoryTable
            categories={tree}
            busyId={busyId}
            editingId={editing?.id ?? null}
            onMove={move}
            onMenuChange={(c, on) => void setMenu(c, on)}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        </div>
      ) : error ? (
        <Button variant="outline" onClick={() => void load()}>
          {en.account.tryAgain}
        </Button>
      ) : (
        <p role="status" className="rounded-card border border-border bg-white px-5 py-16 text-center text-15 text-muted">
          {en.home.loading}
        </p>
      )}
      {deleting ? (
        <DeleteCategory
          category={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            if (editing?.id === deleting.id) setEditing(null);
            setDeleting(null);
            showInShop();
            showSuccess(en.notices.admin.categoryDeleted(deleting.nameEn));
            void load();
          }}
        />
      ) : null}
    </>
  );
}

type DeleteCategoryProps = { category: AdminCategory; onClose: () => void; onDeleted: () => void };

/** Only an empty category can be deleted; the others get the reason. */
function DeleteCategory({ category, onClose, onDeleted }: DeleteCategoryProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reason = category.isFixed
    ? t.remove.fixed
    : category.children.length > 0
      ? t.remove.hasChildren(category.children.length)
      : category.productCount > 0
        ? t.remove.hasProducts(category.productCount)
        : null;

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.delete(`/admin/categories/${category.id}`);
      onDeleted();
    } catch (err) {
      setError(adminErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={reason ? t.remove.notPossible(category.nameEn) : t.remove.title(category.nameEn)} onClose={onClose} busy={busy}>
      <p className="text-15 text-muted">{reason ?? t.remove.text}</p>
      {error ? (
        <Alert tone="error" className="mt-4">
          {error}
        </Alert>
      ) : null}
      <div className="mt-5 flex flex-wrap justify-end gap-2.5">
        {reason ? (
          <Button onClick={onClose}>{t.remove.ok}</Button>
        ) : (
          <>
            <Button variant="text" onClick={busy ? undefined : onClose}>
              {t.cancel}
            </Button>
            <Button variant="danger" onClick={() => void confirm()}>
              {busy ? t.saving : t.remove.confirm}
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Modal } from "@/components/ui";
import { en } from "@/i18n/en";
import { setLeaveQuestion } from "@/lib/leave-question";

const t = en.admin.leave;
const BACK = "back";
/** Marks the extra step in the browser history that catches "Back". */
const MARK = "amUnsaved";

const onExtraStep = () => Boolean((window.history.state as Record<string, unknown> | null)?.[MARK]);

/**
 * Asks before a page with unsaved changes is left (AM-102): links, "Back", and, with the browser's own
 * question, closing or reloading the tab.
 *
 * Next.js cannot stop "Back", so the first change adds a step for the same page to the history. "Back" then
 * only leaves that step, and the question appears. `release` takes the step away again: call it after saving,
 * before the address changes.
 */
export function useLeaveGuard(dirty: boolean): { question: ReactNode; release: () => Promise<void> } {
  const router = useRouter();
  const [target, setTarget] = useState<string | null>(null);
  const leaving = useRef(false);

  const release = useCallback(async () => {
    if (!onExtraStep()) return;
    leaving.current = true;
    await new Promise<void>((done) => {
      window.addEventListener("popstate", () => done(), { once: true });
      window.history.back();
    });
    leaving.current = false;
  }, []);

  useEffect(() => {
    if (!dirty) {
      // The changes were taken back by hand.
      void release();
      return;
    }
    const addStep = () => window.history.pushState({ [MARK]: true }, "");
    if (!onExtraStep()) addStep();

    const onPopState = () => {
      if (leaving.current) return;
      addStep();
      setTarget(BACK);
    };
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.isContentEditable || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if ((link.target && link.target !== "_self") || link.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      setTarget(link.href.slice(link.origin.length));
    };
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();

    setLeaveQuestion(setTarget);
    window.addEventListener("popstate", onPopState);
    // Before React sees the click.
    window.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      setLeaveQuestion(null);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [dirty, release]);

  async function leave() {
    if (target === BACK) {
      leaving.current = true;
      window.history.go(-2);
      return;
    }
    await release();
    if (target) router.push(target);
    setTarget(null);
  }

  const question = target ? (
    <Modal title={t.title} onClose={() => setTarget(null)}>
      <p className="text-15 text-ink">{t.text}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2.5">
        <Button variant="text" onClick={() => void leave()}>
          {t.leave}
        </Button>
        <Button onClick={() => setTarget(null)}>{t.stay}</Button>
      </div>
    </Modal>
  ) : null;

  return { question, release };
}

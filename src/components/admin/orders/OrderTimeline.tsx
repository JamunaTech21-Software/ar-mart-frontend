"use client";

import { useRef, useState, type FormEvent } from "react";
import { Banknote, Check, House, Package, Phone, PhoneCall, RotateCcw, StickyNote, Truck, X, type LucideIcon } from "lucide-react";
import { Timeline, type TimelineItem } from "@/components/order/Timeline";
import { Alert, Button, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { api } from "@/lib/api";
import { showSuccess } from "@/lib/notice";
import type { AdminOrderPage } from "@/lib/api/admin-types";
import { formatShortMoment } from "@/lib/format";
import { AdminCard } from "../AdminCard";

const t = en.admin.order.timeline;
type Step = AdminOrderPage["timeline"][number];
type Entry = AdminOrderPage["log"][number];

const stepIcons: Record<Step["step"], LucideIcon> = {
  PLACED: Check,
  CONFIRMED: Phone,
  PACKED: Package,
  SHIPPED: Truck,
  DELIVERED: House,
  CANCELLED: X,
  RETURNED: RotateCcw,
};
const entryIcons: Record<Entry["kind"], LucideIcon> = {
  NOTE: StickyNote,
  CALL: PhoneCall,
  REFUND: Banknote,
  REFUND_FAILED: Banknote,
  RESTOCK: Package,
  COURIER: Truck,
};

type OrderTimelineProps = {
  page: AdminOrderPage;
  onPage: (page: AdminOrderPage) => void;
  onLogCall: () => void;
  className?: string;
};

/** Timeline with time and staff name, the phone confirmation step and internal notes (PDF 14). */
export function OrderTimeline({ page, onPage, onLogCall, className }: OrderTimelineProps) {
  const pending = page.order.status === "PENDING";
  const items = page.timeline.map((s): TimelineItem => {
    const ended = s.step === "CANCELLED" ? "cancelled" : s.step === "RETURNED" ? "returned" : undefined;
    const item: TimelineItem = {
      key: s.step,
      state: s.state,
      icon: s.state === "DONE" && !ended ? Check : stepIcons[s.step],
      ended,
      title: stepTitle(s, pending),
      text: stepText(s),
    };
    if (s.step !== "CONFIRMED" || !pending) return item;
    return {
      ...item,
      text: calling(page.calls),
      extra: (
        <Button variant="outline" size="sm" onClick={onLogCall} iconStart={<PhoneCall size={15} strokeWidth={2} aria-hidden="true" />} className="mt-2">
          {t.logCall}
        </Button>
      ),
    };
  });

  return (
    <AdminCard title={t.title} className={className}>
      <div className="px-4 pt-5 pb-5 md:px-5">
        <Timeline items={items} />
        {page.log.length > 0 ? (
          <div className="mt-5 border-t border-border pt-4">
            <h3 className="mb-3 text-13 font-semibold tracking-[0.06em] text-muted uppercase">{t.internal}</h3>
            <ul className="flex flex-col gap-3">
              {page.log.map((entry) => (
                <LogEntry key={entry.id} entry={entry} />
              ))}
            </ul>
          </div>
        ) : null}
        <NoteForm orderNo={page.order.orderNo} onPage={onPage} />
      </div>
    </AdminCard>
  );
}

function stepTitle(s: Step, pending: boolean): string {
  if (s.step === "PLACED") return s.by?.type === "STAFF" ? t.steps.placedByStaff : t.steps.placed;
  if (s.step === "CONFIRMED" && pending) return t.steps.awaitingCall;
  return t.steps[s.step];
}

/** "10 Dec, 3:12 PM · by customer", or "—" for a step still to come. The reason of a cancel or return too, or the parcel of a shipped order. */
function stepText(s: Step): string {
  if (!s.at) return "—";
  const by = s.by ? (s.by.type === "STAFF" && s.by.name ? t.byName(s.by.name) : t.by[s.by.type]) : null;
  const line = [formatShortMoment(s.at), by].filter(Boolean).join(" · ");
  if (!s.note) return line;
  // Shipped: the parcel (courier, code, COD amount) rather than a reason.
  return `${line}\n${s.step === "SHIPPED" ? s.note : t.reason(s.note)}`;
}

function calling(calls: AdminOrderPage["calls"]): string {
  if (!calls.assignedTo) return t.notCalled(calls.planned);
  const last = calls.lastResult ? ` · ${en.admin.order.call.results[calls.lastResult].toLowerCase()}` : "";
  return `${t.assigned(calls.assignedTo.name, calls.attempts, calls.planned)}${last}`;
}

function LogEntry({ entry }: { entry: Entry }) {
  const Icon = entryIcons[entry.kind];
  const what =
    entry.kind === "CALL" && entry.callResult
      ? [t.kinds.CALL(en.admin.order.call.results[entry.callResult]), entry.text].filter(Boolean).join(" — ")
      : entry.kind === "NOTE"
        ? entry.text
        : [entry.kind === "CALL" ? t.kinds.CALL("—") : t.kinds[entry.kind](), entry.text].filter(Boolean).join(" — ");
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="inline-flex size-7 shrink-0 items-center justify-center rounded-pill bg-sand text-muted">
        <Icon size={14} strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1 wrap-break-word">
        <p className="text-14 whitespace-pre-line text-ink">{what}</p>
        <p className="text-13 text-muted">
          {entry.by?.name ?? t.system} · {formatShortMoment(entry.at)}
        </p>
      </div>
    </li>
  );
}

/** "Add an internal note (customers don't see this)" with "Add note" (PDF 14). */
function NoteForm({ orderNo, onPage }: { orderNo: string; onPage: (page: AdminOrderPage) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const note = text.trim();
    if (!note || sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<AdminOrderPage>(`/admin/orders/${encodeURIComponent(orderNo)}/notes`, { text: note });
      setText("");
      onPage(data);
      showSuccess(en.notices.admin.noteAdded);
    } catch (err) {
      setError(adminErrorMessage(err));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={busy} className="mt-5">
      <div className="flex gap-2.5">
        <TextInput
          compact
          aria-label={t.notePlaceholder}
          placeholder={t.notePlaceholder}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="outline" size="sm" className="h-[38px]">
          {busy ? t.adding : t.addNote}
        </Button>
      </div>
      {error ? (
        <Alert tone="error" className="mt-3">
          {error}
        </Alert>
      ) : null}
    </form>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Alert, Button, IconButton, Modal, ProductBadge, Toggle } from "@/components/ui";
import { en } from "@/i18n/en";
import { showSuccess } from "@/lib/notice";
import { adminErrorMessage, loadAdminSession, useAdminSession } from "@/lib/admin-session";
import { api } from "@/lib/api";
import type { Staff, StaffPasswordLink } from "@/lib/api/admin-types";
import { cn } from "@/lib/cn";
import { formatMoment } from "@/lib/format";
import { AdminCard, adminTable as table } from "../AdminCard";
import { AdminMessage } from "../AdminMessage";
import { PasswordLink } from "./PasswordLink";
import { StaffForm } from "./StaffForm";

const t = en.admin.staff;

type Dialog =
  | { kind: "form"; staff: Staff | null }
  | { kind: "off"; staff: Staff }
  | { kind: "link"; name: string; link: StaffPasswordLink };

/**
 * Settings › Staff & roles (AM-93). The PDF shows only the name of the tab; the list follows the delivery
 * zones table of PDF 21. Phones show a block for each person.
 */
export function StaffAccounts() {
  const { admin } = useAdminSession();
  if (!admin) return null;
  return admin.permissions.includes("staff") ? <StaffList /> : <AdminMessage nested {...en.admin.noAccess} />;
}

function StaffList() {
  const [staff, setStaff] = useState<Staff[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  /** The person whose switch or link is being changed. */
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<Staff[]>("/admin/staff");
      setStaff(data);
      setError(null);
    } catch (err) {
      setError(adminErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    // The state changes only after the answer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  /** Puts a changed or a new person into the list. */
  function saved(next: Staff) {
    setStaff((now) => {
      if (!now) return now;
      return now.some((s) => s.id === next.id) ? now.map((s) => (s.id === next.id ? next : s)) : [...now, next];
    });
    // The own name, role or access changed: the menu, the top bar and this page follow.
    if (next.isYou) void loadAdminSession();
  }

  async function setActive(person: Staff, isActive: boolean) {
    const { data } = await api.patch<Staff>(`/admin/staff/${person.id}`, { isActive });
    saved(data);
    showSuccess((isActive ? en.notices.admin.staffOn : en.notices.admin.staffOff)(data.name));
  }

  async function run(person: Staff, action: () => Promise<void>) {
    if (busyId !== null) return;
    setBusyId(person.id);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(adminErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const newLink = (person: Staff) =>
    run(person, async () => {
      const { data } = await api.post<StaffPasswordLink>(`/admin/staff/${person.id}/password-link`);
      setDialog({ kind: "link", name: person.name, link: data });
    });

  function toggle(person: Staff, isActive: boolean) {
    if (isActive) void run(person, () => setActive(person, true));
    else setDialog({ kind: "off", staff: person });
  }

  const parts = (person: Staff) => ({
    name: (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 font-semibold break-words text-ink">{person.name}</span>
        {person.isYou ? <ProductBadge kind="default" label={t.you} /> : null}
      </span>
    ),
    lastLogin: person.hasPassword ? (
      person.lastLoginAt ? (
        formatMoment(person.lastLoginAt)
      ) : (
        t.never
      )
    ) : (
      <span className="flex flex-wrap items-center gap-x-3">
        {t.invited}
        {person.isActive ? (
          <button
            type="button"
            aria-label={t.newLinkFor(person.name)}
            onClick={() => void newLink(person)}
            className="relative font-medium text-primary before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline"
          >
            {t.newLink}
          </button>
        ) : null}
      </span>
    ),
    active: (
      <Toggle
        checked={person.isActive}
        onCheckedChange={(on) => toggle(person, on)}
        disabled={busyId === person.id}
        label={<span className="sr-only">{t.activeFor(person.name)}</span>}
        // 44px touch target around the 22px switch.
        className="relative before:absolute before:-inset-x-1 before:-inset-y-[11px]"
      />
    ),
    edit: (
      <IconButton
        size="sm"
        label={t.edit(person.name)}
        icon={<Pencil size={14} strokeWidth={2} aria-hidden="true" />}
        onClick={() => setDialog({ kind: "form", staff: person })}
      />
    ),
  });

  return (
    <>
      <AdminCard
        title={t.title}
        action={
          staff ? (
            <Button
              variant="outline"
              size="sm"
              iconStart={<Plus size={16} strokeWidth={2} aria-hidden="true" />}
              onClick={() => setDialog({ kind: "form", staff: null })}
            >
              {t.add}
            </Button>
          ) : null
        }
      >
        {error ? (
          <div className="flex flex-col items-start gap-3 p-4 md:px-5">
            <Alert tone="error" className="w-full">
              {error}
            </Alert>
            {staff ? null : (
              <Button variant="outline" onClick={() => void load()}>
                {en.account.tryAgain}
              </Button>
            )}
          </div>
        ) : null}
        {staff ? (
          <>
            <table className={cn(table.table, "max-md:hidden")}>
              <thead className={table.head}>
                <tr>
                  {[t.columns.name, t.columns.email, t.columns.role, t.columns.lastLogin, t.columns.active].map((c) => (
                    <th key={c} scope="col" className={table.th}>
                      {c}
                    </th>
                  ))}
                  <th scope="col" className={table.th}>
                    <span className="sr-only">{t.columns.edit}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {staff.map((person) => {
                  const p = parts(person);
                  return (
                    <tr key={person.id} className={table.row}>
                      <td className={table.td}>{p.name}</td>
                      <td className={cn(table.td, "break-all text-muted")}>{person.email}</td>
                      <td className={cn(table.td, "whitespace-nowrap")}>{en.admin.roles[person.role]}</td>
                      <td className={cn(table.td, "whitespace-nowrap")}>{p.lastLogin}</td>
                      <td className={table.td}>{p.active}</td>
                      <td className={cn(table.td, "w-0")}>{p.edit}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <ul className="md:hidden">
              {staff.map((person) => {
                const p = parts(person);
                return (
                  <li key={person.id} className="flex items-start gap-3 border-b border-border p-4 text-14 last:border-b-0">
                    <div className="min-w-0 flex-1">
                      {p.name}
                      <p className="break-all text-muted">{person.email}</p>
                      <p className="mt-1">{en.admin.roles[person.role]}</p>
                      <div className="mt-1 flex flex-wrap gap-x-1.5 text-muted">
                        <span>{t.columns.lastLogin}:</span>
                        {p.lastLogin}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      {p.active}
                      {p.edit}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : error ? null : (
          <p role="status" className="px-5 py-10 text-center text-14 text-muted">
            {en.home.loading}
          </p>
        )}
      </AdminCard>

      {dialog?.kind === "form" ? (
        <StaffForm
          staff={dialog.staff}
          onClose={() => setDialog(null)}
          onSaved={(next) => {
            saved(next);
            showSuccess(en.notices.admin.staffSaved(next.name));
            setDialog(null);
          }}
          onLink={(name, link, created) => {
            if (created) saved(created);
            setDialog({ kind: "link", name, link });
          }}
        />
      ) : null}
      {dialog?.kind === "off" ? (
        <SwitchOff
          person={dialog.staff}
          onClose={() => setDialog(null)}
          onConfirm={() => setActive(dialog.staff, false)}
        />
      ) : null}
      {dialog?.kind === "link" ? (
        <PasswordLink name={dialog.name} link={dialog.link} onClose={() => setDialog(null)} />
      ) : null}
    </>
  );
}

type SwitchOffProps = { person: Staff; onClose: () => void; onConfirm: () => Promise<void> };

function SwitchOff({ person, onClose, onConfirm }: SwitchOffProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      // "This is the only owner who can sign in": the text of the API is written for people.
      setError(adminErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={t.off.title(person.name)} onClose={onClose} busy={busy}>
      <p className="text-15 text-muted">{person.isYou ? t.off.textYou : t.off.text}</p>
      {error ? (
        <Alert tone="error" className="mt-4">
          {error}
        </Alert>
      ) : null}
      <div className="mt-5 flex flex-wrap justify-end gap-2.5">
        <Button variant="text" onClick={busy ? undefined : onClose}>
          {t.cancel}
        </Button>
        <Button variant="danger" onClick={() => void confirm()}>
          {busy ? t.saving : t.off.confirm}
        </Button>
      </div>
    </Modal>
  );
}

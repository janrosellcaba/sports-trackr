"use client";

import { useMemo, useState, useTransition } from "react";
import { ChevronRight, Search, Shield } from "lucide-react";
import {
  deleteUserAsAdmin,
  listAdminUsers,
  type AdminUserRow,
} from "@/app/actions/admin";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/calculations";
import { confirmsUsername } from "@/lib/auth-logic";
import { DANGER_BTN, INPUT_CLS, LABEL_CLS } from "@/lib/ui";

function formatDay(value: string | null): string {
  return value ? formatDisplayDate(value) : "—";
}

export function AdminPanel({
  currentUserId,
  asRow = false,
}: {
  currentUserId: string;
  asRow?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [pendingDelete, setPendingDelete] = useState<AdminUserRow | null>(null);
  const [confirmName, setConfirmName] = useState("");
  const [loaded, setLoaded] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => row.username.toLowerCase().includes(needle));
  }, [query, rows]);

  function load() {
    setError(null);
    startTransition(async () => {
      try {
        setRows(await listAdminUsers());
        setLoaded(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load users.");
      }
    });
  }

  function close() {
    setOpen(false);
    setPendingDelete(null);
    setConfirmName("");
    setQuery("");
    setError(null);
  }

  const trigger = asRow ? (
    <button
      type="button"
      onClick={() => {
        setOpen(true);
        load();
      }}
      className="flex min-h-14 w-full items-center gap-3 border-t border-line px-4 py-3 text-left transition-colors duration-150 hover:bg-chip/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand-text">
        <Shield className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-ink">Admin</span>
        <span className="block text-xs text-muted">Users · activity · delete</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
    </button>
  ) : (
    <button
      type="button"
      onClick={() => {
        setOpen(true);
        load();
      }}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-muted transition-colors duration-150 hover:bg-chip hover:text-ink"
    >
      <Shield className="h-4 w-4" aria-hidden="true" />
      Admin
    </button>
  );

  return (
    <>
      {trigger}

      {open ? (
        <BottomSheet title="Admin" onClose={close}>
          {pendingDelete ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">
                Permanently delete{" "}
                <span className="font-semibold text-ink">{pendingDelete.username}</span>{" "}
                and every gym, sport, and supplement log. Type the username to
                confirm.
              </p>
              <label className="block">
                <span className="sr-only">Type username to confirm</span>
                <input
                  value={confirmName}
                  onChange={(event) => setConfirmName(event.target.value)}
                  placeholder={pendingDelete.username}
                  className={INPUT_CLS}
                  autoComplete="off"
                />
              </label>
              {error ? (
                <p role="alert" className="text-sm font-medium text-danger">
                  {error}
                </p>
              ) : null}
              <button
                type="button"
                disabled={
                  pending ||
                  !confirmsUsername(pendingDelete.username, confirmName)
                }
                className="w-full rounded-2xl border-2 border-danger/30 bg-danger-soft py-4 text-lg font-bold text-danger transition-all duration-150 hover:brightness-110 disabled:opacity-60"
                onClick={() => {
                  const target = pendingDelete;
                  startTransition(async () => {
                    const result = await deleteUserAsAdmin(target.id, confirmName);
                    if (result.error) {
                      setError(result.error);
                      return;
                    }
                    setRows((current) => current.filter((row) => row.id !== target.id));
                    setPendingDelete(null);
                    setConfirmName("");
                    setError(null);
                  });
                }}
              >
                {pending ? "Deleting…" : "Delete account"}
              </button>
              <button
                type="button"
                disabled={pending}
                className="min-h-11 w-full rounded-xl py-2 text-sm font-bold text-muted transition-all duration-150 hover:bg-chip hover:text-ink"
                onClick={() => {
                  setPendingDelete(null);
                  setConfirmName("");
                  setError(null);
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-line bg-chip/40 px-4 py-3">
                <p className={LABEL_CLS}>Registered</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-ink">
                  {pending && !loaded ? "…" : rows.length}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Tap a user for activity. Delete is permanent.
                </p>
              </div>

              <label className="relative block">
                <span className="sr-only">Search users</span>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search username"
                  className={`${INPUT_CLS} pl-10`}
                />
              </label>

              {error ? (
                <p role="alert" className="text-sm font-medium text-danger">
                  {error}
                </p>
              ) : null}

              {pending && !loaded ? (
                <ul className="space-y-2" aria-busy="true" aria-label="Loading users">
                  {[0, 1, 2].map((item) => (
                    <li
                      key={item}
                      className="h-24 animate-pulse rounded-2xl border border-line bg-chip/50"
                    />
                  ))}
                </ul>
              ) : filtered.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
                  {rows.length === 0 ? "No users yet." : "No matches."}
                </p>
              ) : (
                <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
                  {filtered.map((row) => (
                    <li key={row.id} className="bg-paper/40 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-base font-bold text-ink">
                            {row.username}
                            {row.id === currentUserId ? (
                              <span className="ml-2 rounded-md bg-brand/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-brand-text uppercase">
                                you
                              </span>
                            ) : null}
                          </p>
                          <p className={LABEL_CLS}>
                            Joined {formatDisplayDateTime(row.createdAt)}
                          </p>
                        </div>
                        {row.id === currentUserId ? null : (
                          <button
                            type="button"
                            disabled={pending}
                            className={DANGER_BTN}
                          onClick={() => {
                            setError(null);
                            setConfirmName("");
                            setPendingDelete(row);
                          }}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-2">
                        <Stat label="Gym days" value={row.gymDays} />
                        <Stat label="Sports" value={row.sports} />
                        <Stat label="Supplements" value={row.supplements} />
                        <Stat label="Devices" value={row.sessions} />
                      </dl>
                      <p className="mt-2 text-xs leading-relaxed text-muted">
                        Last gym {formatDay(row.lastGymDate)}
                        {" · "}
                        sport {formatDay(row.lastSportDate)}
                        {" · "}
                        supplement {formatDay(row.lastSupplementDate)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </BottomSheet>
      ) : null}
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-chip/60 px-3 py-2">
      <dt className="text-[10px] font-semibold tracking-[0.16em] text-muted uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-bold tabular-nums text-ink">{value}</dd>
    </div>
  );
}

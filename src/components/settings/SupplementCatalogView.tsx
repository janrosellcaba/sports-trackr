"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createCustomSupplement,
  deleteCustomSupplement,
  moveCustomSupplement,
  updateCustomSupplement,
} from "@/app/actions/catalog";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { useLatestProps } from "@/lib/use-latest-props";
import {
  AMOUNT_KINDS,
  COFFEE_SIZES,
  amountKindLabel,
  type AmountKind,
} from "@/lib/supplements";
import {
  CARD_CLS,
  DANGER_BTN,
  GHOST_BTN,
  INPUT_CLS,
  PRIMARY_BTN,
  SELECT_CLS,
  chipClass,
} from "@/lib/ui";
import type { CustomSupplementPayload } from "@/types/trackr";

export function SupplementCatalogView({
  initial,
}: {
  initial: CustomSupplementPayload[];
}) {
  const router = useRouter();
  const [rows, setRows] = useLatestProps(initial);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CustomSupplementPayload | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CustomSupplementPayload | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function commit(next: CustomSupplementPayload[]) {
    setRows(next);
    router.refresh();
  }

  return (
    <section className={`${CARD_CLS} space-y-3 p-4`}>
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setSheetOpen(true);
          }}
          className={`${GHOST_BTN} text-brand-text`}
        >
          Add
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
      {rows.length === 0 ? (
        <p className="text-sm text-muted">None yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-ink">
                  {item.name}
                </span>
                <span className="block truncate text-xs text-muted">
                  {amountKindLabel(item.amountKind)}
                  {item.defaultDose ? ` · default ${item.defaultDose}` : ""}
                </span>
              </span>
              <span className="flex flex-wrap justify-end gap-1">
                <button
                  type="button"
                  disabled={pendingId != null || index === 0}
                  className={GHOST_BTN}
                  onClick={() => {
                    setError(null);
                    setPendingId(item.id);
                    startTransition(async () => {
                      try {
                        commit(await moveCustomSupplement(item.id, "up"));
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Could not move.");
                      } finally {
                        setPendingId(null);
                      }
                    });
                  }}
                >
                  Up
                </button>
                <button
                  type="button"
                  disabled={pendingId != null || index === rows.length - 1}
                  className={GHOST_BTN}
                  onClick={() => {
                    setError(null);
                    setPendingId(item.id);
                    startTransition(async () => {
                      try {
                        commit(await moveCustomSupplement(item.id, "down"));
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Could not move.");
                      } finally {
                        setPendingId(null);
                      }
                    });
                  }}
                >
                  Down
                </button>
                <button
                  type="button"
                  className={GHOST_BTN}
                  onClick={() => {
                    setEditing(item);
                    setSheetOpen(true);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className={DANGER_BTN}
                  onClick={() => setPendingDelete(item)}
                >
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {sheetOpen ? (
        <SupplementSheet
          initial={editing}
          onClose={() => setSheetOpen(false)}
          onSave={(row) => {
            commit(
              sortSupplements(
                rows.some((item) => item.id === row.id)
                  ? rows.map((item) => (item.id === row.id ? row : item))
                  : [...rows, row],
              ),
            );
            setSheetOpen(false);
          }}
        />
      ) : null}

      {pendingDelete ? (
        <ConfirmSheet
          title={`Delete ${pendingDelete.name}?`}
          body="Removes it from Home. Past logs stay."
          confirmLabel="Delete supplement"
          pending={pendingId === pendingDelete.id}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => {
            const target = pendingDelete;
            setError(null);
            setPendingId(target.id);
            startTransition(async () => {
              try {
                await deleteCustomSupplement(target.id);
                commit(rows.filter((row) => row.id !== target.id));
                setPendingDelete(null);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not delete.");
                setPendingDelete(null);
              } finally {
                setPendingId(null);
              }
            });
          }}
        />
      ) : null}
    </section>
  );
}

function SupplementSheet({
  initial,
  onClose,
  onSave,
}: {
  initial: CustomSupplementPayload | null;
  onClose: () => void;
  onSave: (row: CustomSupplementPayload) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [amountKind, setAmountKind] = useState<AmountKind>(
    initial?.amountKind ?? "text",
  );
  const [defaultDose, setDefaultDose] = useState(initial?.defaultDose ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <BottomSheet
      title={initial ? "Edit supplement" : "Add supplement"}
      onClose={onClose}
    >
      <label className="mb-3 block">
        <span className="mb-1 block text-sm font-semibold text-ink">Name</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Magnesium"
          className={INPUT_CLS}
        />
      </label>
      <label className="mb-3 block">
        <span className="mb-1 block text-sm font-semibold text-ink">Dose type</span>
        <select
          value={amountKind}
          onChange={(event) => {
            const next = event.target.value as AmountKind;
            setAmountKind(next);
            if (next === "size" && !COFFEE_SIZES.includes(defaultDose as (typeof COFFEE_SIZES)[number])) {
              setDefaultDose("Medium");
            }
          }}
          className={SELECT_CLS}
        >
          {AMOUNT_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {amountKindLabel(kind)}
            </option>
          ))}
        </select>
      </label>

      {amountKind === "size" ? (
        <div className="mb-4">
          <p className="mb-2 text-sm font-semibold text-ink">Default size</p>
          <div className="grid grid-cols-2 gap-2">
            {COFFEE_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setDefaultDose(size)}
                className={chipClass(defaultDose === size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <label className="mb-4 block">
          <span className="mb-1 block text-sm font-semibold text-ink">
            Default dose (optional)
          </span>
          <input
            value={defaultDose}
            onChange={(event) => setDefaultDose(event.target.value)}
            placeholder={
              amountKind === "grams" ? "5" : amountKind === "ml" ? "250" : "1 scoop"
            }
            className={INPUT_CLS}
          />
        </label>
      )}

      {error ? (
        <p role="alert" className="mb-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        disabled={pending}
        className={`${PRIMARY_BTN} w-full bg-brand hover:bg-brand-dark`}
        onClick={() => {
          startTransition(async () => {
            try {
              const payload = { name, defaultDose, amountKind };
              const row = initial
                ? await updateCustomSupplement({ id: initial.id, ...payload })
                : await createCustomSupplement(payload);
              onSave(row);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not save.");
            }
          });
        }}
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </BottomSheet>
  );
}

function sortSupplements(rows: CustomSupplementPayload[]): CustomSupplementPayload[] {
  return [...rows].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

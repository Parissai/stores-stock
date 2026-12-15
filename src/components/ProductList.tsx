"use client";

import { useRef, useState, useTransition } from "react";
import { softDeleteManyAction } from "@/app/actions";
import { displayName } from "@/lib/products";
import {
  MAX_BATCH,
  isSelectable,
  selectAll,
  summariseDelete,
  toggleId,
  visibleSelection,
} from "@/lib/selection";
import type { Product } from "@/lib/stores/schemas";
import { ProductCard } from "./ProductCard";

export function ProductList({ products }: { products: Product[] }) {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  // Derived on every render, so ids that were filtered out or deleted can never be acted on.
  const chosen = visibleSelection(products, selected);
  const count = chosen.length;
  const selectableCount = products.filter(isSelectable).length;
  const allSelected = count > 0 && count === Math.min(selectableCount, MAX_BATCH);

  function toggle(id: number) {
    setNotice(null);
    setSelected(toggleId(new Set(chosen.map((p) => p.id)), id));
  }

  function openDialog() {
    setError(null);
    dialog.current?.showModal();
  }

  function confirmDelete() {
    const ids = chosen.map((p) => p.id);
    setError(null);
    startTransition(async () => {
      const result = await softDeleteManyAction(ids);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      dialog.current?.close();
      setSelected(new Set());
      setNotice(summariseDelete(result.deleted, result.requested));
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <p className="text-neutral-500">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>
        {selectableCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setSelected(allSelected ? new Set() : selectAll(products));
            }}
            className="text-blue-700 hover:underline dark:text-blue-400"
          >
            {allSelected
              ? "Clear selection"
              : selectableCount > MAX_BATCH
                ? `Select first ${MAX_BATCH}`
                : "Select all"}
          </button>
        )}
      </div>

      <div role="status" aria-live="polite">
        {notice && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-900 dark:bg-green-950 dark:text-green-100">
            {notice}
          </p>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            selection={
              isSelectable(p)
                ? {
                    selected: selected.has(p.id),
                    disabled: !selected.has(p.id) && count >= MAX_BATCH,
                    onToggle: () => toggle(p.id),
                  }
                : undefined
            }
          />
        ))}
      </ul>

      {count > 0 && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
        >
          <p className="text-sm font-medium">
            {count} selected{count >= MAX_BATCH ? " (maximum)" : ""}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="rounded-lg px-3 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={openDialog}
              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Delete selected
            </button>
          </div>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="bulk-delete-title"
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl bg-white p-6 text-neutral-900 backdrop:bg-black/50 dark:bg-neutral-900 dark:text-neutral-100"
      >
        <div className="space-y-4">
          <h2 id="bulk-delete-title" className="text-lg font-semibold">
            Delete {count} {count === 1 ? "product" : "products"}?
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            They will be marked inactive, not removed, and you can restore them later.
          </p>
          <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-5 text-sm">
            {chosen.map((p) => (
              <li key={p.id} className="break-words">
                {displayName(p)}
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              disabled={pending}
              className="rounded-lg px-4 py-2 text-sm hover:bg-neutral-100 disabled:opacity-60 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={pending}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {pending ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SORT_OPTIONS, STATUS_OPTIONS } from "@/lib/products";

const field =
  "rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900";

export function ProductFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  function update(next: Record<string, string | undefined>) {
    const sp = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) sp.set(key, value);
      else sp.delete(key);
    }
    const qs = sp.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname));
  }

  // Debounce typing so we don't hit the API on every keystroke.
  useEffect(() => {
    const term = q.trim();
    if (term === (params.get("q") ?? "")) return;
    const timer = setTimeout(() => update({ q: term || undefined }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <label className="flex-1">
        <span className="sr-only">Search products by name</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name…"
          className={`${field} w-full`}
        />
      </label>

      <label className="flex items-center gap-2 text-sm">
        Show
        <select
          value={params.get("status") ?? "true"}
          onChange={(e) =>
            update({ status: e.target.value === "true" ? undefined : e.target.value })
          }
          className={field}
        >
          {Object.entries(STATUS_OPTIONS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-2 text-sm">
        Sort
        <select
          value={params.get("sort") ?? "updated"}
          onChange={(e) =>
            update({ sort: e.target.value === "updated" ? undefined : e.target.value })
          }
          className={field}
        >
          {Object.entries(SORT_OPTIONS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <span aria-live="polite" className="h-5 w-20 text-sm text-neutral-500">
        {pending ? "Loading…" : ""}
      </span>
    </div>
  );
}

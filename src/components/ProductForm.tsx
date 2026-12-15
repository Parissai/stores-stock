"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import type { FieldName, FormState, FormValues } from "@/lib/form";

type Props = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial: FormValues;
  submitLabel: string;
  cancelHref: string;
};

const FIELD_ORDER: FieldName[] = ["name", "price", "quantity", "image_urls"];
const base = "w-full rounded-lg border bg-white px-3 py-2 text-sm dark:bg-neutral-900";

export function ProductForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {
    values: initial,
    errors: {},
  });
  const { values, errors } = state;

  // Move focus to the first invalid field after a failed submit.
  useEffect(() => {
    const first = FIELD_ORDER.find((name) => state.errors[name]);
    if (first) document.getElementById(first)?.focus();
  }, [state]);

  const control = (name: FieldName) => ({
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    className: `${base} ${errors[name] ? "border-red-500" : "border-neutral-300 dark:border-neutral-700"}`,
  });

  const error = (name: FieldName) =>
    errors[name] ? (
      <p id={`${name}-error`} className="mt-1 text-sm text-red-700 dark:text-red-400">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.message && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          {state.message}
        </div>
      )}

      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium">
          Name <span aria-hidden="true">*</span>
        </label>
        <input {...control("name")} type="text" defaultValue={values.name} autoComplete="off" />
        {error("name")}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="price" className="mb-1 block text-sm font-medium">
            Price (£) <span aria-hidden="true">*</span>
          </label>
          <input
            {...control("price")}
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            defaultValue={values.price}
          />
          {error("price")}
        </div>

        <div>
          <label htmlFor="quantity" className="mb-1 block text-sm font-medium">
            Quantity in stock
          </label>
          <input
            {...control("quantity")}
            type="text"
            inputMode="numeric"
            defaultValue={values.quantity}
          />
          {error("quantity")}
        </div>
      </div>

      <div>
        <label htmlFor="image_urls" className="mb-1 block text-sm font-medium">
          Image links
        </label>
        <textarea
          {...control("image_urls")}
          rows={4}
          placeholder="One http(s) link per line"
          defaultValue={values.image_urls}
        />
        {error("image_urls")}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link
          href={cancelHref}
          className="text-sm text-neutral-600 hover:underline dark:text-neutral-300"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

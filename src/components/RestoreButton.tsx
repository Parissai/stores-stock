"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/actions";

type Props = { action: (state: ActionResult, formData: FormData) => Promise<ActionResult> };

export function RestoreButton({ action }: Props) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(action, null);
  return (
    <form action={formAction} className="flex items-center gap-3">
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-green-600 px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-50 disabled:opacity-60 dark:text-green-300 dark:hover:bg-green-950"
      >
        {pending ? "Restoring…" : "Restore product"}
      </button>
      {state?.error && (
        <span role="alert" className="text-sm text-red-700 dark:text-red-400">
          {state.error}
        </span>
      )}
    </form>
  );
}

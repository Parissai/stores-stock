"use client";

import Link from "next/link";

export default function ProductError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Couldn’t load this product</h1>
      <p className="text-neutral-500">
        The stock service didn’t respond as expected. Try again in a moment.
        {error.digest && <span className="block text-xs">Reference: {error.digest}</span>}
      </p>
      <div className="flex justify-center gap-4">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Try again
        </button>
        <Link
          href="/"
          className="px-4 py-2 text-sm text-blue-700 hover:underline dark:text-blue-400"
        >
          All products
        </Link>
      </div>
    </main>
  );
}

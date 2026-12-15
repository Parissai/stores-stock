import type { Metadata } from "next";
import Link from "next/link";
import { createProductAction } from "@/app/actions";
import { ProductForm } from "@/components/ProductForm";
import { EMPTY_VALUES } from "@/lib/form";

export const metadata: Metadata = { title: "Add product · Surelock Stock" };

export default function NewProductPage() {
  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-8">
      <Link href="/" className="text-sm text-blue-700 hover:underline dark:text-blue-400">
        ← All products
      </Link>
      <h1 className="text-2xl font-semibold">Add product</h1>
      <ProductForm
        action={createProductAction}
        initial={EMPTY_VALUES}
        submitLabel="Create product"
        cancelHref="/"
      />
    </main>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateProductAction } from "@/app/actions";
import { ProductForm } from "@/components/ProductForm";
import { valuesFromProduct } from "@/lib/form";
import { displayName } from "@/lib/products";
import { loadProduct } from "@/lib/stores/queries";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Edit product · Surelock Stock" };

export default function EditProductPage({ params }: Props) {
  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-8">
      <Suspense fallback={<FormSkeleton />}>
        <EditForm params={params} />
      </Suspense>
    </main>
  );
}

function FormSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <div className="h-5 w-32 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-8 w-56 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      ))}
    </div>
  );
}

async function EditForm({ params }: Props) {
  const { id } = await params;
  const product = await loadProduct(id);
  if (!product) notFound();

  return (
    <>
      <Link
        href={`/products/${product.id}`}
        className="text-sm text-blue-700 hover:underline dark:text-blue-400"
      >
        ← Back to product
      </Link>
      <h1 className="text-2xl font-semibold break-words">Edit {displayName(product)}</h1>
      {!product.is_active && (
        <p className="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-800">
          This product is inactive. You can still edit it; restore it from its detail page.
        </p>
      )}
      <ProductForm
        key={product.updated_at}
        action={updateProductAction.bind(null, product.id)}
        initial={valuesFromProduct(product)}
        submitLabel="Save changes"
        cancelHref={`/products/${product.id}`}
      />
    </>
  );
}

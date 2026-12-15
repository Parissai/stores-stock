import { Suspense, cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct } from "@/lib/stores/client";
import { displayName, missingFields } from "@/lib/products";
import { formatDate, formatPrice } from "@/lib/format";
import { parseImageUrls, shortUrl } from "@/lib/images";
import { Gallery } from "@/components/Gallery";
import { StockBadge } from "@/components/StockBadge";
import { restoreAction, softDeleteAction } from "@/app/actions";
import { DeleteButton } from "@/components/DeleteButton";
import { RestoreButton } from "@/components/RestoreButton";

type Props = { params: Promise<{ id: string }> };

// Shared by the page and generateMetadata so the API is only called once per request.
const loadProduct = cache(async (raw: string) => {
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(id) || id <= 0) return null;
  return getProduct(id);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const product = await loadProduct(id);
    return { title: product ? `${displayName(product)} · Surelock Stock` : "Product not found" };
  } catch {
    return { title: "Product · Surelock Stock" };
  }
}

export default function ProductPage({ params }: Props) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <Link href="/" className="text-sm text-blue-700 hover:underline dark:text-blue-400">
        ← All products
      </Link>
      <Suspense fallback={<ProductSkeleton />}>
        <ProductDetails params={params} />
      </Suspense>
    </main>
  );
}

function ProductSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-8 md:grid-cols-2">
      <div className="aspect-square animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
      <div className="space-y-4">
        <div className="h-6 w-24 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-8 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-8 w-1/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-32 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      </div>
    </div>
  );
}

async function ProductDetails({ params }: Props) {
  const { id } = await params;
  const product = await loadProduct(id);
  if (!product) notFound();

  const { valid, invalid } = parseImageUrls(product.image_urls);
  const missing = missingFields(product);
  const name = displayName(product);

  return (
    <>
      {missing.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
        >
          This product is missing its {missing.join(" and ")}.{" "}
          <Link href={`/products/${product.id}/edit`} className="font-medium underline">
            Edit it
          </Link>{" "}
          to complete the record.
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-2">
        <Gallery urls={valid} alt={name} />

        <div className="space-y-6">
          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {!product.is_active && (
                <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200">
                  Inactive
                </span>
              )}
              <StockBadge quantity={product.quantity} />
            </div>
            <h1 className="text-2xl font-semibold break-words">{name}</h1>
            <p className="text-2xl">{formatPrice(product.price)}</p>
          </header>

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-neutral-500">Product ID</dt>
            <dd>{product.id}</dd>
            <dt className="text-neutral-500">Quantity</dt>
            <dd>{product.quantity}</dd>
            <dt className="text-neutral-500">Status</dt>
            <dd>{product.is_active ? "Active" : "Inactive (soft deleted)"}</dd>
            <dt className="text-neutral-500">Created</dt>
            <dd>{formatDate(product.created_at)}</dd>
            <dt className="text-neutral-500">Last updated</dt>
            <dd>{formatDate(product.updated_at)}</dd>
          </dl>

          <section aria-labelledby="image-links" className="space-y-2">
            <h2 id="image-links" className="text-sm font-medium">
              Image links
            </h2>
            {valid.length === 0 && invalid.length === 0 ? (
              <p className="text-sm text-neutral-500">No images for this product.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {valid.map((url) => (
                  <li key={url} className="truncate">
                    <a
                      href={url}
                      title={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 hover:underline dark:text-blue-400"
                    >
                      {shortUrl(url)}
                    </a>
                  </li>
                ))}
                {invalid.map((url, i) => (
                  <li
                    key={`invalid-${i}`}
                    className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
                  >
                    <span className="font-medium">Invalid link (ignored):</span>{" "}
                    <code className="break-all">{url || "(empty)"}</code>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/products/${product.id}/edit`}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Edit product
            </Link>
            {product.is_active ? (
              <DeleteButton action={softDeleteAction.bind(null, product.id)} name={name} />
            ) : (
              <RestoreButton action={restoreAction.bind(null, product.id)} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { listProducts } from "@/lib/stores/client";
import { ApiError } from "@/lib/stores/errors";
import type { Product } from "@/lib/stores/schemas";
import { parseSort, parseStatus, sortProducts, matchesName } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import { ProductFilters } from "@/components/ProductFilters";

type Param = string | string[] | undefined;
type SearchParams = Promise<{ q?: Param; status?: Param; sort?: Param }>;

const first = (v: Param) => (Array.isArray(v) ? v[0] : v);

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = first(sp.q)?.trim() ?? "";
  const status = parseStatus(first(sp.status));
  const sort = parseSort(first(sp.sort));

  let products: Product[] = [];
  let error: string | null = null;

  try {
    // The API treats % and _ as wildcards, so re-filter locally for a literal match.
    const all = await listProducts({ name: q, isActive: status });
    products = sortProducts(
      all.filter((p) => matchesName(p, q)),
      sort,
    );
  } catch (e) {
    if (e instanceof ApiError) {
      error =
        e.status === 401
          ? "The API rejected our credentials. Check SURELOCK_API_KEY."
          : `Could not load products (${e.status}): ${e.message}`;
    } else {
      console.error(e);
      error = "Something went wrong while loading products.";
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Surelock Stock</h1>
        <Link
          href="/products/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Add product
        </Link>
      </header>

      <Suspense>
        <ProductFilters />
      </Suspense>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          {error}
        </div>
      ) : products.length === 0 ? (
        <p className="py-16 text-center text-neutral-500">
          {q ? `No products match “${q}”.` : "No products found."}
        </p>
      ) : (
        <>
          <p className="text-sm text-neutral-500">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

import Link from "next/link";
import type { Product } from "@/lib/stores/schemas";
import { formatPrice } from "@/lib/format";
import { ProductImage } from "./ProductImage";
import { StockBadge } from "./StockBadge";
import { displayName, isIncomplete } from "@/lib/products";

export function ProductCard({ product }: { product: Product }) {
  const image = product.image_urls[0];
  return (
    <li>
      <Link
        href={`/products/${product.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-neutral-800 dark:bg-neutral-900"
      >
            <ProductImage key={image} src={image} alt={displayName(product)} className="aspect-square w-full" />
            <div className="flex flex-1 flex-col gap-2 p-4">
            <h2 className="line-clamp-2 font-medium group-hover:underline">{displayName(product)}</h2>
            <p className={`text-lg font-semibold ${product.price === null ? "text-neutral-400" : ""}`}>
                {formatPrice(product.price)}
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-2">
                <StockBadge quantity={product.quantity} />
                {isIncomplete(product) && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    Incomplete
                </span>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}
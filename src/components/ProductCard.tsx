import Link from "next/link";
import type { Product } from "@/lib/stores/schemas";
import { formatPrice } from "@/lib/format";
import { parseImageUrls } from "@/lib/images";
import { displayName, missingFields } from "@/lib/products";
import { ProductImage } from "./ProductImage";
import { StockBadge } from "./StockBadge";

type Props = {
  product: Product;
  selection?: { selected: boolean; disabled?: boolean; onToggle: () => void };
};

export function ProductCard({ product, selection }: Props) {
  const image = parseImageUrls(product.image_urls).valid[0];
  const missing = missingFields(product);
  const name = displayName(product);

  return (
    <li className="relative">
      <Link
        href={`/products/${product.id}`}
        className={`group flex h-full flex-col overflow-hidden rounded-xl border bg-white transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-neutral-900 ${
          selection?.selected
            ? "border-blue-600 ring-2 ring-blue-600"
            : "border-neutral-200 dark:border-neutral-800"
        }`}
      >
        <ProductImage key={image} src={image} alt={name} className="aspect-square w-full" />
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h2 className="line-clamp-2 font-medium group-hover:underline">{name}</h2>
          <p
            className={`text-lg font-semibold ${product.price === null ? "text-neutral-400" : ""}`}
          >
            {formatPrice(product.price)}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            {!product.is_active && (
              <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200">
                Inactive
              </span>
            )}
            <StockBadge quantity={product.quantity} />
            {missing.length > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                Missing {missing.join(" & ")}
              </span>
            )}
          </div>
        </div>
      </Link>

      {selection && (
        <label className="absolute top-2 left-2 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-white/90 shadow dark:bg-neutral-900/90">
          <input
            type="checkbox"
            checked={selection.selected}
            disabled={selection.disabled}
            onChange={selection.onToggle}
            aria-label={`Select ${name}`}
            className="h-5 w-5 accent-blue-600"
          />
        </label>
      )}
    </li>
  );
}

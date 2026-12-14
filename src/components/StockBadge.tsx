import { stockLevel } from "@/lib/products";

const STYLES = {
  out: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  low: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  ok: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200",
} as const;

export function StockBadge({ quantity }: { quantity: number }) {
  const level = stockLevel(quantity);
  const label =
    level === "out"
      ? "Out of stock"
      : level === "low"
        ? `Low stock: ${quantity}`
        : `${quantity} in stock`;
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[level]}`}>{label}</span>
  );
}

import type { Product } from "@/lib/stores/schemas";

export const LOW_STOCK_THRESHOLD = 5;

export const UNNAMED = "Unnamed product";

export const displayName = (p: Pick<Product, "name">) => p.name?.trim() || UNNAMED;

export type StockLevel = "out" | "low" | "ok";

export function stockLevel(quantity: number): StockLevel {
  if (quantity <= 0) return "out";
  if (quantity <= LOW_STOCK_THRESHOLD) return "low";
  return "ok";
}

export const STATUS_OPTIONS = {
  true: "Active",
  false: "Inactive",
  both: "All",
} as const;
export type StatusFilter = keyof typeof STATUS_OPTIONS;

export function parseStatus(value: string | undefined): StatusFilter {
  return value === "false" || value === "both" ? value : "true";
}

export const SORT_OPTIONS = {
  updated: "Recently updated",
  name: "Name (A–Z)",
  price_asc: "Price (low to high)",
  price_desc: "Price (high to low)",
  quantity_asc: "Quantity (low to high)",
} as const;
export type SortKey = keyof typeof SORT_OPTIONS;

export function parseSort(value: string | undefined): SortKey {
  return value && value in SORT_OPTIONS ? (value as SortKey) : "updated";
}



/** Literal, case-insensitive match. The API treats % and _ in the search term as wildcards. */
export function matchesName(p: Pick<Product, "name">, term: string): boolean {
  const t = term.trim().toLowerCase();
  return !t || (p.name ?? "").toLowerCase().includes(t);
}

// Missing prices sort last in both directions.
const byPrice = (dir: 1 | -1) => (a: Product, b: Product) => {
  if (a.price === b.price) return 0;
  if (a.price === null) return 1;
  if (b.price === null) return -1;
  return (a.price - b.price) * dir;
};

export function sortProducts(products: Product[], key: SortKey): Product[] {
  const copy = [...products];
  switch (key) {
    case "name":
      return copy.sort((a, b) =>
        displayName(a).localeCompare(displayName(b), undefined, { sensitivity: "base" }),
      );
    case "price_asc":
      return copy.sort(byPrice(1));
    case "price_desc":
      return copy.sort(byPrice(-1));
    case "quantity_asc":
      return copy.sort((a, b) => a.quantity - b.quantity);
    case "updated":
    default:
      return copy.sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
  }
}

export function missingFields(p: Pick<Product, "name" | "price">): ("name" | "price")[] {
    const missing: ("name" | "price")[] = [];
    if (!p.name?.trim()) missing.push("name");
    if (p.price === null) missing.push("price");
    return missing;
  }
  
export const isIncomplete = (p: Pick<Product, "name" | "price">) => missingFields(p).length > 0;

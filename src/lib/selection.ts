export const MAX_BATCH = 100;

type Selectable = { id: number; is_active: boolean };

/** Only active products can be deleted, so only they can be selected. */
export const isSelectable = (p: Pick<Selectable, "is_active">) => p.is_active;

export function toggleId(selected: ReadonlySet<number>, id: number, max = MAX_BATCH): Set<number> {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else if (next.size < max) next.add(id);
  return next;
}

export function selectAll(products: Selectable[], max = MAX_BATCH): Set<number> {
  return new Set(
    products
      .filter(isSelectable)
      .slice(0, max)
      .map((p) => p.id),
  );
}

/** The selected products that are still on screen and still deletable. */
export function visibleSelection<T extends Selectable>(
  products: T[],
  selected: ReadonlySet<number>,
): T[] {
  return products.filter((p) => isSelectable(p) && selected.has(p.id));
}

/** Validates ids sent from the browser. Returns null if anything is off. */
export function parseIds(input: unknown, max = MAX_BATCH): number[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > max) return null;
  const ids = new Set<number>();
  for (const value of input) {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) return null;
    ids.add(value);
  }
  return [...ids];
}

export function summariseDelete(deleted: number, requested: number): string {
  const noun = (n: number) => (n === 1 ? "product" : "products");
  if (deleted >= requested) return `Deleted ${deleted} ${noun(deleted)}.`;
  return `Deleted ${deleted} of ${requested} selected ${noun(requested)}. The rest could not be found.`;
}

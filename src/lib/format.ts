// The API doesn't specify a currency, so this is an assumption (documented in the README)
const CURRENCY = "GBP";

const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: CURRENCY });
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function formatDate(iso: string): string {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? "Unknown" : date.format(t);
}

export const formatPrice = (value: number | null) =>
  value === null ? "Price not set" : money.format(value);

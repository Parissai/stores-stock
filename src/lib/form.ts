import { productInputSchema } from "@/lib/stores/schemas";
import type { Product, ValidProductInput } from "@/lib/stores/schemas";

/** Raw form values, kept as strings so we can re-display exactly what the user typed. */
export type FormValues = {
  name: string;
  price: string;
  quantity: string;
  image_urls: string; // one URL per line
};
export type FieldName = keyof FormValues;
export type FieldErrors = Partial<Record<FieldName, string>>;
export type FormState = { values: FormValues; errors: FieldErrors; message?: string };

export const EMPTY_VALUES: FormValues = { name: "", price: "", quantity: "0", image_urls: "" };

export function readValues(fd: FormData): FormValues {
  const get = (key: FieldName) => {
    const v = fd.get(key);
    return typeof v === "string" ? v : "";
  };
  return {
    name: get("name"),
    price: get("price"),
    quantity: get("quantity"),
    image_urls: get("image_urls"),
  };
}

export function valuesFromProduct(p: Product): FormValues {
  return {
    name: p.name ?? "",
    price: p.price === null ? "" : String(p.price),
    quantity: String(p.quantity),
    image_urls: p.image_urls.join("\n"),
  };
}

// Number("") is 0 and Number("1e3") is 1000, so check the text before converting.
const PRICE_RE = /^\d{1,9}(\.\d{1,2})?$/;
const INT_RE = /^\d{1,9}$/;

export function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export type ParseResult =
  { ok: true; data: ValidProductInput } | { ok: false; errors: FieldErrors };

export function parseProductForm(values: FormValues): ParseResult {
  const errors: FieldErrors = {};
  const price = values.price.trim();
  const quantity = values.quantity.trim();
  const urls = [...new Set(splitLines(values.image_urls))];

  let priceNum: number | undefined;
  if (!price) errors.price = "Price is required";
  else if (!PRICE_RE.test(price)) {
    errors.price = "Enter a price like 3.95 (digits only, up to 2 decimals)";
  } else priceNum = Number(price);

  let quantityNum: number | undefined;
  if (!quantity) errors.quantity = "Quantity is required";
  else if (!INT_RE.test(quantity)) {
    errors.quantity = "Quantity must be a whole number, 0 or more";
  } else quantityNum = Number(quantity);

  const parsed = productInputSchema.safeParse({
    name: values.name,
    price: priceNum,
    quantity: quantityNum,
    image_urls: urls,
  });

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field !== "name" && field !== "price" && field !== "quantity" && field !== "image_urls") {
        continue;
      }
      if (errors[field]) continue; // first problem per field wins
      const line = issue.path[1];
      errors[field] =
        field === "image_urls" && typeof line === "number"
          ? `Line ${line + 1}: ${issue.message}`
          : issue.message;
    }
  }

  if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: parsed.data };
}

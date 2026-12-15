import { z } from "zod";
import { isHttpUrl } from "@/lib/images";

/** Shape of a product as returned by the API. Deliberately lenient: we display what we get. */
export const productSchema = z.object({
  id: z.number().int(),
  // The API accepts a POST with only a name or only a price, so either can be null.
  name: z.string().nullable(),
  price: z.number().nullable(),
  // Plain strings, no URL rules: invalid links are flagged in the UI, not rejected here.
  image_urls: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? []),
  quantity: z.number().int(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Product = z.infer<typeof productSchema>;

/** The API may return one object or an array; always normalise to an array. */
export const productListSchema = z.union([
  z.array(productSchema),
  productSchema.transform((p) => [p]),
]);

// Rules for user-supplied data, WITHOUT defaults, so the patch schema can't inherit them.
const fields = {
  name: z.string().trim().min(1, "Name is required").max(200, "Name is too long"),
  price: z.number({ error: "Price is required" }).nonnegative("Price cannot be negative"),
  quantity: z
    .number({ error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .nonnegative("Quantity cannot be negative"),
  // z.url() would accept javascript: links, so only allow http(s).
  image_urls: z.array(z.string().trim().refine(isHttpUrl, "Must be a valid http(s) link")),
};

/** Create: name and price are required (the API doesn't enforce this, we do). */
export const productInputSchema = z.object({
  ...fields,
  quantity: fields.quantity.default(0),
  image_urls: fields.image_urls.default([]),
});
export type ProductInput = z.input<typeof productInputSchema>;
export type ValidProductInput = z.output<typeof productInputSchema>;

/** Update: any subset of fields, plus reactivation. No defaults, so nothing is overwritten. */
export const productPatchSchema = z
  .object(fields)
  .partial()
  .extend({ is_active: z.boolean().optional() });
export type ProductPatch = z.input<typeof productPatchSchema>;

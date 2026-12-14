import { z } from "zod";

/** Shape of a product as returned by the STORES API. */
export const productSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  price: z.coerce.number(),
  image_urls: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? []),
  quantity: z.coerce.number().int(),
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

/** Validation for user-supplied data (create form). */
export const productInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200, "Name is too long"),
  price: z
    .number({ error: "Price is required" })
    .nonnegative("Price cannot be negative"),
  quantity: z
    .number({ error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .nonnegative("Quantity cannot be negative")
    .default(0),
  image_urls: z.array(z.url("Must be a valid URL")).default([]),
});
export type ProductInput = z.input<typeof productInputSchema>;
export type ValidProductInput = z.output<typeof productInputSchema>;

/** Edits are partial: any subset of the input fields, plus reactivation. */
export const productPatchSchema = productInputSchema
  .partial()
  .extend({ is_active: z.boolean().optional() });
export type ProductPatch = z.input<typeof productPatchSchema>;
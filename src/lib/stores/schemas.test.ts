import { describe, it, expect } from "vitest";
import { productInputSchema, productListSchema, productPatchSchema } from "./schemas";

const apiProduct = {
  id: 1,
  name: "Screws",
  price: 3.95,
  image_urls: ["https://example.com/a.jpg"],
  quantity: 10,
  is_active: true,
  created_at: "2025-02-21T17:04:45.691809+00:00",
  updated_at: "2025-02-21T17:04:45.691809+00:00",
};

describe("productListSchema", () => {
  it("accepts an array", () => {
    expect(productListSchema.parse([apiProduct])).toHaveLength(1);
  });
  it("normalises a single object to an array", () => {
    expect(productListSchema.parse(apiProduct)).toHaveLength(1);
  });
  it("keeps null name and price instead of coercing them", () => {
    const [p] = productListSchema.parse([
      { ...apiProduct, name: null, price: null, image_urls: null },
    ]);
    expect(p?.name).toBeNull();
    expect(p?.price).toBeNull();
    expect(p?.image_urls).toEqual([]);
  });
  it("rejects a malformed product", () => {
    expect(productListSchema.safeParse([{ id: 1 }]).success).toBe(false);
  });
});

describe("productInputSchema", () => {
  it("requires a name and price", () => {
    expect(productInputSchema.safeParse({}).success).toBe(false);
    expect(productInputSchema.safeParse({ name: "  ", price: 1 }).success).toBe(false);
    expect(productInputSchema.safeParse({ name: "X" }).success).toBe(false);
  });
  it("applies defaults", () => {
    const r = productInputSchema.parse({ name: "X", price: 1 });
    expect(r.quantity).toBe(0);
    expect(r.image_urls).toEqual([]);
  });
  it("rejects negative or fractional values", () => {
    expect(productInputSchema.safeParse({ name: "X", price: -1 }).success).toBe(false);
    expect(productInputSchema.safeParse({ name: "X", price: 1, quantity: 1.5 }).success).toBe(
      false,
    );
  });
  it("rejects invalid image URLs", () => {
    expect(
      productInputSchema.safeParse({ name: "X", price: 1, image_urls: ["nope"] }).success,
    ).toBe(false);
  });
  it("rejects non-http image links", () => {
    expect(
      productInputSchema.safeParse({ name: "X", price: 1, image_urls: ["javascript:alert(1)"] })
        .success,
    ).toBe(false);
  });
});

describe("productPatchSchema", () => {
  it("does not fill in defaults for fields that were not provided", () => {
    expect(productPatchSchema.parse({ name: "X" })).toEqual({ name: "X" });
  });
  it("accepts reactivation on its own", () => {
    expect(productPatchSchema.parse({ is_active: true })).toEqual({ is_active: true });
  });
});

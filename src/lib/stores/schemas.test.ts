import { describe, it, expect } from "vitest";
import { productInputSchema, productListSchema } from "./schemas";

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
  it("coerces numeric strings and null image_urls", () => {
    const [p] = productListSchema.parse([{ ...apiProduct, price: "3.95", quantity: "10", image_urls: null }]);
    expect(p?.price).toBe(3.95);
    expect(p?.quantity).toBe(10);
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
    expect(productInputSchema.safeParse({ name: "X", price: 1, quantity: 1.5 }).success).toBe(false);
  });
  it("rejects invalid image URLs", () => {
    expect(productInputSchema.safeParse({ name: "X", price: 1, image_urls: ["nope"] }).success).toBe(false);
  });
});
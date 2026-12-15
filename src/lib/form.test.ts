import { describe, it, expect } from "vitest";
import { parseProductForm, readValues, valuesFromProduct, type FormValues } from "./form";
import type { Product } from "@/lib/stores/schemas";

const valid: FormValues = {
  name: "  Screws ",
  price: "3.95",
  quantity: "10",
  image_urls: "https://a.com/x.jpg\n\n  https://b.com/y.png  \nhttps://a.com/x.jpg",
};

const errorsOf = (over: Partial<FormValues>) => {
  const r = parseProductForm({ ...valid, ...over });
  return r.ok ? {} : r.errors;
};

describe("parseProductForm", () => {
  it("parses valid values, trimming, ignoring blank lines and removing duplicates", () => {
    expect(parseProductForm(valid)).toEqual({
      ok: true,
      data: {
        name: "Screws",
        price: 3.95,
        quantity: 10,
        image_urls: ["https://a.com/x.jpg", "https://b.com/y.png"],
      },
    });
  });

  it("requires a name and price (the API does not)", () => {
    const r = parseProductForm({ name: "", price: "", quantity: "", image_urls: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.name).toBe("Name is required");
      expect(r.errors.price).toBe("Price is required");
      expect(r.errors.quantity).toBe("Quantity is required");
    }
  });

  it("rejects a whitespace-only name", () => {
    expect(errorsOf({ name: "   " }).name).toBe("Name is required");
  });

  it.each(["abc", "-1", "1.234", "1e3", "3,95", " "])("rejects price %j", (price) => {
    expect(errorsOf({ price }).price).toBeDefined();
  });

  it.each(["0", "0.5", "12", "3.95"])("accepts price %j", (price) => {
    expect(errorsOf({ price }).price).toBeUndefined();
  });

  it.each(["1.5", "-1", "abc", "1e2"])("rejects quantity %j", (quantity) => {
    expect(errorsOf({ quantity }).quantity).toBeDefined();
  });

  it("accepts a quantity of 0", () => {
    expect(errorsOf({ quantity: "0" }).quantity).toBeUndefined();
  });

  it("points at the offending image line", () => {
    expect(errorsOf({ image_urls: "https://a.com/x.jpg\njavascript:alert(1)" }).image_urls).toMatch(
      /^Line 2:/,
    );
  });

  it("allows no images", () => {
    const r = parseProductForm({ ...valid, image_urls: "" });
    expect(r.ok && r.data.image_urls).toEqual([]);
  });
});

describe("readValues", () => {
  it("reads strings and defaults missing fields to empty", () => {
    const fd = new FormData();
    fd.set("name", "A");
    fd.set("price", "1");
    expect(readValues(fd)).toEqual({ name: "A", price: "1", quantity: "", image_urls: "" });
  });
});

describe("valuesFromProduct", () => {
  const product: Product = {
    id: 1,
    name: null,
    price: null,
    image_urls: ["https://a.com/x.jpg", "https://b.com/y.png"],
    quantity: 4,
    is_active: true,
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
  };

  it("turns nulls into empty fields and joins image links by line", () => {
    expect(valuesFromProduct(product)).toEqual({
      name: "",
      price: "",
      quantity: "4",
      image_urls: "https://a.com/x.jpg\nhttps://b.com/y.png",
    });
  });
});

import { describe, it, expect } from "vitest";
import { parseSort, parseStatus, sortProducts, stockLevel, missingFields, matchesName } from "./products";
import type { Product } from "@/lib/stores/schemas";

const make = (over: Partial<Product>): Product => ({
  id: 1,
  name: "A",
  price: 1,
  image_urls: [],
  quantity: 1,
  is_active: true,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...over,
});

describe("stockLevel", () => {
  it("classifies quantities", () => {
    expect(stockLevel(0)).toBe("out");
    expect(stockLevel(-3)).toBe("out");
    expect(stockLevel(5)).toBe("low");
    expect(stockLevel(6)).toBe("ok");
  });
});

describe("parse helpers", () => {
  it("falls back to defaults on junk input", () => {
    expect(parseStatus("nope")).toBe("true");
    expect(parseStatus(undefined)).toBe("true");
    expect(parseStatus("both")).toBe("both");
    expect(parseSort("nope")).toBe("updated");
    expect(parseSort("name")).toBe("name");
  });
});

describe("sortProducts", () => {
  const items = [
    make({ id: 1, name: "banana", price: 5, quantity: 9, updated_at: "2025-01-02T00:00:00Z" }),
    make({ id: 2, name: "Apple", price: 9, quantity: 2, updated_at: "2025-03-01T00:00:00Z" }),
    make({ id: 3, name: "cherry", price: 1, quantity: 5, updated_at: "2025-02-01T00:00:00Z" }),
  ];
  const ids = (k: Parameters<typeof sortProducts>[1]) => sortProducts(items, k).map((p) => p.id);

  it("sorts by name case-insensitively", () => expect(ids("name")).toEqual([2, 1, 3]));
  it("sorts by price", () => {
    expect(ids("price_asc")).toEqual([3, 1, 2]);
    expect(ids("price_desc")).toEqual([2, 1, 3]);
  });
  it("sorts by quantity", () => expect(ids("quantity_asc")).toEqual([2, 3, 1]));
  it("sorts by most recently updated", () => expect(ids("updated")).toEqual([2, 3, 1]));
  it("does not mutate the input", () => {
    const before = items.map((p) => p.id);
    sortProducts(items, "name");
    expect(items.map((p) => p.id)).toEqual(before);
  });
  it("sorts missing prices last in both directions", () => {
    const withNull = [...items, make({ id: 4, price: null })];
    expect(sortProducts(withNull, "price_asc").map((p) => p.id)).toEqual([3, 1, 2, 4]);
    expect(sortProducts(withNull, "price_desc").map((p) => p.id)).toEqual([2, 1, 3, 4]);
  });
});

describe("incomplete rows", () => {
    it("reports exactly what is missing", () => {
      expect(missingFields(make({ name: null, price: null }))).toEqual(["name", "price"]);
      expect(missingFields(make({ name: "A", price: null }))).toEqual(["price"]);
      expect(missingFields(make({ name: " ", price: 1 }))).toEqual(["name"]);
      expect(missingFields(make({ name: "A", price: 0 }))).toEqual([]);
  });
});
  
  describe("matchesName", () => {
    it("matches literally, ignoring case", () => {
      expect(matchesName(make({ name: "Screws 100%" }), "100%")).toBe(true);
      expect(matchesName(make({ name: "Screws" }), "100%")).toBe(false);
      expect(matchesName(make({ name: "Screws" }), "_")).toBe(false);
      expect(matchesName(make({ name: null }), "a")).toBe(false);
      expect(matchesName(make({ name: null }), "")).toBe(true);
    });
  });
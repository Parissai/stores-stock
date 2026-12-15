import { describe, it, expect } from "vitest";
import {
  MAX_BATCH,
  parseIds,
  selectAll,
  summariseDelete,
  toggleId,
  visibleSelection,
} from "./selection";

const p = (id: number, is_active = true) => ({ id, is_active });

describe("toggleId", () => {
  it("adds and removes without mutating the input", () => {
    const start = new Set([1]);
    expect(toggleId(start, 2)).toEqual(new Set([1, 2]));
    expect(toggleId(start, 1)).toEqual(new Set());
    expect(start).toEqual(new Set([1]));
  });

  it("refuses to grow past the maximum but still allows removal", () => {
    const full = new Set([1, 2]);
    expect(toggleId(full, 3, 2)).toEqual(full);
    expect(toggleId(full, 2, 2)).toEqual(new Set([1]));
  });
});

describe("selectAll", () => {
  it("selects only active products, up to the maximum", () => {
    expect(selectAll([p(1), p(2, false), p(3)])).toEqual(new Set([1, 3]));
    expect(selectAll([p(1), p(2), p(3)], 2)).toEqual(new Set([1, 2]));
  });
});

describe("visibleSelection", () => {
  it("drops ids that are no longer on screen or no longer active", () => {
    const shown = [p(1), p(2, false), p(3)];
    expect(visibleSelection(shown, new Set([1, 2, 3, 99])).map((x) => x.id)).toEqual([1, 3]);
  });
});

describe("parseIds", () => {
  it("accepts positive integers and removes duplicates", () => {
    expect(parseIds([3, 1, 3])).toEqual([3, 1]);
  });

  it.each([
    ["a non-array", "1,2"],
    ["an empty array", []],
    ["a string id", ["1"]],
    ["zero", [0]],
    ["a negative id", [-1]],
    ["a fraction", [1.5]],
    ["NaN", [NaN]],
    ["an unsafe integer", [2 ** 60]],
    ["one bad id among good ones", [1, 2, "x"]],
  ])("rejects %s", (_label, input) => {
    expect(parseIds(input)).toBeNull();
  });

  it("rejects more than the maximum", () => {
    const tooMany = Array.from({ length: MAX_BATCH + 1 }, (_, i) => i + 1);
    expect(parseIds(tooMany)).toBeNull();
    expect(parseIds(tooMany.slice(0, MAX_BATCH))).toHaveLength(MAX_BATCH);
  });
});

describe("summariseDelete", () => {
  it("reports full and partial success", () => {
    expect(summariseDelete(1, 1)).toBe("Deleted 1 product.");
    expect(summariseDelete(2, 2)).toBe("Deleted 2 products.");
    expect(summariseDelete(1, 3)).toMatch(/^Deleted 1 of 3 selected products\./);
  });
});

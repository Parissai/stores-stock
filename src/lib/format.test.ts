import { describe, it, expect } from "vitest";
import { formatDate, formatPrice } from "./format";

describe("format", () => {
  it("formats prices with two decimals", () => {
    expect(formatPrice(3.95)).toBe("£3.95");
    expect(formatPrice(0)).toBe("£0.00");
  });
  it("handles invalid dates", () => {
    expect(formatDate("not a date")).toBe("Unknown");
  });
  it("handles null price", () => {
    expect(formatPrice(null)).toBe("Price not set");
  });
});

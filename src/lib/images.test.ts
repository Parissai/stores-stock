import { describe, it, expect } from "vitest";
import { hostOf, parseImageUrls, shortUrl } from "./images";

describe("parseImageUrls", () => {
  it("keeps http(s) urls and trims them", () => {
    const { valid, invalid } = parseImageUrls([" https://a.com/x.jpg ", "http://b.com/y.png"]);
    expect(valid).toEqual(["https://a.com/x.jpg", "http://b.com/y.png"]);
    expect(invalid).toEqual([]);
  });

  it("rejects dangerous or malformed urls", () => {
    const { valid, invalid } = parseImageUrls([
      "javascript:alert(1)",
      "data:text/html;base64,AAAA",
      "not a url",
      "",
    ]);
    expect(valid).toEqual([]);
    expect(invalid).toHaveLength(4);
  });

  it("removes duplicates", () => {
    expect(parseImageUrls(["https://a.com/x.jpg", "https://a.com/x.jpg"]).valid).toHaveLength(1);
  });
});

describe("hostOf", () => {
  it("returns the hostname, or the input when it is not a url", () => {
    expect(hostOf("https://cdn.example.com/a.jpg")).toBe("cdn.example.com");
    expect(hostOf("nope")).toBe("nope");
  });
});

describe("shortUrl", () => {
  it("shows the host and the file name", () => {
    expect(shortUrl("https://cdn.example.com/a/b/pic.jpg?x=2")).toBe(
      "cdn.example.com › pic.jpg?x=2",
    );
  });
  it("falls back to the host when there is no path", () => {
    expect(shortUrl("https://example.com/")).toBe("example.com");
  });
  it("returns the input when it is not a url", () => {
    expect(shortUrl("nope")).toBe("nope");
  });
});

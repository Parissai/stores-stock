import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { softDeleteProducts } from "@/lib/stores/client";

vi.mock("server-only", () => ({}));

import {
  listProducts,
  getProduct,
  createProduct,
  softDeleteProduct,
  updateProduct,
} from "./client";
import { ApiError } from "./errors";

const product = {
  id: 1,
  name: "Screws",
  price: 1,
  image_urls: [],
  quantity: 1,
  is_active: true,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("STORES_API_KEY", "test-key");
  vi.stubEnv("STORES_API_URL", "https://api.test");
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("client", () => {
  it("sends the bearer token and encodes the search term", async () => {
    fetchMock.mockResolvedValue(json([product]));
    await listProducts({ name: "a&b c" });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://api.test/api/products?name=a%26b+c");
    expect(init.headers.Authorization).toBe("Bearer test-key");
  });

  it("maps non-2xx responses to ApiError", async () => {
    fetchMock.mockResolvedValue(json({ error: "Unauthorized" }, 401));
    await expect(listProducts()).rejects.toMatchObject({ status: 401, message: "Unauthorized" });
  });

  it("maps network failures to a 503 ApiError", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(listProducts()).rejects.toBeInstanceOf(ApiError);
  });

  it("rejects malformed success bodies with a 502", async () => {
    fetchMock.mockResolvedValue(json([{ nope: true }]));
    await expect(listProducts()).rejects.toMatchObject({ status: 502 });
  });

  it("getProduct returns null when nothing matches", async () => {
    fetchMock.mockResolvedValue(json([]));
    expect(await getProduct(99)).toBeNull();
  });

  it("createProduct validates before calling the API", async () => {
    await expect(createProduct({ name: "", price: 1 })).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("softDeleteProduct sends the id as an array", async () => {
    fetchMock.mockResolvedValue(json([{ ...product, is_active: false }]));
    const p = await softDeleteProduct(1);
    expect(p.is_active).toBe(false);
    expect(fetchMock.mock.calls[0]![1].body).toBe("[1]");
  });

  it("createProduct accepts the 201 the API returns", async () => {
    fetchMock.mockResolvedValue(json([product], 201));
    expect((await createProduct({ name: "Screws", price: 1 })).id).toBe(1);
  });

  it("updateProduct sends only the fields it was given", async () => {
    fetchMock.mockResolvedValue(json([product]));
    await updateProduct(1, { quantity: 4 });
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ id: 1, quantity: 4 });
  });

  it("updateProduct refuses an empty patch without calling the API", async () => {
    await expect(updateProduct(1, {})).rejects.toThrow("Nothing to update");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("getProduct rejects ids the API would 400 on", async () => {
    expect(await getProduct(0)).toBeNull();
    expect(await getProduct(-1)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("softDeleteProducts sends every id in a single DELETE", async () => {
    fetchMock.mockResolvedValue(
      json([
        { ...product, id: 1, is_active: false },
        { ...product, id: 2, is_active: false },
      ]),
    );
    const result = await softDeleteProducts([1, 2]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]![1].method).toBe("DELETE");
    expect(fetchMock.mock.calls[0]![1].body).toBe("[1,2]");
    expect(result).toHaveLength(2);
  });

  it("softDeleteProducts does not call the API for an empty list", async () => {
    expect(await softDeleteProducts([])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

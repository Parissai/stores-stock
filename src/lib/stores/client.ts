import "server-only";
import { z } from "zod";
import { ApiError } from "./errors";
import {
  productListSchema,
  productInputSchema,
  productPatchSchema,
  type Product,
  type ProductInput,
  type ProductPatch,
} from "./schemas";

export type ActiveFilter = "true" | "false" | "both";

function config() {
  const key = process.env.STORES_API_KEY;
  if (!key) throw new Error("STORES_API_KEY is not set");
  const base = process.env.STORES_API_URL ?? "https://surelock.vercel.app";
  return { key, base };
}

function extractMessage(body: unknown, fallback: string): string {
  if (typeof body === "string" && body) return body;
  if (typeof body === "object" && body !== null) {
    const b = body as Record<string, unknown>;
    for (const k of ["error", "message", "detail"]) {
      if (typeof b[k] === "string") return b[k] as string;
    }
  }
  return fallback;
}

async function request<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  const { key, base } = config();

  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (cause) {
    throw new ApiError(503, "Could not reach the STORES API", cause);
  }

  const text = await res.text();
  let body: unknown = undefined;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!res.ok) {
    throw new ApiError(res.status, extractMessage(body, res.statusText), body);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(502, "Unexpected response from the STORES API", parsed.error.issues);
  }
  return parsed.data;
}

export function listProducts(
  opts: { name?: string; isActive?: ActiveFilter } = {},
): Promise<Product[]> {
  const qs = new URLSearchParams();
  const name = opts.name?.trim();
  if (name) qs.set("name", name);
  if (opts.isActive) qs.set("is_active", opts.isActive);
  const q = qs.toString();
  return request(`/api/products${q ? `?${q}` : ""}`, productListSchema);
}

/** There is no single-item endpoint, so filter by id and include inactive items. */
export async function getProduct(id: number): Promise<Product | null> {
  if (!Number.isInteger(id) || id <= 0) return null; // the API returns 400 for anything else
  const items = await request(`/api/products?id=${id}&is_active=both`, productListSchema);
  return items.find((p) => p.id === id) ?? null;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const body = productInputSchema.parse(input);
  const [created] = await request("/api/products", productListSchema, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!created) throw new ApiError(502, "API returned no product after create");
  return created;
}

export async function updateProduct(id: number, patch: ProductPatch): Promise<Product> {
  const body = productPatchSchema.parse(patch);
  // The API returns 400 for a patch with nothing to update, so don't send one.
  if (Object.values(body).every((v) => v === undefined)) throw new Error("Nothing to update");
  const [updated] = await request("/api/products", productListSchema, {
    method: "PATCH",
    body: JSON.stringify({ id, ...body }),
  });
  if (!updated) throw new ApiError(404, `Product ${id} not found`);
  return updated;
}

export async function softDeleteProduct(id: number): Promise<Product> {
  const [deleted] = await request("/api/products", productListSchema, {
    method: "DELETE",
    body: JSON.stringify([id]),
  });
  if (!deleted) throw new ApiError(404, `Product ${id} not found`);
  return deleted;
}

export const restoreProduct = (id: number) => updateProduct(id, { is_active: true });

/** One DELETE for many ids. The API silently ignores ids that don't exist. */
export async function softDeleteProducts(ids: number[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  return request("/api/products", productListSchema, {
    method: "DELETE",
    body: JSON.stringify(ids),
  });
}

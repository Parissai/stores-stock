import "server-only";
import { cache } from "react";
import { getProduct } from "./client";

/** Cached per request so a page and its generateMetadata only call the API once. */
export const loadProduct = cache(async (raw: string) => {
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(id) || id <= 0) return null;
  return getProduct(id);
});

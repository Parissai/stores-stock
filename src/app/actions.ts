"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createProduct,
  restoreProduct,
  softDeleteProduct,
  updateProduct,
  softDeleteProducts,
} from "@/lib/stores/client";
import { describeError } from "@/lib/stores/errors";
import { parseProductForm, readValues, type FormState } from "@/lib/form";
import { parseIds } from "@/lib/selection";

export type BulkDeleteResult = { error: string } | { deleted: number; requested: number };
export type ActionResult = { error?: string } | null;

const validId = (id: number) => Number.isSafeInteger(id) && id > 0;

export async function createProductAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = readValues(formData);
  const result = parseProductForm(values);
  if (!result.ok) return { values, errors: result.errors };

  let id: number;
  try {
    id = (await createProduct(result.data)).id;
  } catch (e) {
    return { values, errors: {}, message: describeError(e) };
  }

  revalidatePath("/");
  redirect(`/products/${id}`); // outside try/catch: redirect works by throwing
}

export async function updateProductAction(
  id: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = readValues(formData);
  if (!validId(id)) return { values, errors: {}, message: "Invalid product." };

  const result = parseProductForm(values);
  if (!result.ok) return { values, errors: result.errors };

  try {
    await updateProduct(id, result.data);
  } catch (e) {
    return { values, errors: {}, message: describeError(e) };
  }

  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  redirect(`/products/${id}`);
}

export async function softDeleteAction(id: number): Promise<ActionResult> {
  if (!validId(id)) return { error: "Invalid product." };
  try {
    await softDeleteProduct(id);
  } catch (e) {
    return { error: describeError(e) };
  }
  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  return {};
}

export async function restoreAction(id: number): Promise<ActionResult> {
  if (!validId(id)) return { error: "Invalid product." };
  try {
    await restoreProduct(id);
  } catch (e) {
    return { error: describeError(e) };
  }
  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  return {};
}

export async function softDeleteManyAction(ids: number[]): Promise<BulkDeleteResult> {
  const valid = parseIds(ids);
  if (!valid) return { error: "Invalid selection." };

  let result: BulkDeleteResult;
  try {
    const requested = new Set(valid);
    const updated = await softDeleteProducts(valid);
    const deleted = updated.filter((p) => requested.has(p.id) && !p.is_active).length;
    result = { deleted, requested: valid.length };
  } catch (e) {
    result = { error: describeError(e) };
  }

  // Revalidate even on failure: after a timeout the deletes may still have gone through.
  revalidatePath("/");
  return result;
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  getFieldErrors,
  isDatabaseError,
  type ActionState,
} from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/lib/repositories/categories";
import {
  categoryIdSchema,
  categoryInputSchema,
} from "@/lib/validation/category";

function categoryErrorMessage(error: unknown): string {
  if (isDatabaseError(error) && error.code === "23505") {
    return "Já existe uma categoria com esse nome e tipo.";
  }

  if (isDatabaseError(error) && error.code === "23503") {
    return "Não é possível excluir uma categoria com lançamentos vinculados.";
  }

  if (isDatabaseError(error) && error.code === "23514") {
    return "O tipo da categoria não pode ser alterado enquanto houver lançamentos vinculados.";
  }

  return "Não foi possível salvar a categoria. Tente novamente.";
}

function parseFormData(formData: FormData) {
  return {
    name: formData.get("name"),
    type: formData.get("type"),
    color: formData.get("color"),
  };
}

export async function createCategoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = categoryInputSchema.safeParse(parseFormData(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revise os campos destacados.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    await createCategory(user.id, parsed.data);
  } catch (error) {
    return { status: "error", message: categoryErrorMessage(error) };
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  redirect("/categories");
}

export async function updateCategoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const id = categoryIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    return { status: "error", message: "Categoria inválida." };
  }

  const parsed = categoryInputSchema.safeParse(parseFormData(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revise os campos destacados.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    await updateCategory(user.id, id.data, parsed.data);
  } catch (error) {
    return { status: "error", message: categoryErrorMessage(error) };
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");

  if (formData.get("modal") === "1") {
    return { status: "success", message: "Categoria atualizada." };
  }

  redirect("/categories");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = categoryIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirect("/categories?error=Categoria+inv%C3%A1lida.");
  }

  try {
    await deleteCategory(user.id, id.data);
  } catch (error) {
    const message =
      isDatabaseError(error) && error.code === "23503"
        ? "Não é possível excluir uma categoria com lançamentos vinculados."
        : "Não foi possível excluir a categoria.";

    redirect(`/categories?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  redirect("/categories");
}

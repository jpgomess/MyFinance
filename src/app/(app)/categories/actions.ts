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
  archiveCategory,
  createCategory,
  deleteCategory,
  restoreCategory,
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
    return "Não é possível excluir uma categoria com lançamentos. Arquive-a ou mescle os lançamentos.";
  }

  if (isDatabaseError(error) && error.code === "23514") {
    return "Não é possível mesclar categorias de tipos diferentes ou alterar o tipo de uma categoria em uso.";
  }

  if (isDatabaseError(error) && error.code === "22023") {
    return "Escolha uma categoria de destino ativa e diferente da origem.";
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

function redirectWithMessage(message: string): never {
  redirect(`/categories?notice=${encodeURIComponent(message)}`);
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

export async function archiveCategoryAction(formData: FormData): Promise<void> {
  await requireUser();
  const id = categoryIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirectWithMessage("Categoria inválida.");
  }

  const rawMergeInto = formData.get("mergeIntoCategoryId");
  const mergeInto = categoryIdSchema.safeParse(
    typeof rawMergeInto === "string" && rawMergeInto ? rawMergeInto : null,
  );

  if (typeof rawMergeInto === "string" && rawMergeInto && !mergeInto.success) {
    redirectWithMessage("Categoria de destino inválida.");
  }

  let moved = 0;

  try {
    moved = await archiveCategory(
      id.data,
      mergeInto.success ? mergeInto.data : null,
    );
  } catch (error) {
    redirectWithMessage(categoryErrorMessage(error));
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");

  redirectWithMessage(
    moved > 0
      ? `Categoria arquivada. ${moved} lançamento${moved === 1 ? "" : "s"} mesclado${moved === 1 ? "" : "s"}.`
      : "Categoria arquivada. O histórico continua preservado.",
  );
}

export async function restoreCategoryAction(formData: FormData): Promise<void> {
  await requireUser();
  const id = categoryIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirectWithMessage("Categoria inválida.");
  }

  try {
    await restoreCategory(id.data);
  } catch {
    redirectWithMessage("Não foi possível reativar a categoria.");
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  redirectWithMessage("Categoria reativada.");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  await requireUser();
  const id = categoryIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirectWithMessage("Categoria inválida.");
  }

  try {
    await deleteCategory(id.data);
  } catch (error) {
    redirectWithMessage(categoryErrorMessage(error));
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  redirectWithMessage("Categoria excluída definitivamente.");
}

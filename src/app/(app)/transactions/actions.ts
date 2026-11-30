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
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "@/lib/repositories/transactions";
import {
  transactionIdSchema,
  transactionInputSchema,
} from "@/lib/validation/transaction";

function transactionErrorMessage(error: unknown): string {
  if (isDatabaseError(error) && error.code === "23514") {
    return "Os dados do lançamento não respeitam as regras de transferência ou categoria.";
  }

  if (isDatabaseError(error) && error.code === "23503") {
    return "Conta ou categoria inválida para este usuário.";
  }

  return "Não foi possível salvar o lançamento. Tente novamente.";
}

function valueOrNull(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseFormData(formData: FormData) {
  return {
    description: formData.get("description"),
    amount: formData.get("amount"),
    date: formData.get("date"),
    type: formData.get("type"),
    accountId: formData.get("accountId"),
    categoryId: valueOrNull(formData.get("categoryId")),
    transferAccountId: valueOrNull(formData.get("transferAccountId")),
  };
}

export async function createTransactionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = transactionInputSchema.safeParse(parseFormData(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revise os campos destacados.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    await createTransaction(user.id, parsed.data);
  } catch (error) {
    return { status: "error", message: transactionErrorMessage(error) };
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/accounts");
  redirect("/transactions");
}

export async function updateTransactionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const id = transactionIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    return { status: "error", message: "Lançamento inválido." };
  }

  const parsed = transactionInputSchema.safeParse(parseFormData(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revise os campos destacados.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    await updateTransaction(user.id, id.data, parsed.data);
  } catch (error) {
    return { status: "error", message: transactionErrorMessage(error) };
  }

  const isModal = formData.get("modal") === "1";

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/accounts");

  if (isModal) {
    return { status: "success", message: "Lançamento atualizado." };
  }

  const returnTo = formData.get("returnTo");
  const target =
    typeof returnTo === "string" && returnTo.startsWith("/transactions")
      ? returnTo
      : "/transactions";

  redirect(target);
}

export async function deleteTransactionAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const id = transactionIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirect("/transactions?error=Lan%C3%A7amento+inv%C3%A1lido.");
  }

  try {
    await deleteTransaction(user.id, id.data);
  } catch {
    redirect(
      `/transactions?error=${encodeURIComponent(
        "Não foi possível excluir o lançamento.",
      )}`,
    );
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/accounts");
  redirect("/transactions");
}

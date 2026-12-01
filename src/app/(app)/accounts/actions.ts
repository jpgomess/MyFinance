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
  createAccount,
  deleteAccount,
  updateAccount,
} from "@/lib/repositories/accounts";
import { accountIdSchema, accountInputSchema } from "@/lib/validation/account";
import { deleteTransactionsByAccount } from "@/lib/repositories/transactions";

function accountErrorMessage(error: unknown): string {
  if (isDatabaseError(error) && error.code === "23503") {
    return "Não é possível excluir uma conta com lançamentos. Exclua ou mova os lançamentos primeiro.";
  }

  if (isDatabaseError(error) && error.code === "23514") {
    return "Os dados da conta são inválidos.";
  }

  return "Não foi possível salvar a conta. Tente novamente.";
}

function parseFormData(formData: FormData) {
  return {
    name: formData.get("name"),
    type: formData.get("type"),
    initialBalance: formData.get("initialBalance"),
  };
}

export async function createAccountAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = accountInputSchema.safeParse(parseFormData(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revise os campos destacados.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    await createAccount(user.id, parsed.data);
  } catch (error) {
    return { status: "error", message: accountErrorMessage(error) };
  }

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  redirect("/accounts");
}

export async function updateAccountAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const id = accountIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    return { status: "error", message: "Conta inválida." };
  }

  const parsed = accountInputSchema.safeParse(parseFormData(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revise os campos destacados.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    await updateAccount(user.id, id.data, parsed.data);
  } catch (error) {
    return { status: "error", message: accountErrorMessage(error) };
  }

  revalidatePath("/accounts");
  revalidatePath("/dashboard");

  if (formData.get("modal") === "1") {
    return { status: "success", message: "Conta atualizada." };
  }

  redirect("/accounts");
}

export async function deleteAccountAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = accountIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirect("/accounts?error=Conta+inv%C3%A1lida.");
  }

  try {
    await deleteTransactionsByAccount(user.id, id.data);
    await deleteAccount(user.id, id.data);
  } catch (error) {
    const message =
      isDatabaseError(error) && error.code === "23503"
        ? "Não é possível excluir a conta porque ela ainda possui lançamentos."
        : "Não foi possível excluir a conta.";

    redirect(`/accounts?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  redirect("/accounts");
}

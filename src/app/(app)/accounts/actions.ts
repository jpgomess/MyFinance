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
  archiveAccount,
  createAccount,
  deleteAccount,
  restoreAccount,
  updateAccount,
} from "@/lib/repositories/accounts";
import { accountIdSchema, accountInputSchema } from "@/lib/validation/account";

function accountErrorMessage(error: unknown): string {
  if (isDatabaseError(error) && error.code === "23503") {
    return "Não é possível excluir uma conta com lançamentos. Arquive-a para preservar o histórico.";
  }

  if (isDatabaseError(error) && error.code === "23514") {
    return "Não é possível mover os lançamentos: há uma transferência entre as contas escolhidas.";
  }

  if (isDatabaseError(error) && error.code === "22023") {
    return "Escolha uma conta de destino ativa e diferente da origem.";
  }

  if (isDatabaseError(error) && error.code === "23505") {
    return "Já existe uma conta com esse nome.";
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

function redirectWithMessage(message: string): never {
  redirect(`/accounts?notice=${encodeURIComponent(message)}`);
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

export async function archiveAccountAction(formData: FormData): Promise<void> {
  await requireUser();
  const id = accountIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirectWithMessage("Conta inválida.");
  }

  const rawMoveTo = formData.get("moveToAccountId");
  const moveTo = accountIdSchema.safeParse(
    typeof rawMoveTo === "string" && rawMoveTo ? rawMoveTo : null,
  );

  if (typeof rawMoveTo === "string" && rawMoveTo && !moveTo.success) {
    redirectWithMessage("Conta de destino inválida.");
  }

  let moved = 0;

  try {
    moved = await archiveAccount(id.data, moveTo.success ? moveTo.data : null);
  } catch (error) {
    redirectWithMessage(accountErrorMessage(error));
  }

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");

  redirectWithMessage(
    moved > 0
      ? `Conta arquivada. ${moved} lançamento${moved === 1 ? "" : "s"} movido${moved === 1 ? "" : "s"}.`
      : "Conta arquivada. O histórico continua preservado.",
  );
}

export async function restoreAccountAction(formData: FormData): Promise<void> {
  await requireUser();
  const id = accountIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirectWithMessage("Conta inválida.");
  }

  try {
    await restoreAccount(id.data);
  } catch {
    redirectWithMessage("Não foi possível reativar a conta.");
  }

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  redirectWithMessage("Conta reativada.");
}

export async function deleteAccountAction(formData: FormData): Promise<void> {
  await requireUser();
  const id = accountIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    redirectWithMessage("Conta inválida.");
  }

  try {
    await deleteAccount(id.data);
  } catch (error) {
    redirectWithMessage(accountErrorMessage(error));
  }

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  redirectWithMessage("Conta excluída definitivamente.");
}

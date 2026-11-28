"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { isDatabaseError } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import type { ImportActionState, ImportPreview } from "@/lib/domain/import";
import { OfxParseError, parseOfx } from "@/lib/ofx/parse";
import { getAccount } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";
import {
  createImportedTransactions,
  listImportedExternalIds,
} from "@/lib/repositories/transactions";
import { importPayloadSchema } from "@/lib/validation/import";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function importErrorMessage(error: unknown): string {
  if (isDatabaseError(error) && error.code === "23514") {
    return "Uma categoria não corresponde ao tipo do lançamento. Revise as linhas e tente novamente.";
  }

  if (isDatabaseError(error) && error.code === "23503") {
    return "Conta ou categoria inválida para este usuário.";
  }

  if (isDatabaseError(error) && error.code === "23505") {
    return "Um lançamento já havia sido importado. Atualize a página e tente novamente.";
  }

  return "Não foi possível importar o extrato. Tente novamente.";
}

export async function analyzeImportAction(
  _previousState: ImportActionState,
  formData: FormData,
): Promise<ImportActionState> {
  const user = await requireUser();
  const parsedAccountId = z.uuid().safeParse(formData.get("accountId"));

  if (!parsedAccountId.success) {
    return {
      status: "error",
      message: "Selecione a conta que receberá os lançamentos.",
    };
  }

  const account = await getAccount(user.id, parsedAccountId.data);

  if (!account) {
    return {
      status: "error",
      message: "Conta não encontrada. Atualize a página e tente novamente.",
    };
  }

  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Selecione um arquivo OFX." };
  }

  if (file.size > MAX_FILE_BYTES) {
    return {
      status: "error",
      message: "O arquivo deve ter no máximo 5 MB.",
    };
  }

  let statement;

  try {
    statement = parseOfx(new Uint8Array(await file.arrayBuffer()));
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof OfxParseError
          ? error.message
          : "Não foi possível ler o arquivo. Verifique se ele é um extrato OFX válido.",
    };
  }

  if (statement.currency && statement.currency.toUpperCase() !== "BRL") {
    return {
      status: "error",
      message: `O extrato está em ${statement.currency}. A importação aceita apenas arquivos em reais (BRL).`,
    };
  }

  let existingIds: Set<string>;

  try {
    existingIds = await listImportedExternalIds(user.id, account.id);
  } catch {
    return {
      status: "error",
      message: "Não foi possível verificar os lançamentos já importados.",
    };
  }

  const seen = new Set<string>();
  const preview: ImportPreview = {
    token: randomUUID(),
    fileName: file.name.slice(0, 200) || "extrato.ofx",
    accountId: account.id,
    accountName: account.name,
    currency: statement.currency,
    periodFrom: statement.periodFrom,
    periodTo: statement.periodTo,
    ledgerBalanceCents: statement.ledgerBalanceCents,
    ignoredCount: statement.ignoredCount,
    transferCount: statement.transferCount,
    rows: statement.transactions.map((transaction, index) => {
      const duplicate =
        existingIds.has(transaction.fitId) || seen.has(transaction.fitId);

      seen.add(transaction.fitId);

      return {
        index,
        externalId: transaction.fitId,
        date: transaction.date,
        description: transaction.description,
        type: transaction.type,
        amountCents: transaction.amountCents,
        duplicate,
      };
    }),
  };

  return { status: "success", preview };
}

export async function confirmImportAction(
  _previousState: ImportActionState,
  formData: FormData,
): Promise<ImportActionState> {
  const user = await requireUser();
  const rawPayload = formData.get("payload");

  if (typeof rawPayload !== "string" || !rawPayload) {
    return {
      status: "error",
      message: "Nenhuma linha foi enviada para importação.",
    };
  }

  let payload: unknown;

  try {
    payload = JSON.parse(rawPayload);
  } catch {
    return {
      status: "error",
      message:
        "Os dados da importação estão inválidos. Analise o arquivo novamente.",
    };
  }

  const parsed = importPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Revise as categorias e os lançamentos selecionados.",
    };
  }

  const account = await getAccount(user.id, parsed.data.accountId);

  if (!account) {
    return {
      status: "error",
      message: "Conta não encontrada. Atualize a página e tente novamente.",
    };
  }

  const categories = await listCategories(user.id);
  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );

  for (const row of parsed.data.rows) {
    const category = categoryMap.get(row.categoryId);

    if (!category) {
      return {
        status: "error",
        message: "Selecione uma categoria válida para todos os lançamentos.",
      };
    }

    if (category.type !== row.type) {
      return {
        status: "error",
        message: `A categoria "${category.name}" não é do tipo ${
          row.type === "income" ? "receita" : "despesa"
        }.`,
      };
    }
  }

  let inserted: number;

  try {
    inserted = await createImportedTransactions(
      user.id,
      account.id,
      parsed.data.rows,
    );
  } catch (error) {
    return { status: "error", message: importErrorMessage(error) };
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/accounts");
  redirect(`/transactions?imported=${inserted}`);
}

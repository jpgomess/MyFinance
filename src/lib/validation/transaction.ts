import { z } from "zod";

import { isValidISODate } from "@/lib/domain/dates";
import { parseBRLToCents } from "@/lib/domain/money";
import { getTransactionRuleError } from "@/lib/domain/transaction-rules";
import { TRANSACTION_TYPES, type TransactionType } from "@/lib/domain/types";

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  income: "Receita",
  expense: "Despesa",
  transfer: "Transferência",
};

const nullableIdSchema = z
  .uuid({ error: "Identificador inválido." })
  .nullable();

export const transactionInputSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(1, { error: "Informe uma descrição." })
      .max(200, { error: "A descrição deve ter no máximo 200 caracteres." }),
    amount: z
      .string()
      .trim()
      .min(1, { error: "Informe o valor." })
      .refine((value) => parseBRLToCents(value) !== null, {
        error: "Informe um valor válido, como 1.234,56.",
      })
      .refine((value) => (parseBRLToCents(value) ?? 0) > 0, {
        error: "O valor deve ser maior que zero.",
      }),
    date: z
      .string()
      .refine(isValidISODate, { error: "Informe uma data válida." }),
    type: z.enum(TRANSACTION_TYPES, {
      error: "Selecione receita, despesa ou transferência.",
    }),
    accountId: z.uuid({ error: "Selecione a conta." }),
    categoryId: nullableIdSchema,
    transferAccountId: nullableIdSchema,
  })
  .superRefine((value, ctx) => {
    const message = getTransactionRuleError(value);

    if (!message) {
      return;
    }

    let path: (string | number)[] = ["categoryId"];

    if (value.type === "transfer") {
      path = value.categoryId ? ["categoryId"] : ["transferAccountId"];
    } else if (!value.categoryId) {
      path = ["categoryId"];
    } else if (value.transferAccountId) {
      path = ["transferAccountId"];
    }

    ctx.addIssue({ code: "custom", message, path });
  })
  .transform((value) => ({
    description: value.description,
    amountCents: parseBRLToCents(value.amount) as number,
    date: value.date,
    type: value.type,
    accountId: value.accountId,
    categoryId: value.categoryId,
    transferAccountId: value.transferAccountId,
  }));

export type TransactionInput = z.infer<typeof transactionInputSchema>;

export const transactionIdSchema = z.uuid({ error: "Lançamento inválido." });

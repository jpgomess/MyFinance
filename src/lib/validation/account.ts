import { z } from "zod";

import { parseBRLToCents } from "@/lib/domain/money";
import { ACCOUNT_TYPES, type AccountType } from "@/lib/domain/types";

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  cash: "Carteira",
  credit_card: "Cartão de crédito",
  investment: "Investimentos",
  other: "Outra",
};

export const accountInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Informe o nome da conta." })
      .max(80, { error: "O nome deve ter no máximo 80 caracteres." }),
    type: z.enum(ACCOUNT_TYPES, { error: "Selecione um tipo de conta." }),
    initialBalance: z
      .string()
      .trim()
      .min(1, { error: "Informe o saldo inicial." })
      .refine((value) => parseBRLToCents(value) !== null, {
        error: "Informe um valor válido, como 1.234,56.",
      }),
  })
  .transform((value) => ({
    name: value.name,
    type: value.type,
    initialBalanceCents: parseBRLToCents(value.initialBalance) as number,
  }));

export type AccountInput = z.infer<typeof accountInputSchema>;

export const accountIdSchema = z.uuid({ error: "Conta inválida." });

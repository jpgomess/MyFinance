import type { TransactionType } from "./types";

export type TransactionRuleInput = {
  type: TransactionType;
  accountId: string;
  categoryId: string | null;
  transferAccountId: string | null;
};

/**
 * Regras de consistência de um lançamento, independentes de UI e banco.
 * Retorna a primeira mensagem de erro encontrada ou `null` se estiver válido.
 */
export function getTransactionRuleError(
  input: TransactionRuleInput,
): string | null {
  if (input.type === "transfer") {
    if (input.categoryId) {
      return "Transferências não podem ter categoria.";
    }

    if (!input.transferAccountId) {
      return "Selecione a conta de destino da transferência.";
    }

    if (input.transferAccountId === input.accountId) {
      return "A conta de destino deve ser diferente da conta de origem.";
    }

    return null;
  }

  if (!input.categoryId) {
    return "Selecione uma categoria.";
  }

  if (input.transferAccountId) {
    return "Apenas transferências podem ter conta de destino.";
  }

  return null;
}

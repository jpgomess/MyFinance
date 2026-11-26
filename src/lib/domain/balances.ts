import type { Account, Transaction } from "./types";

type BalanceAccount = Pick<Account, "id" | "initialBalanceCents">;

type BalanceTransaction = Pick<
  Transaction,
  "type" | "accountId" | "transferAccountId" | "amountCents"
>;

/**
 * Saldo atual de uma conta:
 * saldo inicial + receitas - despesas + transferências recebidas - enviadas.
 */
export function calculateAccountBalance(
  account: BalanceAccount,
  transactions: readonly BalanceTransaction[],
): number {
  let balance = account.initialBalanceCents;

  for (const transaction of transactions) {
    if (transaction.type === "income" && transaction.accountId === account.id) {
      balance += transaction.amountCents;
    }

    if (
      transaction.type === "expense" &&
      transaction.accountId === account.id
    ) {
      balance -= transaction.amountCents;
    }

    if (transaction.type === "transfer") {
      if (transaction.accountId === account.id) {
        balance -= transaction.amountCents;
      }

      if (transaction.transferAccountId === account.id) {
        balance += transaction.amountCents;
      }
    }
  }

  return balance;
}

export function calculateAccountBalances(
  accounts: readonly BalanceAccount[],
  transactions: readonly BalanceTransaction[],
): Map<string, number> {
  const balances = new Map<string, number>();

  for (const account of accounts) {
    balances.set(account.id, calculateAccountBalance(account, transactions));
  }

  return balances;
}

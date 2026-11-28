import { describe, expect, it } from "vitest";

import { calculateAccountBalance, calculateAccountBalances } from "./balances";
import type { Transaction } from "./types";

const accountA = { id: "account-a", initialBalanceCents: 10000 };
const accountB = { id: "account-b", initialBalanceCents: 0 };

function transaction(
  overrides: Pick<Transaction, "type" | "accountId" | "amountCents"> &
    Partial<Transaction>,
): Transaction {
  return {
    id: crypto.randomUUID(),
    userId: "user-1",
    transferAccountId: null,
    categoryId: overrides.type === "transfer" ? null : "category-1",
    description: "Lançamento",
    date: "2026-11-01",
    source: "manual",
    externalId: null,
    createdAt: "2026-11-01T12:00:00Z",
    updatedAt: "2026-11-01T12:00:00Z",
    ...overrides,
  };
}

describe("calculateAccountBalance", () => {
  it("mantém o saldo inicial sem lançamentos", () => {
    expect(calculateAccountBalance(accountA, [])).toBe(10000);
  });

  it("soma receitas e subtrai despesas", () => {
    const transactions = [
      transaction({
        type: "income",
        accountId: "account-a",
        amountCents: 50000,
      }),
      transaction({
        type: "expense",
        accountId: "account-a",
        amountCents: 20000,
      }),
    ];

    expect(calculateAccountBalance(accountA, transactions)).toBe(40000);
  });

  it("move o valor entre as duas contas em uma transferência", () => {
    const transactions = [
      transaction({
        type: "transfer",
        accountId: "account-a",
        transferAccountId: "account-b",
        amountCents: 30000,
      }),
    ];

    expect(calculateAccountBalance(accountA, transactions)).toBe(-20000);
    expect(calculateAccountBalance(accountB, transactions)).toBe(30000);
  });

  it("ignora lançamentos de outras contas", () => {
    const transactions = [
      transaction({
        type: "income",
        accountId: "account-b",
        amountCents: 99999,
      }),
    ];

    expect(calculateAccountBalance(accountA, transactions)).toBe(10000);
  });

  it("calcula todas as contas de uma vez", () => {
    const transactions = [
      transaction({
        type: "income",
        accountId: "account-a",
        amountCents: 1000,
      }),
      transaction({
        type: "transfer",
        accountId: "account-a",
        transferAccountId: "account-b",
        amountCents: 500,
      }),
    ];

    const balances = calculateAccountBalances(
      [accountA, accountB],
      transactions,
    );

    expect(balances.get("account-a")).toBe(10500);
    expect(balances.get("account-b")).toBe(500);
  });
});

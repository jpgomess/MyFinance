import { describe, expect, it } from "vitest";

import { summarizeTransactions } from "./summaries";
import type { Transaction } from "./types";

function transaction(
  overrides: Partial<Transaction> &
    Pick<Transaction, "type" | "amountCents" | "categoryId">,
): Transaction {
  return {
    id: crypto.randomUUID(),
    userId: "user-1",
    accountId: "account-1",
    transferAccountId: null,
    description: "Lançamento",
    date: "2026-11-01",
    source: "manual",
    externalId: null,
    createdAt: "2026-11-01T12:00:00Z",
    updatedAt: "2026-11-01T12:00:00Z",
    ...overrides,
  };
}

describe("summarizeTransactions", () => {
  it("retorna zeros para um período vazio", () => {
    expect(summarizeTransactions([])).toEqual({
      incomeCents: 0,
      expenseCents: 0,
      balanceCents: 0,
      transactionCount: 0,
      expensesByCategory: [],
      monthCount: 1,
      months: 1,
      averageIncomeCents: 0,
      averageExpenseCents: 0,
      averageBalanceCents: 0,
      incomePerMonthCents: 0,
      expensePerMonthCents: 0,
      balancePerMonthCents: 0,
      monthlyIncomeCents: 0,
      monthlyExpenseCents: 0,
      monthlyBalanceCents: 0,
      averageMonthlyIncomeCents: 0,
      averageMonthlyExpenseCents: 0,
      averageMonthlyBalanceCents: 0,
    });
  });

  it("exclui transferências dos totais", () => {
    const summary = summarizeTransactions([
      transaction({
        type: "income",
        amountCents: 500000,
        categoryId: "salary",
      }),
      transaction({
        type: "expense",
        amountCents: 120000,
        categoryId: "food",
      }),
      transaction({
        type: "transfer",
        amountCents: 90000,
        categoryId: null,
        transferAccountId: "account-2",
      }),
    ]);

    expect(summary.incomeCents).toBe(500000);
    expect(summary.expenseCents).toBe(120000);
    expect(summary.balanceCents).toBe(380000);
    expect(summary.transactionCount).toBe(2);
    expect(summary.expensesByCategory).toEqual([
      { categoryId: "food", totalCents: 120000 },
    ]);
  });

  it("agrupa despesas por categoria em ordem decrescente", () => {
    const summary = summarizeTransactions([
      transaction({
        type: "expense",
        amountCents: 10000,
        categoryId: "food",
      }),
      transaction({
        type: "expense",
        amountCents: 25000,
        categoryId: "transport",
      }),
      transaction({
        type: "expense",
        amountCents: 5000,
        categoryId: "food",
      }),
    ]);

    expect(summary.expensesByCategory).toEqual([
      { categoryId: "transport", totalCents: 25000 },
      { categoryId: "food", totalCents: 15000 },
    ]);
  });

  it("não inclui receitas no agrupamento de despesas", () => {
    const summary = summarizeTransactions([
      transaction({
        type: "income",
        amountCents: 10000,
        categoryId: "salary",
      }),
    ]);

    expect(summary.expensesByCategory).toEqual([]);
  });
});

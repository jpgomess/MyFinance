import { describe, expect, it } from "vitest";

import {
  buildAccountBalanceEvolution,
  buildCategoryUsage,
  buildCreditCardInvoice,
  shareOfNetWorth,
} from "./account-detail";
import type { AnalyticsTransaction } from "./analytics";
import type { Transaction } from "./types";

const account = { id: "account-a", initialBalanceCents: 10000 };

function transaction(
  overrides: Pick<Transaction, "type" | "accountId" | "amountCents" | "date"> &
    Partial<Transaction>,
): Transaction {
  return {
    id: crypto.randomUUID(),
    userId: "user-1",
    transferAccountId: null,
    categoryId: overrides.type === "transfer" ? null : "category-1",
    description: "Lançamento",
    source: "manual",
    externalId: null,
    createdAt: `${overrides.date}T12:00:00Z`,
    updatedAt: `${overrides.date}T12:00:00Z`,
    ...overrides,
  };
}

function analyticsTransaction(
  overrides: Pick<
    AnalyticsTransaction,
    "type" | "amountCents" | "date" | "categoryId"
  > &
    Partial<AnalyticsTransaction>,
): AnalyticsTransaction {
  return {
    id: crypto.randomUUID(),
    accountId: "account-a",
    description: "Lançamento",
    ...overrides,
  };
}

describe("buildAccountBalanceEvolution", () => {
  it("acumula o saldo realizado mês a mês e ignora previstos", () => {
    const transactions = [
      transaction({
        type: "income",
        accountId: "account-a",
        amountCents: 5000,
        date: "2026-09-10",
      }),
      transaction({
        type: "expense",
        accountId: "account-a",
        amountCents: 2000,
        date: "2026-11-15",
      }),
      transaction({
        type: "income",
        accountId: "account-a",
        amountCents: 9999,
        date: "2026-12-20",
      }),
    ];

    const points = buildAccountBalanceEvolution(
      account,
      transactions,
      "2026-12-05",
      3,
    );

    expect(points.map((point) => point.month)).toEqual([
      "2026-10-01",
      "2026-11-01",
      "2026-12-01",
    ]);
    expect(points.map((point) => point.balanceCents)).toEqual([
      15000, 13000, 13000,
    ]);
  });

  it("inclui transferências nos dois lados", () => {
    const transactions = [
      transaction({
        type: "transfer",
        accountId: "account-a",
        transferAccountId: "account-b",
        amountCents: 3000,
        date: "2026-12-02",
      }),
    ];

    const points = buildAccountBalanceEvolution(
      account,
      transactions,
      "2026-12-05",
      1,
    );

    expect(points.at(-1)?.balanceCents).toBe(7000);
  });
});

describe("shareOfNetWorth", () => {
  it("devolve null quando o patrimônio é zero", () => {
    expect(shareOfNetWorth(0, 0)).toBeNull();
  });

  it("calcula a participação sobre o total", () => {
    expect(shareOfNetWorth(2500, 10000)).toBe(0.25);
  });
});

describe("buildCreditCardInvoice", () => {
  const range = { from: "2026-12-01", to: "2026-12-31" };
  const today = "2026-12-05";

  it("soma apenas despesas realizadas da conta no mês", () => {
    const transactions = [
      transaction({
        type: "expense",
        accountId: "account-a",
        amountCents: 1500,
        date: "2026-12-02",
      }),
      transaction({
        type: "expense",
        accountId: "account-a",
        amountCents: 2500,
        date: "2026-12-04",
      }),
      transaction({
        type: "expense",
        accountId: "account-a",
        amountCents: 9900,
        date: "2026-12-20",
      }),
      transaction({
        type: "expense",
        accountId: "account-a",
        amountCents: 7700,
        date: "2026-11-20",
      }),
      transaction({
        type: "expense",
        accountId: "account-b",
        amountCents: 8800,
        date: "2026-12-02",
      }),
      transaction({
        type: "transfer",
        accountId: "account-a",
        transferAccountId: "account-b",
        amountCents: 5000,
        date: "2026-12-03",
      }),
    ];

    const invoice = buildCreditCardInvoice(
      transactions,
      "account-a",
      range,
      today,
    );

    expect(invoice.totalCents).toBe(4000);
    expect(invoice.count).toBe(2);
  });
});

describe("buildCategoryUsage", () => {
  it("conta e soma apenas lançamentos realizados com categoria", () => {
    const usage = buildCategoryUsage(
      [
        analyticsTransaction({
          type: "expense",
          amountCents: 2000,
          date: "2026-12-01",
          categoryId: "food",
        }),
        analyticsTransaction({
          type: "expense",
          amountCents: 3000,
          date: "2026-12-04",
          categoryId: "food",
        }),
        analyticsTransaction({
          type: "expense",
          amountCents: 9000,
          date: "2026-12-20",
          categoryId: "food",
        }),
        analyticsTransaction({
          type: "transfer",
          amountCents: 7000,
          date: "2026-12-03",
          categoryId: null,
        }),
      ],
      "2026-12-05",
    );

    expect(usage.get("food")).toEqual({ count: 2, totalCents: 5000 });
  });
});

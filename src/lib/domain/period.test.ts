import { describe, expect, it } from "vitest";

import { calculateAccountBalances } from "./balances";
import {
  analyzePeriod,
  splitTransactionsByRealized,
  totalBalance,
} from "./period";
import type { AnalyticsTransaction } from "./analytics";
import type { Transaction } from "./types";

function transaction(
  overrides: Partial<Transaction> &
    Pick<Transaction, "type" | "amountCents" | "categoryId">,
): AnalyticsTransaction {
  const base: Transaction = {
    id: crypto.randomUUID(),
    userId: "user-1",
    accountId: "account-1",
    transferAccountId: null,
    description: "Lançamento",
    date: "2026-12-01",
    source: "manual",
    externalId: null,
    createdAt: "2026-12-01T12:00:00Z",
    updatedAt: "2026-12-01T12:00:00Z",
    ...overrides,
  };

  return {
    id: base.id,
    date: base.date,
    type: base.type,
    amountCents: base.amountCents,
    categoryId: base.categoryId,
    accountId: base.accountId,
    description: base.description,
  };
}

describe("splitTransactionsByRealized", () => {
  it("trata hoje como realizado e amanhã como previsto", () => {
    const today = "2026-12-03";
    const transactions = [
      transaction({
        type: "expense",
        amountCents: 1000,
        categoryId: "food",
        date: "2026-12-02",
      }),
      transaction({
        type: "income",
        amountCents: 5000,
        categoryId: "salary",
        date: "2026-12-03",
      }),
      transaction({
        type: "expense",
        amountCents: 2000,
        categoryId: "food",
        date: "2026-12-04",
      }),
    ];

    const { realized, projected } = splitTransactionsByRealized(
      transactions,
      today,
    );

    expect(realized.map((item) => item.date)).toEqual([
      "2026-12-02",
      "2026-12-03",
    ]);
    expect(projected.map((item) => item.date)).toEqual(["2026-12-04"]);
  });
});

describe("analyzePeriod", () => {
  const today = "2026-12-03";

  it("separa totais realizados e previstos e corta as séries em hoje", () => {
    const analysis = analyzePeriod(
      [
        transaction({
          type: "income",
          amountCents: 500000,
          categoryId: "salary",
          date: "2026-12-03",
        }),
        transaction({
          type: "expense",
          amountCents: 100000,
          categoryId: "food",
          date: "2026-12-02",
        }),
        transaction({
          type: "expense",
          amountCents: 200000,
          categoryId: "food",
          date: "2026-12-04",
        }),
        transaction({
          type: "income",
          amountCents: 300000,
          categoryId: "salary",
          date: "2026-12-10",
        }),
      ],
      { from: "2026-12-01", to: "2026-12-31" },
      today,
    );

    expect(analysis.hasStarted).toBe(true);
    expect(analysis.hasProjected).toBe(true);
    expect(analysis.realizedRange).toEqual({
      from: "2026-12-01",
      to: "2026-12-03",
    });
    expect(analysis.projectedRange).toEqual({
      from: "2026-12-04",
      to: "2026-12-31",
    });
    expect(analysis.realized).toMatchObject({
      incomeCents: 500000,
      expenseCents: 100000,
      balanceCents: 400000,
      transactionCount: 2,
    });
    expect(analysis.projected).toMatchObject({
      incomeCents: 300000,
      expenseCents: 200000,
      balanceCents: 100000,
      transactionCount: 2,
    });

    expect(analysis.dailySeries).toHaveLength(3);
    expect(analysis.patterns.dayCount).toBe(3);
    expect(analysis.patterns.daysWithoutExpense).toBe(2);
    expect(analysis.patterns.averageDailyExpenseCents).toBe(33333);
    expect(analysis.patterns.biggestExpenseDay).toMatchObject({
      date: "2026-12-02",
      expenseCents: 100000,
    });

    // O gráfico de padrões não recebe a despesa prevista de 04/12.
    expect(
      analysis.weekdays.reduce((total, day) => total + day.totalCents, 0),
    ).toBe(100000);
  });

  it("mantém a invariante realizado + previsto = total do intervalo", () => {
    const transactions = [
      transaction({
        type: "income",
        amountCents: 500000,
        categoryId: "salary",
        date: "2026-12-03",
      }),
      transaction({
        type: "expense",
        amountCents: 100000,
        categoryId: "food",
        date: "2026-12-02",
      }),
      transaction({
        type: "expense",
        amountCents: 200000,
        categoryId: "food",
        date: "2026-12-04",
      }),
    ];
    const analysis = analyzePeriod(
      transactions,
      { from: "2026-12-01", to: "2026-12-31" },
      today,
    );

    const total = analyzePeriod(
      transactions,
      { from: "2026-12-01", to: "2026-12-31" },
      "2027-01-01",
    ).realized;

    expect(analysis.realized.incomeCents + analysis.projected.incomeCents).toBe(
      total.incomeCents,
    );
    expect(
      analysis.realized.expenseCents + analysis.projected.expenseCents,
    ).toBe(total.expenseCents);
    expect(
      analysis.realized.balanceCents + analysis.projected.balanceCents,
    ).toBe(total.balanceCents);
  });

  it("não menciona previsão em um período passado", () => {
    const analysis = analyzePeriod(
      [
        transaction({
          type: "expense",
          amountCents: 100000,
          categoryId: "food",
          date: "2026-11-10",
        }),
        transaction({
          type: "expense",
          amountCents: 200000,
          categoryId: "food",
          date: "2026-12-10",
        }),
      ],
      { from: "2026-11-01", to: "2026-11-30" },
      today,
    );

    expect(analysis.hasProjected).toBe(false);
    expect(analysis.projectedRange).toBeNull();
    expect(analysis.projected.transactionCount).toBe(0);
    expect(analysis.realized.expenseCents).toBe(100000);
  });

  it("trata um período inteiramente futuro como ainda não iniciado", () => {
    const analysis = analyzePeriod(
      [
        transaction({
          type: "expense",
          amountCents: 30000,
          categoryId: "food",
          date: "2026-12-12",
        }),
      ],
      { from: "2026-12-10", to: "2026-12-20" },
      today,
    );

    expect(analysis.hasStarted).toBe(false);
    expect(analysis.realizedRange).toBeNull();
    expect(analysis.projectedRange).toEqual({
      from: "2026-12-10",
      to: "2026-12-20",
    });
    expect(analysis.realized.transactionCount).toBe(0);
    expect(analysis.projected.expenseCents).toBe(30000);
    expect(analysis.dailySeries).toEqual([]);
    expect(analysis.patterns).toMatchObject({
      dayCount: 0,
      averageDailyExpenseCents: 0,
      daysWithoutExpense: 0,
      biggestExpenseDay: null,
    });
  });

  it("ignora lançamentos fora do intervalo recebido", () => {
    const analysis = analyzePeriod(
      [
        transaction({
          type: "expense",
          amountCents: 100000,
          categoryId: "food",
          date: "2026-11-30",
        }),
        transaction({
          type: "expense",
          amountCents: 30000,
          categoryId: "food",
          date: "2026-12-02",
        }),
        transaction({
          type: "expense",
          amountCents: 20000,
          categoryId: "food",
          date: "2027-01-02",
        }),
      ],
      { from: "2026-12-01", to: "2026-12-31" },
      today,
    );

    expect(analysis.realized.expenseCents).toBe(30000);
    expect(analysis.projected.transactionCount).toBe(0);
  });

  it("divide a média diária pelos dias decorridos, não pelo mês inteiro", () => {
    const analysis = analyzePeriod(
      [
        transaction({
          type: "expense",
          amountCents: 90000,
          categoryId: "food",
          date: "2026-11-25",
        }),
        transaction({
          type: "expense",
          amountCents: 60000,
          categoryId: "food",
          date: "2026-12-04",
        }),
      ],
      { from: "2026-11-25", to: "2026-12-10" },
      today,
    );

    // 25/11 a 03/12 = 9 dias decorridos; a despesa de 04/12 é prevista.
    expect(analysis.patterns.dayCount).toBe(9);
    expect(analysis.patterns.averageDailyExpenseCents).toBe(10000);
  });

  it("produz o mesmo saldo realizado que a tela de Contas", () => {
    const accounts = [{ id: "account-1", initialBalanceCents: 100000 }];
    const transactions = [
      transaction({
        type: "income",
        amountCents: 50000,
        categoryId: "salary",
        date: "2026-12-03",
      }),
      transaction({
        type: "expense",
        amountCents: 20000,
        categoryId: "food",
        date: "2026-12-04",
      }),
    ];

    const analysis = analyzePeriod(
      transactions,
      { from: "2026-12-01", to: "2026-12-31" },
      today,
    );
    const { realized } = splitTransactionsByRealized(transactions, today);
    const accountBalances = calculateAccountBalances(
      accounts,
      realized.map((item) => ({ ...item, transferAccountId: null })),
    );

    expect(totalBalance(accountBalances)).toBe(150000);
    expect(
      analysis.realized.incomeCents - analysis.realized.expenseCents + 100000,
    ).toBe(totalBalance(accountBalances));
  });
});

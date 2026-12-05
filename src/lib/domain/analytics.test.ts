import { describe, expect, it } from "vitest";

import {
  buildCategoryBreakdown,
  buildDailySeries,
  buildInsights,
  buildMonthlySeries,
  buildWeekdayBreakdown,
  comparePeriods,
  previousPeriodRange,
  savingsRate,
  topTransactions,
  type AnalyticsTransaction,
  type CategoryBreakdownItem,
  type WeekdayPoint,
} from "./analytics";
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
    date: "2026-11-01",
    source: "manual",
    externalId: null,
    createdAt: "2026-11-01T12:00:00Z",
    updatedAt: "2026-11-01T12:00:00Z",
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

function weekdayPoint(
  weekday: number,
  label: string,
  totalCents: number,
): WeekdayPoint {
  return {
    weekday,
    label,
    shortLabel: label.slice(0, 3),
    totalCents,
    transactionCount: 1,
    averageCents: totalCents,
  };
}

describe("previousPeriodRange", () => {
  it("usa o mês-calendário anterior para um mês inteiro", () => {
    expect(
      previousPeriodRange({ from: "2026-11-01", to: "2026-11-30" }),
    ).toEqual({ from: "2026-10-01", to: "2026-10-31" });
  });

  it("preserva a quantidade de meses em intervalos de vários meses", () => {
    expect(
      previousPeriodRange({ from: "2026-09-01", to: "2026-11-30" }),
    ).toEqual({ from: "2026-06-01", to: "2026-08-31" });
  });

  it("usa uma janela de mesma duração em períodos personalizados", () => {
    expect(
      previousPeriodRange({ from: "2026-11-10", to: "2026-11-20" }),
    ).toEqual({ from: "2026-10-30", to: "2026-11-09" });
  });
});

describe("buildMonthlySeries", () => {
  it("preenche todos os meses e ignora transferências", () => {
    const series = buildMonthlySeries(
      [
        transaction({
          type: "income",
          amountCents: 500000,
          categoryId: "salary",
          date: "2026-09-05",
        }),
        transaction({
          type: "transfer",
          amountCents: 90000,
          categoryId: null,
          date: "2026-10-10",
        }),
        transaction({
          type: "expense",
          amountCents: 120000,
          categoryId: "food",
          date: "2026-11-20",
        }),
      ],
      { from: "2026-09-01", to: "2026-11-30" },
    );

    expect(series).toHaveLength(3);
    expect(series.map((point) => point.month)).toEqual([
      "2026-09",
      "2026-10",
      "2026-11",
    ]);
    expect(series[0]).toMatchObject({
      incomeCents: 500000,
      expenseCents: 0,
      balanceCents: 500000,
    });
    expect(series[1]).toMatchObject({
      incomeCents: 0,
      expenseCents: 0,
      balanceCents: 0,
    });
    expect(series[2]).toMatchObject({
      incomeCents: 0,
      expenseCents: 120000,
      balanceCents: -120000,
    });
  });
});

describe("buildDailySeries", () => {
  it("preenche todos os dias do intervalo", () => {
    const series = buildDailySeries(
      [
        transaction({
          type: "expense",
          amountCents: 15000,
          categoryId: "food",
          date: "2026-11-02",
        }),
      ],
      { from: "2026-11-01", to: "2026-11-03" },
    );

    expect(series).toHaveLength(3);
    expect(series[1]).toMatchObject({
      date: "2026-11-02",
      expenseCents: 15000,
      balanceCents: -15000,
    });
    expect(series[0].expenseCents).toBe(0);
    expect(series[2].expenseCents).toBe(0);
  });
});

describe("buildCategoryBreakdown", () => {
  it("calcula total, participação e ticket médio", () => {
    const breakdown = buildCategoryBreakdown(
      [
        transaction({
          type: "expense",
          amountCents: 10000,
          categoryId: "food",
        }),
        transaction({
          type: "expense",
          amountCents: 30000,
          categoryId: "food",
        }),
        transaction({
          type: "expense",
          amountCents: 20000,
          categoryId: "transport",
        }),
        transaction({
          type: "income",
          amountCents: 500000,
          categoryId: "salary",
        }),
        transaction({
          type: "transfer",
          amountCents: 70000,
          categoryId: null,
        }),
      ],
      "expense",
    );

    expect(breakdown).toEqual([
      {
        categoryId: "food",
        totalCents: 40000,
        transactionCount: 2,
        averageCents: 20000,
        share: 40000 / 60000,
      },
      {
        categoryId: "transport",
        totalCents: 20000,
        transactionCount: 1,
        averageCents: 20000,
        share: 20000 / 60000,
      },
    ]);
  });

  it("agrupa lançamentos sem categoria", () => {
    const breakdown = buildCategoryBreakdown(
      [
        transaction({
          type: "expense",
          amountCents: 5000,
          categoryId: null,
        }),
      ],
      "expense",
    );

    expect(breakdown[0]).toMatchObject({
      categoryId: null,
      totalCents: 5000,
      share: 1,
    });
  });
});

describe("buildWeekdayBreakdown", () => {
  it("calcula a média por ocorrência de cada dia da semana", () => {
    const weekdays = buildWeekdayBreakdown(
      [
        transaction({
          type: "expense",
          amountCents: 10000,
          categoryId: "food",
          date: "2026-11-02",
        }),
        transaction({
          type: "expense",
          amountCents: 5000,
          categoryId: "food",
          date: "2026-11-06",
        }),
      ],
      { from: "2026-11-01", to: "2026-11-07" },
    );

    expect(weekdays).toHaveLength(7);
    expect(weekdays[1]).toMatchObject({
      label: "Segunda",
      totalCents: 10000,
      transactionCount: 1,
      averageCents: 10000,
    });
    expect(weekdays[5]).toMatchObject({
      label: "Sexta",
      totalCents: 5000,
      transactionCount: 1,
      averageCents: 5000,
    });
    expect(weekdays[0]).toMatchObject({ totalCents: 0, averageCents: 0 });
  });

  it("ignora lançamentos fora do intervalo recebido", () => {
    const weekdays = buildWeekdayBreakdown(
      [
        transaction({
          type: "expense",
          amountCents: 10000,
          categoryId: "food",
          date: "2026-10-31",
        }),
        transaction({
          type: "expense",
          amountCents: 5000,
          categoryId: "food",
          date: "2026-11-03",
        }),
        transaction({
          type: "expense",
          amountCents: 20000,
          categoryId: "food",
          date: "2026-12-04",
        }),
      ],
      { from: "2026-11-01", to: "2026-11-07" },
    );

    expect(weekdays.reduce((total, day) => total + day.totalCents, 0)).toBe(
      5000,
    );
  });
});

describe("topTransactions", () => {
  it("ordena por valor, limita e exclui outros tipos", () => {
    const top = topTransactions(
      [
        transaction({
          type: "expense",
          amountCents: 10000,
          categoryId: "food",
          description: "Mercado",
        }),
        transaction({
          type: "expense",
          amountCents: 30000,
          categoryId: "travel",
          description: "Passagem",
        }),
        transaction({
          type: "income",
          amountCents: 90000,
          categoryId: "salary",
          description: "Salário",
        }),
        transaction({
          type: "transfer",
          amountCents: 50000,
          categoryId: null,
          description: "Transferência",
        }),
      ],
      { type: "expense", limit: 1 },
    );

    expect(top).toHaveLength(1);
    expect(top[0]).toMatchObject({
      description: "Passagem",
      amountCents: 30000,
    });
  });
});

describe("comparePeriods", () => {
  it("calcula delta e percentual sobre o período anterior", () => {
    expect(comparePeriods(120000, 100000)).toEqual({
      currentCents: 120000,
      previousCents: 100000,
      deltaCents: 20000,
      changePct: 0.2,
    });
  });

  it("retorna sem base quando o período anterior é zero", () => {
    expect(comparePeriods(120000, 0)).toMatchObject({
      deltaCents: 120000,
      changePct: null,
    });
  });
});

describe("savingsRate", () => {
  it("calcula a taxa e trata receita zero", () => {
    expect(savingsRate(100000, 80000)).toBeCloseTo(0.2);
    expect(savingsRate(100000, 120000)).toBeCloseTo(-0.2);
    expect(savingsRate(0, 1000)).toBeNull();
  });
});

describe("buildInsights", () => {
  const expensesByCategory: CategoryBreakdownItem[] = [
    {
      categoryId: "food",
      totalCents: 60000,
      transactionCount: 2,
      averageCents: 30000,
      share: 0.6,
    },
    {
      categoryId: "transport",
      totalCents: 40000,
      transactionCount: 1,
      averageCents: 40000,
      share: 0.4,
    },
  ];
  const weekdays = [
    weekdayPoint(0, "Domingo", 1000),
    weekdayPoint(1, "Segunda", 1000),
    weekdayPoint(2, "Terça", 1000),
    weekdayPoint(3, "Quarta", 1000),
    weekdayPoint(4, "Quinta", 1000),
    weekdayPoint(5, "Sexta", 100000),
    weekdayPoint(6, "Sábado", 1000),
  ];

  it("gera insights priorizados quando há dados suficientes", () => {
    const insights = buildInsights({
      range: { from: "2026-11-01", to: "2026-11-30" },
      current: {
        incomeCents: 200000,
        expenseCents: 100000,
        balanceCents: 100000,
      },
      previous: {
        incomeCents: 200000,
        expenseCents: 80000,
        balanceCents: 120000,
      },
      expensesByCategory,
      categoryNames: new Map([
        ["food", "Alimentação"],
        ["transport", "Transporte"],
      ]),
      topExpenses: [
        {
          id: "expense-1",
          date: "2026-11-12",
          description: "Mercado",
          amountCents: 40000,
          categoryId: "food",
        },
      ],
      weekdays,
      dayCount: 30,
    });

    expect(insights.map((insight) => insight.id)).toEqual([
      "savings-rate",
      "expense-change",
      "category-concentration",
      "largest-expense",
      "weekday-pattern",
    ]);
    expect(insights[0].tone).toBe("positive");
    expect(insights[1].tone).toBe("attention");
    expect(insights[2].tone).toBe("attention");
    expect(insights[2].href).toContain("categoryId=food");
    expect(insights[3].description).toContain("12/11/2026");
  });

  it("não inventa insights sem base de dados", () => {
    const insights = buildInsights({
      range: { from: "2026-11-01", to: "2026-11-30" },
      current: { incomeCents: 0, expenseCents: 0, balanceCents: 0 },
      previous: null,
      expensesByCategory: [],
      categoryNames: new Map(),
      topExpenses: [],
      weekdays: [],
      dayCount: 30,
    });

    expect(insights).toEqual([]);
  });

  it("omite comparação quando o período anterior não tem despesas", () => {
    const insights = buildInsights({
      range: { from: "2026-11-01", to: "2026-11-30" },
      current: {
        incomeCents: 100000,
        expenseCents: 50000,
        balanceCents: 50000,
      },
      previous: {
        incomeCents: 0,
        expenseCents: 0,
        balanceCents: 0,
      },
      expensesByCategory: [],
      categoryNames: new Map(),
      topExpenses: [],
      weekdays: [],
      dayCount: 30,
    });

    expect(insights.map((insight) => insight.id)).not.toContain(
      "expense-change",
    );
  });
});

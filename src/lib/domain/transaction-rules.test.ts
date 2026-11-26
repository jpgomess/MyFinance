import { describe, expect, it } from "vitest";

import { getTransactionRuleError } from "./transaction-rules";

describe("getTransactionRuleError", () => {
  it("aceita despesa com categoria", () => {
    expect(
      getTransactionRuleError({
        type: "expense",
        accountId: "a",
        categoryId: "c",
        transferAccountId: null,
      }),
    ).toBeNull();
  });

  it("aceita receita com categoria", () => {
    expect(
      getTransactionRuleError({
        type: "income",
        accountId: "a",
        categoryId: "c",
        transferAccountId: null,
      }),
    ).toBeNull();
  });

  it("exige categoria em receita/despesa", () => {
    expect(
      getTransactionRuleError({
        type: "expense",
        accountId: "a",
        categoryId: null,
        transferAccountId: null,
      }),
    ).toBe("Selecione uma categoria.");
  });

  it("aceita transferência entre contas distintas sem categoria", () => {
    expect(
      getTransactionRuleError({
        type: "transfer",
        accountId: "a",
        categoryId: null,
        transferAccountId: "b",
      }),
    ).toBeNull();
  });

  it("exige conta de destino na transferência", () => {
    expect(
      getTransactionRuleError({
        type: "transfer",
        accountId: "a",
        categoryId: null,
        transferAccountId: null,
      }),
    ).toBe("Selecione a conta de destino da transferência.");
  });

  it("rejeita transferência para a mesma conta", () => {
    expect(
      getTransactionRuleError({
        type: "transfer",
        accountId: "a",
        categoryId: null,
        transferAccountId: "a",
      }),
    ).toBe("A conta de destino deve ser diferente da conta de origem.");
  });

  it("rejeita categoria em transferência", () => {
    expect(
      getTransactionRuleError({
        type: "transfer",
        accountId: "a",
        categoryId: "c",
        transferAccountId: "b",
      }),
    ).toBe("Transferências não podem ter categoria.");
  });

  it("rejeita conta de destino em receita/despesa", () => {
    expect(
      getTransactionRuleError({
        type: "income",
        accountId: "a",
        categoryId: "c",
        transferAccountId: "b",
      }),
    ).toBe("Apenas transferências podem ter conta de destino.");
  });
});

import { describe, expect, it } from "vitest";

import {
  canDeletePermanently,
  validateAccountMove,
  validateCategoryMerge,
} from "./lifecycle";

describe("validateAccountMove", () => {
  const base = {
    sourceId: "account-a",
    targetId: "account-b",
    targetArchived: false,
    hasTransfersBetween: false,
  };

  it("aceita destino ativo e diferente", () => {
    expect(validateAccountMove(base)).toEqual({ ok: true });
  });

  it("rejeita a própria conta como destino", () => {
    expect(validateAccountMove({ ...base, targetId: "account-a" })).toEqual({
      ok: false,
      error: "same-target",
    });
  });

  it("rejeita destino arquivado", () => {
    expect(validateAccountMove({ ...base, targetArchived: true })).toEqual({
      ok: false,
      error: "target-archived",
    });
  });

  it("rejeita mover transferências entre as duas contas", () => {
    expect(validateAccountMove({ ...base, hasTransfersBetween: true })).toEqual(
      { ok: false, error: "transfer-conflict" },
    );
  });
});

describe("validateCategoryMerge", () => {
  const base = {
    sourceId: "category-a",
    targetId: "category-b",
    sourceType: "expense",
    targetType: "expense",
    targetArchived: false,
  };

  it("aceita categorias do mesmo tipo", () => {
    expect(validateCategoryMerge(base)).toEqual({ ok: true });
  });

  it("rejeita a própria categoria como destino", () => {
    expect(validateCategoryMerge({ ...base, targetId: "category-a" })).toEqual({
      ok: false,
      error: "same-target",
    });
  });

  it("rejeita categoria arquivada como destino", () => {
    expect(validateCategoryMerge({ ...base, targetArchived: true })).toEqual({
      ok: false,
      error: "target-archived",
    });
  });

  it("rejeita misturar receita com despesa", () => {
    expect(validateCategoryMerge({ ...base, targetType: "income" })).toEqual({
      ok: false,
      error: "incompatible-type",
    });
  });
});

describe("canDeletePermanently", () => {
  it("só permite exclusão definitiva sem lançamentos", () => {
    expect(canDeletePermanently(0)).toBe(true);
    expect(canDeletePermanently(1)).toBe(false);
    expect(canDeletePermanently(96)).toBe(false);
  });
});

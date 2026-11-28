import { describe, expect, it } from "vitest";

import { importPayloadSchema } from "./import";

const validRow = {
  externalId: "fitid-1",
  date: "2026-03-02",
  description: "Mercado Exemplo",
  type: "expense" as const,
  amountCents: 11715,
  categoryId: "11111111-2222-4333-8444-555555555555",
};

const validPayload = {
  accountId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
  rows: [validRow],
};

describe("importPayloadSchema", () => {
  it("aceita um payload válido", () => {
    expect(importPayloadSchema.safeParse(validPayload).success).toBe(true);
  });

  it("rejeita lista vazia", () => {
    const result = importPayloadSchema.safeParse({
      ...validPayload,
      rows: [],
    });

    expect(result.success).toBe(false);
  });

  it("rejeita externalId duplicado", () => {
    const result = importPayloadSchema.safeParse({
      ...validPayload,
      rows: [validRow, { ...validRow, description: "Outra" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejeita data inválida", () => {
    const result = importPayloadSchema.safeParse({
      ...validPayload,
      rows: [{ ...validRow, date: "2026-02-31" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejeita valor zero ou negativo", () => {
    for (const amountCents of [0, -10]) {
      const result = importPayloadSchema.safeParse({
        ...validPayload,
        rows: [{ ...validRow, amountCents }],
      });

      expect(result.success).toBe(false);
    }
  });

  it("rejeita categoria ausente", () => {
    const result = importPayloadSchema.safeParse({
      ...validPayload,
      rows: [{ ...validRow, categoryId: "" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejeita conta inválida", () => {
    const result = importPayloadSchema.safeParse({
      ...validPayload,
      accountId: "nao-e-uuid",
    });

    expect(result.success).toBe(false);
  });

  it("rejeita tipo inválido", () => {
    const result = importPayloadSchema.safeParse({
      ...validPayload,
      rows: [{ ...validRow, type: "transfer" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejeita mais de 1.000 linhas", () => {
    const result = importPayloadSchema.safeParse({
      ...validPayload,
      rows: Array.from({ length: 1001 }, (_, index) => ({
        ...validRow,
        externalId: `fitid-${index}`,
      })),
    });

    expect(result.success).toBe(false);
  });
});

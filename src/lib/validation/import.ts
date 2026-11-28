import { z } from "zod";

import { isValidISODate } from "@/lib/domain/dates";

const importRowSchema = z.object({
  externalId: z
    .string()
    .trim()
    .min(1, { error: "Identificador da transação ausente." })
    .max(255, { error: "Identificador da transação muito longo." }),
  date: z.string().trim().refine(isValidISODate, { error: "Data inválida." }),
  description: z
    .string()
    .trim()
    .min(1, { error: "Informe uma descrição." })
    .max(200, { error: "A descrição deve ter no máximo 200 caracteres." }),
  type: z.enum(["income", "expense"], {
    error: "Tipo de lançamento inválido.",
  }),
  amountCents: z
    .number({ error: "Valor inválido." })
    .int({ error: "Valor inválido." })
    .positive({ error: "O valor deve ser maior que zero." })
    .refine((value) => Number.isSafeInteger(value), {
      error: "Valor inválido.",
    }),
  categoryId: z.uuid({ error: "Selecione uma categoria." }),
});

export const importPayloadSchema = z
  .object({
    accountId: z.uuid({ error: "Conta inválida." }),
    rows: z
      .array(importRowSchema)
      .min(1, { error: "Selecione ao menos um lançamento para importar." })
      .max(1000, { error: "Importe no máximo 1.000 lançamentos por vez." }),
  })
  .superRefine((value, context) => {
    const seen = new Set<string>();

    value.rows.forEach((row, index) => {
      if (seen.has(row.externalId)) {
        context.addIssue({
          code: "custom",
          message: "Esta transação aparece mais de uma vez no arquivo.",
          path: ["rows", index, "externalId"],
        });
      }

      seen.add(row.externalId);
    });
  });

export type ImportPayloadInput = z.infer<typeof importPayloadSchema>;

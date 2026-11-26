import { z } from "zod";

import { CATEGORY_TYPES, type CategoryType } from "@/lib/domain/types";

export const CATEGORY_TYPE_LABELS: Record<CategoryType, string> = {
  income: "Receita",
  expense: "Despesa",
};

export const categoryInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Informe o nome da categoria." })
      .max(60, { error: "O nome deve ter no máximo 60 caracteres." }),
    type: z.enum(CATEGORY_TYPES, { error: "Selecione receita ou despesa." }),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, {
        error: "Escolha uma cor no formato hexadecimal.",
      }),
  })
  .transform((value) => ({
    name: value.name,
    type: value.type,
    color: value.color.toLowerCase(),
  }));

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const categoryIdSchema = z.uuid({ error: "Categoria inválida." });

import { z } from "zod";

import { CATEGORY_COLOR_VALUES } from "@/lib/domain/category-palette";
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
      .toLowerCase()
      .pipe(
        z.enum(CATEGORY_COLOR_VALUES, {
          error: "Escolha uma cor da paleta de categorias.",
        }),
      ),
  })
  .transform((value) => ({
    name: value.name,
    type: value.type,
    color: value.color,
  }));

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const categoryIdSchema = z.uuid({ error: "Categoria inválida." });

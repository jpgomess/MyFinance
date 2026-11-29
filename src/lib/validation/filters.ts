import { z } from "zod";

import { isValidISODate } from "@/lib/domain/dates";
import { TRANSACTION_TYPES } from "@/lib/domain/types";

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => !value || isValidISODate(value), {
    error: "Data inválida.",
  });

const optionalUuid = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => !value || z.uuid().safeParse(value).success, {
    error: "Identificador inválido.",
  });

const optionalDescription = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => !value || value.length <= 200, {
    error: "A descrição deve ter no máximo 200 caracteres.",
  });

const optionalType = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine(
    (value) =>
      !value || (TRANSACTION_TYPES as readonly string[]).includes(value),
    { error: "Tipo inválido." },
  );

const optionalPositiveInt = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine(
    (value) => !value || (/^\d+$/.test(value) && Number(value) > 0),
    { error: "Número de página inválido." },
  )
  .transform((value) => (value ? Number(value) : undefined));

const optionalPageSize = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine(
    (value) =>
      !value || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 200),
    { error: "Quantidade por página inválida (1 a 200)." },
  )
  .transform((value) => (value ? Number(value) : undefined));

const SORT_FIELDS = ["date", "description", "type", "account", "category", "amount"] as const;

const optionalSortBy = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine(
    (value) => !value || (SORT_FIELDS as readonly string[]).includes(value),
    { error: "Campo de ordenação inválido." },
  );

const optionalSortDir = z
  .string()
  .trim()
  .toLowerCase()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine(
    (value) => !value || value === "asc" || value === "desc",
    { error: "Direção de ordenação inválida." },
  )
  .transform((value) =>
    value === "asc" ? "asc" : value === "desc" ? "desc" : undefined,
  );

export const transactionFilterSchema = z
  .object({
    from: optionalDate,
    to: optionalDate,
    accountId: optionalUuid,
    categoryId: optionalUuid,
    description: optionalDescription,
    type: optionalType,
    page: optionalPositiveInt,
    pageSize: optionalPageSize,
    limit: optionalPageSize,
    sortBy: optionalSortBy,
    sortDir: optionalSortDir,
    sort: optionalSortBy,
    dir: optionalSortDir,
    orderBy: optionalSortBy,
    orderDir: optionalSortDir,
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    error: "A data inicial deve ser anterior à final.",
    path: ["from"],
  });

export type TransactionFilters = z.infer<typeof transactionFilterSchema>;

export function firstQueryParam(
  value: string | string[] | undefined,
): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;

  return first?.trim() || undefined;
}

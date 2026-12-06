/**
 * Regras puras do ciclo de vida de contas e categorias.
 *
 * A UI e os repositórios compartilham estes validadores antes de qualquer
 * escrita. O banco repete as checagens nas RPCs como última barreira.
 */

export type LifecycleError =
  "same-target" | "target-archived" | "incompatible-type" | "transfer-conflict";

export type LifecycleValidation =
  { ok: true } | { ok: false; error: LifecycleError };

export const LIFECYCLE_ERROR_MESSAGES: Record<LifecycleError, string> = {
  "same-target": "Escolha um destino diferente da origem.",
  "target-archived":
    "O destino precisa estar ativo. Reative-o antes de mover os lançamentos.",
  "incompatible-type": "O destino precisa ser do mesmo tipo da origem.",
  "transfer-conflict":
    "Há transferências entre as duas contas. Mova esses lançamentos separadamente antes.",
};

export function validateAccountMove({
  sourceId,
  targetId,
  targetArchived,
  hasTransfersBetween,
}: {
  sourceId: string;
  targetId: string;
  targetArchived: boolean;
  hasTransfersBetween: boolean;
}): LifecycleValidation {
  if (sourceId === targetId) {
    return { ok: false, error: "same-target" };
  }

  if (targetArchived) {
    return { ok: false, error: "target-archived" };
  }

  if (hasTransfersBetween) {
    return { ok: false, error: "transfer-conflict" };
  }

  return { ok: true };
}

export function validateCategoryMerge({
  sourceId,
  targetId,
  sourceType,
  targetType,
  targetArchived,
}: {
  sourceId: string;
  targetId: string;
  sourceType: string;
  targetType: string;
  targetArchived: boolean;
}): LifecycleValidation {
  if (sourceId === targetId) {
    return { ok: false, error: "same-target" };
  }

  if (targetArchived) {
    return { ok: false, error: "target-archived" };
  }

  if (sourceType !== targetType) {
    return { ok: false, error: "incompatible-type" };
  }

  return { ok: true };
}

/** Exclusão definitiva só é permitida quando a entidade não tem histórico. */
export function canDeletePermanently(transactionCount: number): boolean {
  return transactionCount === 0;
}

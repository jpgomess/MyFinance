"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Archive, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatCentsBRL } from "@/lib/domain/money";
import type { CategoryType } from "@/lib/domain/types";

import { archiveCategoryAction } from "./actions";

export function ArchiveCategoryButton({
  category,
  targetOptions,
  usage,
  transactionCount,
}: {
  category: { id: string; name: string; type: CategoryType };
  targetOptions: Array<{ id: string; name: string }>;
  usage: { count: number; totalCents: number };
  transactionCount: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [mergeInto, setMergeInto] = useState("");

  function close() {
    setOpen(false);
    setMergeInto("");
  }

  function handleSubmit() {
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <form ref={formRef} action={archiveCategoryAction}>
        <input type="hidden" name="id" value={category.id} />
        <input type="hidden" name="mergeIntoCategoryId" value={mergeInto} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setOpen(true)}
          aria-label={`Arquivar ${category.name}`}
        >
          <Archive className="size-4" />
          <span className="sr-only">Arquivar</span>
        </Button>

        {open && typeof document !== "undefined"
          ? createPortal(
              <div
                className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby={`archive-category-title-${category.id}`}
              >
                <div className="bg-background w-full max-w-lg space-y-4 rounded-lg border p-6 shadow-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h2
                        id={`archive-category-title-${category.id}`}
                        className="text-lg font-semibold"
                      >
                        Arquivar categoria
                      </h2>
                      <p className="text-muted-foreground text-sm">
                        &quot;{category.name}&quot; sai das listas e seletores.
                        {transactionCount > 0
                          ? ` Ela tem ${transactionCount} lançamento${
                              transactionCount === 1 ? "" : "s"
                            } no histórico; os realizados somam ${formatCentsBRL(
                              usage.totalCents,
                            )}. Todos continuam preservados.`
                          : " Ela não tem lançamentos."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={close}
                      className="text-muted-foreground hover:text-foreground"
                      aria-label="Fechar"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {transactionCount > 0 && targetOptions.length > 0 ? (
                    <div className="space-y-2">
                      <label
                        htmlFor={`merge-into-category-${category.id}`}
                        className="text-sm font-medium"
                      >
                        Mesclar lançamentos em outra categoria (opcional)
                      </label>
                      <select
                        id={`merge-into-category-${category.id}`}
                        value={mergeInto}
                        onChange={(event) => setMergeInto(event.target.value)}
                        className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
                      >
                        <option value="">
                          Não mesclar — manter o histórico nesta categoria
                        </option>
                        {targetOptions.map((target) => (
                          <option key={target.id} value={target.id}>
                            {target.name}
                          </option>
                        ))}
                      </select>
                      <p className="text-muted-foreground text-xs">
                        Mesclar move os lançamentos e arquiva esta categoria na
                        mesma operação. Só categorias do mesmo tipo aparecem
                        aqui.
                      </p>
                    </div>
                  ) : null}

                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" onClick={close}>
                      Cancelar
                    </Button>
                    <Button type="button" onClick={handleSubmit}>
                      Arquivar categoria
                    </Button>
                  </div>
                </div>
              </div>,
              document.body,
            )
          : null}
      </form>
    </>
  );
}

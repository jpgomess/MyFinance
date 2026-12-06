"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Archive, X } from "lucide-react";

import { Button } from "@/components/ui/button";

import { archiveAccountAction } from "./actions";

export function ArchiveAccountButton({
  account,
  targetOptions,
  conflictAccountIds,
  transactionCount,
}: {
  account: { id: string; name: string };
  targetOptions: Array<{ id: string; name: string }>;
  conflictAccountIds: string[];
  transactionCount: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [moveTo, setMoveTo] = useState("");

  const hasTransactions = transactionCount > 0;
  const conflicts = new Set(conflictAccountIds);
  const moveConflict = moveTo !== "" && conflicts.has(moveTo);

  function close() {
    setOpen(false);
    setMoveTo("");
  }

  function handleSubmit() {
    if (moveConflict) {
      return;
    }

    formRef.current?.requestSubmit();
  }

  return (
    <>
      <form ref={formRef} action={archiveAccountAction}>
        <input type="hidden" name="id" value={account.id} />
        <input type="hidden" name="moveToAccountId" value={moveTo} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setOpen(true)}
          aria-label={`Arquivar ${account.name}`}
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
                aria-labelledby={`archive-account-title-${account.id}`}
              >
                <div className="bg-background w-full max-w-lg space-y-4 rounded-lg border p-6 shadow-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h2
                        id={`archive-account-title-${account.id}`}
                        className="text-lg font-semibold"
                      >
                        Arquivar conta
                      </h2>
                      <p className="text-muted-foreground text-sm">
                        &quot;{account.name}&quot; sai das listas, seletores e
                        do patrimônio atual.{" "}
                        {hasTransactions
                          ? `Os ${transactionCount} lançamentos continuam preservados no histórico.`
                          : "A conta não tem lançamentos."}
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

                  {hasTransactions && targetOptions.length > 0 ? (
                    <div className="space-y-2">
                      <label
                        htmlFor={`move-to-account-${account.id}`}
                        className="text-sm font-medium"
                      >
                        Mover lançamentos antes de arquivar (opcional)
                      </label>
                      <select
                        id={`move-to-account-${account.id}`}
                        value={moveTo}
                        onChange={(event) => setMoveTo(event.target.value)}
                        className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
                      >
                        <option value="">
                          Não mover — manter o histórico nesta conta
                        </option>
                        {targetOptions.map((target) => (
                          <option
                            key={target.id}
                            value={target.id}
                            disabled={conflicts.has(target.id)}
                          >
                            {target.name}
                            {conflicts.has(target.id)
                              ? " — há transferência entre as contas"
                              : ""}
                          </option>
                        ))}
                      </select>
                      <p className="text-muted-foreground text-xs">
                        O saldo das duas contas é recalculado imediatamente. Se
                        houver transferência entre elas, mova esses lançamentos
                        separadamente antes.
                      </p>
                      {moveConflict ? (
                        <p className="text-destructive text-sm" role="alert">
                          Escolha outro destino: há uma transferência entre as
                          contas selecionadas.
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" onClick={close}>
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={moveConflict}
                    >
                      Arquivar conta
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

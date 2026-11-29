"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Pencil, X } from "lucide-react";

import { TransactionForm } from "./transaction-form";
import { updateTransactionAction } from "./actions";
import type { TransactionFormDefaults } from "./transaction-form";

type AccountOption = { id: string; name: string };
type CategoryOption = {
  id: string;
  name: string;
  type: "income" | "expense";
  color: string;
};

export function EditTransactionModalButton({
  defaultValues,
  accounts,
  categories,
}: {
  defaultValues: TransactionFormDefaults;
  accounts: AccountOption[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function close() {
    setOpen(false);
  }

  function handleSuccess() {
    close();
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:text-foreground inline-flex size-7 items-center justify-center rounded-md hover:bg-muted"
        aria-label="Editar lançamento"
      >
        <Pencil className="size-4" />
      </button>

      {open && mounted
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="bg-background w-full max-w-2xl space-y-4 rounded-lg border p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Editar lançamento</h2>
                  <button
                    type="button"
                    onClick={close}
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Fechar"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <TransactionForm
                  action={updateTransactionAction}
                  accounts={accounts}
                  categories={categories}
                  defaultValues={defaultValues}
                  submitLabel="Salvar alterações"
                  modal
                  onCancel={close}
                  onSuccess={handleSuccess}
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
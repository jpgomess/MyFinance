"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Pencil, X } from "lucide-react";

import { Button } from "@/components/ui/button";

import { AccountForm } from "./account-form";
import { updateAccountAction } from "./actions";

type AccountFormDefaults = {
  id: string;
  name: string;
  type: string;
  initialBalance: string;
};

export function EditAccountModalButton({
  defaultValues,
}: {
  defaultValues: AccountFormDefaults;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  function close() {
    setOpen(false);
  }

  function handleSuccess() {
    close();
    router.refresh();
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label="Editar conta"
      >
        <Pencil className="size-4" />
        <span className="sr-only">Editar</span>
      </Button>

      {open
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="bg-background w-full max-w-lg space-y-4 rounded-lg border p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Editar conta</h2>
                  <button
                    type="button"
                    onClick={close}
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Fechar"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <AccountForm
                  action={updateAccountAction}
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

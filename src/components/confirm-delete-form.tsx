"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ConfirmDeleteForm({
  action,
  id,
  label,
  confirmation,
  confirmationText,
  returnTo,
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  label: string;
  confirmation: string;
  confirmationText?: string;
  returnTo?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<"confirm" | "type">("confirm");
  const [typed, setTyped] = useState("");

  const canDelete = confirmationText ? typed === confirmationText : true;

  function handleOpen() {
    setTyped("");
    setStage("confirm");
    setOpen(true);
  }

  function handleCancel() {
    setOpen(false);
  }

  function handleFirstConfirm() {
    if (confirmationText) {
      setStage("type");
    } else {
      setOpen(false);
      formRef.current?.requestSubmit();
    }
  }

  function handleFinalConfirm() {
    if (!canDelete) {
      return;
    }

    setOpen(false);
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <form ref={formRef} action={action}>
        <input type="hidden" name="id" value={id} />
        {returnTo ? (
          <input type="hidden" name="returnTo" value={returnTo} />
        ) : null}
        <Button type="button" variant="ghost" size="sm" onClick={handleOpen}>
          <Trash2 />
          <span className="sr-only">{label}</span>
        </Button>
      </form>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-delete-title"
            >
          <div
            className="bg-background w-full min-w-0 space-y-4 overflow-x-hidden whitespace-normal rounded-lg border p-6 shadow-lg"
            style={{ maxWidth: "min(24rem, calc(100vw - 2rem))" }}
          >
            {stage === "confirm" ? (
              <>
                <p
                  id="confirm-delete-title"
                  className="text-sm font-medium"
                  style={{
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                    whiteSpace: "normal",
                  }}
                >
                  Deseja realmente excluir?
                </p>
                <p
                  className="text-muted-foreground text-sm"
                  style={{
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                    whiteSpace: "normal",
                  }}
                >
                  {confirmation}
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                  >
                    Não
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleFirstConfirm}
                  >
                    Sim
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p
                  id="confirm-delete-title"
                  className="text-sm font-medium"
                  style={{
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                    whiteSpace: "normal",
                  }}
                >
                  {confirmation}
                </p>

                {confirmationText ? (
                  <div className="min-w-0 space-y-1 overflow-x-hidden">
                    <label
                      htmlFor={`confirm-delete-input-${id}`}
                      className="block text-sm font-medium"
                      style={{
                        overflowWrap: "anywhere",
                        wordBreak: "break-all",
                        whiteSpace: "normal",
                      }}
                    >
                      Digite &quot;
                      <span
                        className="font-mono"
                        style={{
                          overflowWrap: "anywhere",
                          wordBreak: "break-all",
                          whiteSpace: "normal",
                        }}
                      >
                        {confirmationText}
                      </span>
                      &quot; para confirmar
                    </label>
                    <input
                      id={`confirm-delete-input-${id}`}
                      type="text"
                      value={typed}
                      onChange={(event) => setTyped(event.target.value)}
                      autoFocus
                      className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full min-w-0 rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
                    />
                  </div>
                ) : null}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={!canDelete}
                    onClick={handleFinalConfirm}
                  >
                    Excluir
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body,
      )
    : null}
    </>
  );
}
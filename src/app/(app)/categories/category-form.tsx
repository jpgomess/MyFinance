"use client";

import Link from "next/link";
import { useEffect, useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { initialActionState, type ActionState } from "@/lib/action-state";
import { CATEGORY_TYPES } from "@/lib/domain/types";
import { CATEGORY_TYPE_LABELS } from "@/lib/validation/category";

const selectClassName =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3";

export function CategoryForm({
  action,
  defaultValues,
  submitLabel,
  lockType = false,
  modal = false,
  onCancel,
  onSuccess,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  defaultValues?: {
    id: string;
    name: string;
    type: string;
    color: string;
  };
  submitLabel: string;
  lockType?: boolean;
  modal?: boolean;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(action, initialActionState);

  useEffect(() => {
    if (state.status === "success" && onSuccess) {
      onSuccess();
    }
  }, [state.status, onSuccess]);

  return (
    <form action={formAction} className="space-y-5">
      {defaultValues ? (
        <input type="hidden" name="id" value={defaultValues.id} />
      ) : null}
      {modal ? <input type="hidden" name="modal" value="1" /> : null}

      <div className="space-y-2">
        <Label htmlFor="name">Nome da categoria</Label>
        <Input
          id="name"
          name="name"
          defaultValue={defaultValues?.name}
          placeholder="Alimentação, transporte, salário..."
          maxLength={60}
          required
          aria-invalid={Boolean(state.fieldErrors?.name)}
        />
        {state.fieldErrors?.name?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="type">Tipo</Label>
        {lockType && defaultValues ? (
          <>
            <input type="hidden" name="type" value={defaultValues.type} />
            <div className="bg-muted text-muted-foreground rounded-lg border px-3 py-2 text-sm">
              {CATEGORY_TYPE_LABELS[defaultValues.type as "income" | "expense"]}
              <span className="ml-2 text-xs">
                (não pode ser alterado: há lançamentos vinculados)
              </span>
            </div>
          </>
        ) : (
          <select
            id="type"
            name="type"
            defaultValue={defaultValues?.type ?? "expense"}
            className={selectClassName}
            aria-invalid={Boolean(state.fieldErrors?.type)}
          >
            {CATEGORY_TYPES.map((type) => (
              <option key={type} value={type}>
                {CATEGORY_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        )}
        {state.fieldErrors?.type?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="color">Cor</Label>
        <div className="flex items-center gap-3">
          <input
            id="color"
            name="color"
            type="color"
            defaultValue={defaultValues?.color ?? "#64748b"}
            className="border-input bg-background size-10 cursor-pointer rounded-lg border p-1"
          />
          <p className="text-muted-foreground text-xs">
            Usada para identificar a categoria no dashboard.
          </p>
        </div>
        {state.fieldErrors?.color?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      {state.status === "error" && state.message ? (
        <p
          className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm"
          role="alert"
        >
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          render={onCancel ? undefined : <Link href="/categories" />}
        >
          Cancelar
        </Button>
        <SubmitButton pendingLabel="Salvando...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

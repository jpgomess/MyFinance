"use client";

import Link from "next/link";
import { useEffect, useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { initialActionState, type ActionState } from "@/lib/action-state";
import {
  CATEGORY_COLORS,
  DEFAULT_CATEGORY_COLOR,
} from "@/lib/domain/category-palette";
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
    isDefault?: boolean;
  };
  submitLabel: string;
  lockType?: boolean;
  modal?: boolean;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(action, initialActionState);
  const selectedColor =
    CATEGORY_COLORS.find(
      (color) => color.value === defaultValues?.color.toLowerCase(),
    )?.value ?? DEFAULT_CATEGORY_COLOR;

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

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Cor</legend>
        <div className="flex flex-wrap gap-2.5">
          {CATEGORY_COLORS.map((color) => (
            <label
              key={color.value}
              className="focus-within:ring-ring relative flex cursor-pointer items-center justify-center rounded-full focus-within:ring-2 focus-within:ring-offset-2"
              title={color.label}
            >
              <input
                type="radio"
                name="color"
                value={color.value}
                defaultChecked={color.value === selectedColor}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="ring-foreground/10 peer-checked:ring-ring peer-checked:ring-offset-background size-8 rounded-full ring-1 transition peer-checked:ring-2 peer-checked:ring-offset-2"
                style={{ backgroundColor: color.value }}
              />
              <span className="sr-only">{color.label}</span>
            </label>
          ))}
        </div>
        <p className="text-muted-foreground text-xs">
          Paleta curada para leitura consistente nos temas claro e escuro. O
          violeta fica reservado ao saldo acumulado.
        </p>
        {state.fieldErrors?.color?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </fieldset>

      {defaultValues?.isDefault ? (
        <p className="bg-muted text-muted-foreground rounded-lg px-3 py-2 text-sm">
          Categoria padrão criada no cadastro. Você pode editá-la; o selo
          &quot;Padrão&quot; aparece apenas aqui, na edição.
        </p>
      ) : null}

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

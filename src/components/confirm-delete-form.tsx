"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ConfirmDeleteForm({
  action,
  id,
  label,
  confirmation,
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  label: string;
  confirmation: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(confirmation)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm">
        <Trash2 />
        <span className="sr-only">{label}</span>
      </Button>
    </form>
  );
}

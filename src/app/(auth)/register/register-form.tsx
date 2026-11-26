"use client";

import Link from "next/link";
import { useActionState } from "react";

import { initialActionState } from "@/lib/action-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { signUpAction } from "../actions";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    signUpAction,
    initialActionState,
  );

  if (state.status === "success") {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-emerald-600/30 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
          {state.message}
        </div>
        <Button className="w-full" render={<Link href="/login" />}>
          Ir para o login
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
        {state.fieldErrors?.email?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={Boolean(state.fieldErrors?.password)}
        />
        <p className="text-muted-foreground text-xs">Mínimo de 8 caracteres.</p>
        {state.fieldErrors?.password?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirmar senha</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
        />
        {state.fieldErrors?.confirmPassword?.map((message) => (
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

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Criando conta..." : "Criar conta"}
      </Button>

      <p className="text-muted-foreground text-center text-sm">
        Já tem conta?{" "}
        <Link
          href="/login"
          className="text-foreground font-medium hover:underline"
        >
          Entrar
        </Link>
      </p>
    </form>
  );
}

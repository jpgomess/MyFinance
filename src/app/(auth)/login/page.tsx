import type { Metadata } from "next";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar",
};

const ERROR_MESSAGES: Record<string, string> = {
  "link-invalido": "O link de confirmação é inválido ou expirou.",
  "confirmacao-falhou":
    "Não foi possível confirmar o e-mail. Tente entrar ou solicite um novo cadastro.",
};

function safeNextPath(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }

  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const errorMessage = params.error ? ERROR_MESSAGES[params.error] : undefined;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-muted-foreground text-sm font-medium">MyFinance</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Entrar na conta
        </h1>
        <p className="text-muted-foreground text-sm">
          Use o e-mail e a senha cadastrados.
        </p>
      </div>

      {errorMessage ? (
        <p
          className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      <LoginForm nextPath={safeNextPath(params.next)} />
    </div>
  );
}

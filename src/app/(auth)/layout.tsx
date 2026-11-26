import Link from "next/link";

import { Wallet } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <aside className="bg-primary text-primary-foreground hidden flex-col justify-between p-10 lg:flex">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-semibold"
        >
          <span className="bg-primary-foreground text-primary flex size-9 items-center justify-center rounded-lg">
            <Wallet className="size-5" />
          </span>
          MyFinance
        </Link>

        <div className="max-w-md space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight">
            Suas finanças, com clareza.
          </h1>
          <p className="text-primary-foreground/75 text-lg leading-relaxed">
            Registre receitas e despesas, organize categorias e acompanhe o mês
            atual em um painel simples — tudo em reais e no seu controle.
          </p>
          <ul className="text-primary-foreground/75 space-y-2 text-sm">
            <li>• Transferências entre suas contas não contam como gasto.</li>
            <li>• Valores em centavos, sem arredondamentos indevidos.</li>
            <li>• Seus dados ficam isolados por usuário.</li>
          </ul>
        </div>

        <p className="text-primary-foreground/50 text-xs">
          MyFinance · Finanças pessoais no Brasil
        </p>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}

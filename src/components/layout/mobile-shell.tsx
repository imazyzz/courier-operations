"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/auth-actions";
import { ESCALANTE_NAV_ITEMS, FUNCIONARIO_NAV_ITEMS } from "./funcionario-nav-items";
import { MOTOBOY_NAV_ITEMS } from "./motoboy-nav-items";

// Ícones são componentes: o layout (servidor) passa só a chave da área.
const NAV_POR_AREA = {
  motoboy: MOTOBOY_NAV_ITEMS,
  funcionario: FUNCIONARIO_NAV_ITEMS,
  escalante: ESCALANTE_NAV_ITEMS,
};

/** Shell mobile-first das áreas de campo (motoboy e funcionário). */
export function MobileShell({
  area,
  children,
}: {
  area: keyof typeof NAV_POR_AREA;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const itens = NAV_POR_AREA[area];
  // Uma aba só não é navegação: sem barra inferior.
  const comNavegacao = itens.length > 1;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-30 flex h-14 items-center bg-primary px-4 text-primary-foreground">
        <span className="flex-1 text-base font-bold tracking-tight">Courier</span>
        <form action={logout}>
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            aria-label="Sair"
            className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          >
            <LogOut aria-hidden="true" />
          </Button>
        </form>
      </header>

      <main className={cn("flex-1 bg-card p-4", comNavegacao ? "pb-24" : "pb-8")}>{children}</main>

      {comNavegacao && (
        <nav
          aria-label="Navegação principal"
          className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-stretch border-t border-border bg-background"
        >
          {itens.map((item, indice) => {
            // O primeiro item é a raiz da área: só fica ativo nela, não nas subpáginas.
            const isActive =
              pathname === item.href || (indice > 0 && pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  isActive
                    ? "font-bold text-primary"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-14 items-center justify-center rounded-full transition-colors",
                    isActive && "bg-accent/20",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

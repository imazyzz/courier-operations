"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { logout } from "@/lib/auth-actions";
import { ADMIN_NAV_ITEMS } from "./admin-nav-items";

function AdminNavLinks({ onNavigate, pendentes }: { onNavigate?: () => void; pendentes: number }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3">
      {ADMIN_NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
        const contador = item.href === "/admin/solicitacoes" ? pendentes : 0;
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon aria-hidden="true" className="size-5 shrink-0" />
            <span className="flex-1">{item.label}</span>
            {contador > 0 && (
              <span className="rounded-full bg-sidebar-primary px-2 py-0.5 text-xs font-bold text-sidebar-primary-foreground tabular-nums">
                {contador}
                <span className="sr-only"> pendentes</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({
  children,
  pendentes,
}: {
  children: React.ReactNode;
  pendentes: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-full flex-1">
      <aside className="hidden w-64 flex-col border-r border-sidebar-border bg-sidebar py-4 lg:flex">
        <div className="px-4 pb-4">
          <span className="text-lg font-bold tracking-tight text-sidebar-foreground">Courier</span>
        </div>
        <AdminNavLinks pendentes={pendentes} />
        <form action={logout} className="mt-auto px-3 pt-4">
          <Button
            type="submit"
            variant="ghost"
            className="w-full justify-start gap-3 text-sidebar-foreground/80"
          >
            <LogOut aria-hidden="true" className="size-5 shrink-0" />
            Sair
          </Button>
        </form>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-2 bg-primary px-4 text-primary-foreground lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                />
              }
              aria-label="Abrir menu"
            >
              <Menu aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-sidebar p-0 text-sidebar-foreground">
              <SheetHeader className="border-b border-sidebar-border">
                <SheetTitle className="text-sidebar-foreground">Courier</SheetTitle>
              </SheetHeader>
              <div className="py-4">
                <AdminNavLinks pendentes={pendentes} onNavigate={() => setOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>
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

        <main className="flex-1 overflow-y-auto bg-card p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

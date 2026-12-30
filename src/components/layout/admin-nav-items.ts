import type { LucideIcon } from "lucide-react";
import {
  Building2,
  Bike,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  PackageCheck,
  Users,
  Wallet,
} from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { href: "/admin", label: "Painel", icon: LayoutDashboard },
  { href: "/admin/cidades", label: "Cidades e lojas", icon: Building2 },
  { href: "/admin/motoboys", label: "Motoboys", icon: Bike },
  { href: "/admin/funcionarios", label: "Funcionários", icon: Users },
  { href: "/admin/escala", label: "Escala", icon: CalendarDays },
  { href: "/admin/entregas", label: "Entregas", icon: PackageCheck },
  { href: "/admin/faturamento", label: "Faturamento", icon: Wallet },
  { href: "/admin/solicitacoes", label: "Solicitações", icon: ClipboardList },
];

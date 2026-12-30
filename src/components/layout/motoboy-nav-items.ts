import type { LucideIcon } from "lucide-react";
import { PackagePlus, CalendarDays, ClipboardList } from "lucide-react";

export type MotoboyNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const MOTOBOY_NAV_ITEMS: MotoboyNavItem[] = [
  { href: "/motoboy", label: "Hoje", icon: PackagePlus },
  { href: "/motoboy/historico", label: "Histórico", icon: CalendarDays },
  { href: "/motoboy/solicitacoes", label: "Solicitações", icon: ClipboardList },
];

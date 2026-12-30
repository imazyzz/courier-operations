import { CalendarCog, CalendarDays } from "lucide-react";

import type { MotoboyNavItem } from "./motoboy-nav-items";

export const FUNCIONARIO_NAV_ITEMS: MotoboyNavItem[] = [
  { href: "/funcionario", label: "Minha escala", icon: CalendarDays },
];

/** Responsável pela escala (spec 0013): a própria escala + editar a de todos. */
export const ESCALANTE_NAV_ITEMS: MotoboyNavItem[] = [
  ...FUNCIONARIO_NAV_ITEMS,
  { href: "/funcionario/escala", label: "Editar escala", icon: CalendarCog },
];

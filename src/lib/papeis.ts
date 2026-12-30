export type Role = "ADMIN" | "MOTOBOY" | "FUNCIONARIO";

/** Área inicial de cada papel (raiz, login e redirects de área errada). */
export const AREA_DO_PAPEL: Record<Role, string> = {
  ADMIN: "/admin",
  MOTOBOY: "/motoboy",
  FUNCIONARIO: "/funcionario",
};

/** Quem edita a escala: admin, ou funcionário responsável pela escala (spec 0013). */
export function podeEditarEscala(user: {
  role: Role;
  funcionario?: { podeEditarEscala: boolean } | null;
}): boolean {
  return (
    user.role === "ADMIN" || (user.role === "FUNCIONARIO" && !!user.funcionario?.podeEditarEscala)
  );
}

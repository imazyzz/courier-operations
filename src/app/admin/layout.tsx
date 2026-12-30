import { redirect } from "next/navigation";

import { AdminShell } from "@/components/layout/admin-shell";
import { prisma } from "@/lib/prisma";
import { AREA_DO_PAPEL } from "@/lib/papeis";
import { getCurrentUser } from "@/lib/session";

export default async function AdminAreaLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "ADMIN") {
    redirect(AREA_DO_PAPEL[user.role]);
  }

  const pendentes = await prisma.solicitacaoDeAlteracao.count({ where: { status: "PENDENTE" } });

  return <AdminShell pendentes={pendentes}>{children}</AdminShell>;
}

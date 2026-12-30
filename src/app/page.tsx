import { redirect } from "next/navigation";

import { AREA_DO_PAPEL } from "@/lib/papeis";
import { getCurrentUser } from "@/lib/session";

/** A raiz não tem conteúdo próprio: manda para o painel do papel ou para o login. */
export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  redirect(AREA_DO_PAPEL[user.role]);
}

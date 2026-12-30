import { redirect } from "next/navigation";

import { MobileShell } from "@/components/layout/mobile-shell";
import { AREA_DO_PAPEL } from "@/lib/papeis";
import { getCurrentUser } from "@/lib/session";

export default async function MotoboyAreaLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "MOTOBOY") {
    redirect(AREA_DO_PAPEL[user.role]);
  }

  return <MobileShell area="motoboy">{children}</MobileShell>;
}

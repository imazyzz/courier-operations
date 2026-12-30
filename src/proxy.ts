import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { AREA_DO_PAPEL, type Role } from "@/lib/papeis";

/**
 * Next.js 16 renomeou `middleware.ts` para `proxy.ts` (o spec 0004 fala em
 * "middleware", mas essa é só a convenção de arquivo desta versão; o
 * comportamento é o mesmo). Roda no runtime Node.js por padrão, então pode
 * validar a sessão no banco (não só checar a existência do cookie).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const role = session.user.role as Role | null | undefined;
  const area = role ? AREA_DO_PAPEL[role] : "/login";

  // Cada papel só entra na própria área; qualquer outra volta para a dele.
  if (pathname !== area && !pathname.startsWith(`${area}/`)) {
    return NextResponse.redirect(new URL(area, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/motoboy/:path*", "/funcionario/:path*"],
};

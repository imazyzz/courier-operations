import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";

// A checagem de permissão do plugin `admin` do Better Auth compara o `role`
// da sessão com as chaves deste objeto de papéis (não com a opção
// `adminRoles`, que só afeta a proteção contra impersonar outro admin). Por
// isso as chaves aqui usam exatamente os valores do enum `Role` do projeto
// (spec 0002/0004, "ADMIN"/"MOTOBOY"), em vez dos papéis "admin"/"user"
// padrão do plugin — ver spec 0005, Feature design > Configuração do plugin.
export const ac = createAccessControl(defaultStatements);

// Só o que a gestão de motoboys usa (spec 0005): criar/editar conta, trocar
// e-mail/senha e derrubar sessões. Sem ban, impersonate nem delete.
export const adminRole = ac.newRole({
  user: ["create", "list", "get", "update", "set-role", "set-email", "set-password"],
  session: ["list", "revoke"],
});
export const motoboyRole = ac.newRole({ user: [], session: [] });
export const funcionarioRole = ac.newRole({ user: [], session: [] });

export const authRoles = { ADMIN: adminRole, MOTOBOY: motoboyRole, FUNCIONARIO: funcionarioRole };

import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

import { ac, authRoles } from "@/lib/auth-permissions";

export const authClient = createAuthClient({
  plugins: [adminClient({ ac, roles: authRoles })],
});

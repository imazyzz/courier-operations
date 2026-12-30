import "server-only";

import { parseEnv } from "./env-schema";

// Falha no boot (import), não num ponto aleatório em runtime.
export const env = parseEnv(process.env);

import 'server-only';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FORMS_SESSION_SECRET: z
    .string({ required_error: 'FORMS_SESSION_SECRET é obrigatório' })
    .refine((v) => Buffer.from(v, 'base64').length === 32, 'FORMS_SESSION_SECRET deve ter 32 bytes em base64'),
  FORMS_PLATFORM_HOSTS: z.string().default('forms.presencia.com.br,localhost'),
  FORMS_DATA_SOURCE: z.enum(['mock', 'api']).default('mock'),
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  return schema.parse(source);
}

let cached: Env | undefined;

/** Lido sob demanda: o build não precisa das variáveis de execução. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

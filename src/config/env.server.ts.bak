import 'server-only';
import { z } from 'zod';

// Variável presente mas vazia (FIREBASE_PROJECT_ID= no .env) conta como ausente.
const optionalVar = <T extends z.ZodTypeAny>(type: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), type.optional());

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    FORMS_SESSION_SECRET: z
      .string({ required_error: 'FORMS_SESSION_SECRET é obrigatório' })
      .refine((v) => Buffer.from(v, 'base64').length === 32, 'FORMS_SESSION_SECRET deve ter 32 bytes em base64'),
    FORMS_PLATFORM_HOSTS: z.string().default('forms.presencia.com.br,localhost'),
    FORMS_DATA_SOURCE: z.enum(['mock', 'firestore', 'api']).default('mock'),
    FIREBASE_PROJECT_ID: optionalVar(z.string().min(1)),
    // O formato só é conferido com firestore: um valor sobrando no .env não derruba o modo mock.
    FIREBASE_CLIENT_EMAIL: optionalVar(z.string().min(1)),
    FIREBASE_PRIVATE_KEY: optionalVar(z.string().min(1)),
    FIRESTORE_EMULATOR_HOST: optionalVar(z.string().min(1)),
  })
  .superRefine((env, ctx) => {
    if (env.FORMS_DATA_SOURCE !== 'firestore') return;
    if (!env.FIREBASE_PROJECT_ID) {
      ctx.addIssue({
        code: 'custom',
        path: ['FIREBASE_PROJECT_ID'],
        message: 'FIREBASE_PROJECT_ID é obrigatório com FORMS_DATA_SOURCE=firestore',
      });
    }
    // No emulador as credenciais são ignoradas; fora dele, sem elas nada funciona.
    if (env.FIREBASE_CLIENT_EMAIL && !z.string().email().safeParse(env.FIREBASE_CLIENT_EMAIL).success) {
      ctx.addIssue({
        code: 'custom',
        path: ['FIREBASE_CLIENT_EMAIL'],
        message: 'FIREBASE_CLIENT_EMAIL deve ser o e-mail da conta de serviço',
      });
    }
    if (!env.FIRESTORE_EMULATOR_HOST && (!env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY)) {
      ctx.addIssue({
        code: 'custom',
        path: ['FIREBASE_CLIENT_EMAIL'],
        message: 'FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY são obrigatórios fora do emulador',
      });
    }
  });

type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  return schema.parse(source);
}

let cached: Env | undefined;

/** Lido sob demanda: o build não precisa das variáveis de execução. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

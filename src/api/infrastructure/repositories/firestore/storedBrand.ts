import 'server-only';
import { z } from 'zod';
import type { Brand } from '@/api/domain/form/Brand';

const image = z.object({ url: z.string().min(1), alt: z.string().min(1) });

const brandSchema = z.object({
  name: z.string().min(1),
  domain: z.string().min(1),
  logo: image.optional(),
  logoOnDark: image.optional(),
  logoStyle: z.enum(['icon', 'wordmark']).optional(),
  legalName: z.string().trim().min(1).max(120).optional(),
  theme: z.object({
    colors: z.object({
      primary: z.string(),
      primaryLight: z.string(),
      primaryDark: z.string(),
    }),
  }),
});

/**
 * Documento `form_brands/{tenantId}`. Fora do contrato devolve os campos que falharam (sem os
 * valores); as cores e as URLs ainda passam por toBrandViewModel antes de chegarem à página.
 */
export function parseStoredBrand(tenantId: string, data: unknown): { brand: Brand } | { issues: string[] } {
  const result = brandSchema.safeParse(data);
  if (!result.success) {
    return { issues: [...new Set(result.error.issues.map((issue) => issue.path.join('.') || '(documento)'))] };
  }
  return { brand: { tenantId, ...result.data } };
}

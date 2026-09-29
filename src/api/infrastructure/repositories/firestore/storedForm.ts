import 'server-only';
import { z } from 'zod';
import type { Form } from '@/api/domain/form/Form';
import { formContentSchema } from '@/api/domain/form/formContentSchema';

const timestamp = z.custom<{ toDate(): Date }>(
  (value) =>
    typeof value === 'object' && value !== null && typeof (value as { toDate?: unknown }).toDate === 'function',
);

const metaSchema = z.object({
  status: z.enum(['draft', 'published', 'closed']),
  version: z.number().int().min(1),
  tenantId: z.string().min(1),
  closesAt: timestamp.nullable().optional(),
});

/**
 * Documento `forms/{id}` como o domínio entende. O prazo vencido vira `closed` aqui, na leitura:
 * não há rotina agendada. Documento fora do contrato devolve os campos que falharam (sem os valores).
 */
export function parseStoredForm(id: string, data: unknown, now: number): { form: Form } | { issues: string[] } {
  const meta = metaSchema.safeParse(data);
  const content = formContentSchema.safeParse(data);
  if (!meta.success || !content.success) {
    const issues = [...(meta.success ? [] : meta.error.issues), ...(content.success ? [] : content.error.issues)];
    return { issues: [...new Set(issues.map((issue) => issue.path.join('.') || '(documento)'))] };
  }
  const closesAt = meta.data.closesAt?.toDate().getTime();
  const expired = meta.data.status === 'published' && closesAt !== undefined && now > closesAt;
  return {
    form: {
      id,
      tenantId: meta.data.tenantId,
      version: meta.data.version,
      status: expired ? 'closed' : meta.data.status,
      intro: content.data.intro,
      questions: content.data.questions,
      ending: content.data.ending,
    },
  };
}

export function toDomainForm(id: string, data: unknown, now: number): Form | null {
  const result = parseStoredForm(id, data, now);
  return 'form' in result ? result.form : null;
}

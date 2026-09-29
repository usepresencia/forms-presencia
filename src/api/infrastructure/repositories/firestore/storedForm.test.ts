import { describe, expect, it } from 'vitest';
import { parseStoredForm } from './storedForm';

const toDomainForm = (id: string, data: unknown, now: number) => {
  const result = parseStoredForm(id, data, now);
  return 'form' in result ? result.form : null;
};

const NOW = Date.parse('2026-09-28T15:00:00.000Z');
const ts = (iso: string) => ({ toDate: () => new Date(iso) });

const doc = (overrides: Record<string, unknown> = {}) => ({
  intro: { title: 'Diagnóstico', tagline: 'Frase' },
  questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true }],
  ending: { title: 'Fim' },
  status: 'published',
  version: 3,
  closesAt: null,
  tenantId: 'tenant-presencia',
  tenantName: 'Presencia',
  authorUid: 'u1',
  createdAt: ts('2026-09-01T10:00:00.000Z'),
  ...overrides,
});

describe('toDomainForm', () => {
  it('documento válido vira Form, sem os campos do admin', () => {
    expect(toDomainForm('diag2026', doc(), NOW)).toEqual({
      id: 'diag2026',
      tenantId: 'tenant-presencia',
      version: 3,
      status: 'published',
      intro: { title: 'Diagnóstico', tagline: 'Frase' },
      questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true }],
      ending: { title: 'Fim' },
    });
  });

  it('prazo vencido vira closed; prazo futuro continua published', () => {
    expect(toDomainForm('diag2026', doc({ closesAt: ts('2026-09-28T02:59:59.999Z') }), NOW)?.status).toBe('closed');
    expect(toDomainForm('diag2026', doc({ closesAt: ts('2026-10-01T02:59:59.999Z') }), NOW)?.status).toBe('published');
  });

  it('rascunho e encerrado mantêm o status', () => {
    expect(toDomainForm('diag2026', doc({ status: 'draft' }), NOW)?.status).toBe('draft');
    expect(toDomainForm('diag2026', doc({ status: 'closed' }), NOW)?.status).toBe('closed');
  });

  it.each([
    ['sem status', { status: undefined }],
    ['status desconhecido', { status: 'archived' }],
    ['versão inválida', { version: 0 }],
    ['sem tenant', { tenantId: '' }],
    ['prazo que não é Timestamp', { closesAt: '2026-10-01' }],
    ['conteúdo fora do schema', { questions: [] }],
  ])('documento inválido (%s) vira null', (_, overrides) => {
    expect(toDomainForm('diag2026', doc(overrides), NOW)).toBeNull();
  });

  it('dado que não é objeto vira null', () => {
    expect(toDomainForm('diag2026', undefined, NOW)).toBeNull();
  });

  it('documento inválido diz quais campos falharam, sem os valores', () => {
    const result = parseStoredForm('diag2026', doc({ status: 'archived', questions: [] }), NOW);
    expect(result).toEqual({ issues: ['status', 'questions'] });
  });
});

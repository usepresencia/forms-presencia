import type { FormSubmission } from '@/api/domain/form/Form';
import { MockFormRepository, mockSubmissions } from './MockFormRepository';
import { mockForms } from './fixtures';

const repo = new MockFormRepository();

const submission = (nonce: string): FormSubmission => ({
  formId: 'diag2026',
  tenantId: 'tenant-presencia',
  formVersion: 1,
  nonce,
  answers: {},
  items: [],
  contact: {},
  submittedAt: '2026-09-28T12:00:00.000Z',
  meta: {},
});

describe('MockFormRepository', () => {
  beforeEach(() => mockSubmissions().clear());

  it('encontra formulário e brand, e devolve cópia', async () => {
    const form = await repo.findById('diag2026');
    expect(form?.tenantId).toBe('tenant-presencia');
    form!.questions.length = 0;
    expect((await repo.findById('diag2026'))!.questions.length).toBeGreaterThan(0);
    expect((await repo.findBrand('tenant-demo'))?.name).toBe('Clínica Demo');
    expect(await repo.findById('naoexis1')).toBeNull();
  });

  it('deduplica pelo nonce', async () => {
    expect(await repo.saveSubmission(submission('n1'))).toEqual({ duplicated: false });
    expect(await repo.saveSubmission(submission('n1'))).toEqual({ duplicated: true });
    expect(mockSubmissions().size).toBe(1);
  });

  it('fixtures cobrem todos os tipos de pergunta e formatos de input', () => {
    const diag = mockForms.find((f) => f.id === 'diag2026')!;
    const types = new Set(diag.questions.map((q) => q.type));
    expect([...types].sort()).toEqual(['card', 'checkbox', 'dropdown', 'input', 'toggle']);
    const formats = new Set(diag.questions.flatMap((q) => (q.type === 'input' ? [q.format] : [])));
    expect([...formats].sort()).toEqual(['date', 'email', 'long_text', 'number', 'phone', 'short_text']);
  });

  it('findTenantByHost: só domínios cadastrados, sem herdar chaves de Object', async () => {
    const repo = new MockFormRepository();
    expect(await repo.findTenantByHost('soila.localhost')).toBe('tenant-soila');
    expect(await repo.findTenantByHost('constructor')).toBeNull();
    expect(await repo.findTenantByHost('evil.com')).toBeNull();
  });
});

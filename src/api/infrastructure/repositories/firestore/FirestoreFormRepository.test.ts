import type { Firestore } from 'firebase-admin/firestore';
import { describe, expect, it, vi } from 'vitest';
import type { FormSubmission } from '@/api/domain/form/Form';
import { FirestoreFormRepository, isAlreadyExists } from './FirestoreFormRepository';

const NOW = Date.parse('2026-09-28T15:00:00.000Z');

const storedDoc = {
  intro: { title: 'Diagnóstico', tagline: 'Frase' },
  questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true }],
  ending: { title: 'Fim' },
  status: 'published',
  version: 2,
  closesAt: null,
  tenantId: 'tenant-presencia',
};

function fakeDb(options: { data?: unknown; createError?: unknown } = {}) {
  const create = vi.fn(async () => {
    if (options.createError) throw options.createError;
  });
  const responseDoc = vi.fn(() => ({ create }));
  const formDoc = vi.fn(() => ({
    get: async () => ({ exists: options.data !== undefined, data: () => options.data }),
    collection: vi.fn(() => ({ doc: responseDoc })),
  }));
  const collection = vi.fn(() => ({ doc: formDoc }));
  return { db: { collection } as unknown as Firestore, collection, formDoc, responseDoc, create };
}

const submission: FormSubmission = {
  formId: 'diag2026',
  tenantId: 'tenant-presencia',
  formVersion: 2,
  nonce: 'nonce-1',
  answers: { q_nome01: 'Ana' },
  items: [{ questionId: 'q_nome01', title: 'Nome', type: 'input', display: 'Ana' }],
  contact: { name: 'Ana' },
  submittedAt: '2026-09-28T15:00:00.000Z',
  meta: { utm: { utm_source: 'ig' } },
};

describe('FirestoreFormRepository', () => {
  it('lê forms/{id} e devolve o formulário do domínio', async () => {
    const { db, collection, formDoc } = fakeDb({ data: storedDoc });
    const form = await new FirestoreFormRepository(db, () => NOW).findById('diag2026');
    expect(collection).toHaveBeenCalledWith('forms');
    expect(formDoc).toHaveBeenCalledWith('diag2026');
    expect(form).toMatchObject({ id: 'diag2026', version: 2, status: 'published' });
  });

  it('documento inexistente é null; inválido é null com log', async () => {
    expect(await new FirestoreFormRepository(fakeDb().db, () => NOW).findById('diag2026')).toBeNull();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const invalid = fakeDb({ data: { ...storedDoc, questions: [] } });
    expect(await new FirestoreFormRepository(invalid.db, () => NOW).findById('diag2026')).toBeNull();
    expect(log).toHaveBeenCalledWith('[forms] documento de formulário inválido: diag2026 (campos: questions)');
    log.mockRestore();
  });

  it('marca sempre a padrão da Presencia', async () => {
    expect(await new FirestoreFormRepository(fakeDb().db).findBrand()).toBeNull();
  });

  it('grava a resposta em forms/{id}/responses/{nonce} com create', async () => {
    const { db, responseDoc, create } = fakeDb();
    const result = await new FirestoreFormRepository(db).saveSubmission(submission);
    expect(result).toEqual({ duplicated: false });
    expect(responseDoc).toHaveBeenCalledWith('nonce-1');
    const written = (create.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(written).toMatchObject({
      formVersion: 2,
      answers: { q_nome01: 'Ana' },
      items: submission.items,
      contact: { name: 'Ana' },
      meta: { utm: { utm_source: 'ig' } },
    });
    expect((written.submittedAt as { toDate(): Date }).toDate().toISOString()).toBe('2026-09-28T15:00:00.000Z');
  });

  it('reenvio com o mesmo nonce é descartado; outro erro sobe', async () => {
    const duplicated = fakeDb({ createError: Object.assign(new Error('6 ALREADY_EXISTS'), { code: 6 }) });
    expect(await new FirestoreFormRepository(duplicated.db).saveSubmission(submission)).toEqual({ duplicated: true });
    const broken = fakeDb({ createError: new Error('UNAVAILABLE') });
    await expect(new FirestoreFormRepository(broken.db).saveSubmission(submission)).rejects.toThrow('UNAVAILABLE');
  });

  it('reconhece o erro de documento já existente', () => {
    expect(isAlreadyExists({ code: 6 })).toBe(true);
    expect(isAlreadyExists({ code: 'already-exists' })).toBe(true);
    expect(isAlreadyExists(new Error('outra'))).toBe(false);
  });
});

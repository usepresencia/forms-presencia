import { Timestamp } from 'firebase-admin/firestore';
import { describe, expect, it } from 'vitest';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;

describe.skipIf(!emulator)('FirestoreFormRepository no emulador', () => {
  it('lê o formulário, grava a resposta uma vez e descarta o reenvio', async () => {
    process.env.FORMS_DATA_SOURCE = 'firestore';
    process.env.FIREBASE_PROJECT_ID ??= 'demo-forms';
    process.env.FORMS_SESSION_SECRET ??= Buffer.alloc(32, 1).toString('base64');
    const { getFormsFirestore } = await import('@/api/infrastructure/firebase/firestore');
    const { FirestoreFormRepository } = await import('./FirestoreFormRepository');
    const db = getFormsFirestore();
    const id = `it${Date.now().toString(36).slice(-6)}`;

    await db
      .collection('forms')
      .doc(id)
      .set({
        intro: { title: 'Integração', tagline: 'Frase' },
        questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true }],
        ending: { title: 'Fim' },
        status: 'published',
        version: 1,
        closesAt: null,
        tenantId: 'tenant-presencia',
        tenantName: 'Presencia',
        authorUid: 'it',
        authorName: 'Integração',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

    const repo = new FirestoreFormRepository(db);
    expect(await repo.findById(id)).toMatchObject({ id, status: 'published', version: 1 });

    const submission = {
      formId: id,
      tenantId: 'tenant-presencia',
      formVersion: 1,
      nonce: 'nonce-integracao',
      answers: { q_nome01: 'Ana' },
      items: [{ questionId: 'q_nome01', title: 'Nome', type: 'input' as const, display: 'Ana' }],
      contact: { name: 'Ana' },
      submittedAt: new Date().toISOString(),
      meta: {},
    };
    expect(await repo.saveSubmission(submission)).toEqual({ duplicated: false });
    expect(await repo.saveSubmission(submission)).toEqual({ duplicated: true });

    const saved = await db.collection('forms').doc(id).collection('responses').doc('nonce-integracao').get();
    expect(saved.data()).toMatchObject({ formVersion: 1, contact: { name: 'Ana' } });
    await db.recursiveDelete(db.collection('forms').doc(id));
  });
});

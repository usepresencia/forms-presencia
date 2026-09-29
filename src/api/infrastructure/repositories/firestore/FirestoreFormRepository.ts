import 'server-only';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import type { Brand } from '@/api/domain/form/Brand';
import type { Form, FormId, FormSubmission } from '@/api/domain/form/Form';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import { parseStoredForm } from './storedForm';

export const FORMS_COLLECTION = 'forms';
export const RESPONSES_COLLECTION = 'responses';

export function isAlreadyExists(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === 6 || code === 'already-exists') return true;
  return error instanceof Error && error.message.includes('ALREADY_EXISTS');
}

/** Formulários cadastrados no web-admin-console; respostas gravadas ao lado de cada um. */
export class FirestoreFormRepository implements FormRepository {
  constructor(
    private readonly db: Firestore,
    private readonly now: () => number = Date.now,
  ) {}

  async findById(id: FormId): Promise<Form | null> {
    const snap = await this.db.collection(FORMS_COLLECTION).doc(id).get();
    if (!snap.exists) return null;
    const result = parseStoredForm(id, snap.data(), this.now());
    if ('form' in result) return result.form;
    console.error(`[forms] documento de formulário inválido: ${id} (campos: ${result.issues.join(', ')})`);
    return null;
  }

  /** Marca por tenant fica para a API; null faz o toBrandViewModel usar a da Presencia. */
  async findBrand(): Promise<Brand | null> {
    return null;
  }

  async saveSubmission(submission: FormSubmission): Promise<{ duplicated: boolean }> {
    const ref = this.db
      .collection(FORMS_COLLECTION)
      .doc(submission.formId)
      .collection(RESPONSES_COLLECTION)
      .doc(submission.nonce);
    try {
      // create() falha se o nonce já existe: é o que descarta o reenvio.
      await ref.create({
        formVersion: submission.formVersion,
        submittedAt: Timestamp.fromDate(new Date(submission.submittedAt)),
        answers: submission.answers,
        items: submission.items,
        contact: submission.contact,
        meta: submission.meta,
      });
      return { duplicated: false };
    } catch (error) {
      if (isAlreadyExists(error)) return { duplicated: true };
      throw error;
    }
  }
}

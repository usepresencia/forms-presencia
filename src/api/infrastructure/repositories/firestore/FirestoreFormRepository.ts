import 'server-only';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import type { Brand } from '@/api/domain/form/Brand';
import type { Form, FormId, FormSubmission } from '@/api/domain/form/Form';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import { TtlCache } from '@/lib/_utils/ttlCache';
import { parseStoredBrand } from './storedBrand';
import { parseStoredForm } from './storedForm';

export const FORMS_COLLECTION = 'forms';
export const RESPONSES_COLLECTION = 'responses';
export const BRANDS_COLLECTION = 'form_brands';
export const DOMAINS_COLLECTION = 'form_domains';

/** Marcas e domínios mudam pouco; a validade curta deixa um cadastro novo valer em até 1 minuto. */
const LOOKUP_TTL_MS = 60_000;
const MAX_CACHED_LOOKUPS = 500;
const brandCache = new TtlCache<Brand | null>(LOOKUP_TTL_MS, MAX_CACHED_LOOKUPS);
const hostCache = new TtlCache<string | null>(LOOKUP_TTL_MS, MAX_CACHED_LOOKUPS);

export function clearLookupCaches(): void {
  brandCache.clear();
  hostCache.clear();
}

// Id de documento: o host vira o id, então um "/" viraria outro caminho.
const HOST_PATTERN = /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
const TENANT_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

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

  /** Marca em `form_brands/{tenantId}`; sem documento (ou inválido) vale a da Presencia. */
  async findBrand(tenantId: string): Promise<Brand | null> {
    if (!TENANT_ID_PATTERN.test(tenantId)) return null;
    const cached = brandCache.get(tenantId);
    if (cached) return cached.value;
    const snap = await this.db.collection(BRANDS_COLLECTION).doc(tenantId).get();
    let brand: Brand | null = null;
    if (snap.exists) {
      const result = parseStoredBrand(tenantId, snap.data());
      if ('brand' in result) brand = result.brand;
      else console.error(`[forms] marca inválida: ${tenantId} (campos: ${result.issues.join(', ')})`);
    }
    brandCache.set(tenantId, brand);
    return brand;
  }

  /** Domínio próprio em `form_domains/{host}` com `tenantId`; host fora do formato nem consulta. */
  async findTenantByHost(host: string): Promise<string | null> {
    if (!HOST_PATTERN.test(host)) return null;
    const cached = hostCache.get(host);
    if (cached) return cached.value;
    const snap = await this.db.collection(DOMAINS_COLLECTION).doc(host).get();
    const tenantId = snap.exists ? snap.data()?.tenantId : undefined;
    const value = typeof tenantId === 'string' && TENANT_ID_PATTERN.test(tenantId) ? tenantId : null;
    hostCache.set(host, value);
    return value;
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

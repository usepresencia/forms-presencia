import 'server-only';
import type { Brand } from './Brand';
import type { Form, FormId, FormSubmission } from './Form';

export interface FormRepository {
  findById(id: FormId): Promise<Form | null>;
  findBrand(tenantId: string): Promise<Brand | null>;
  /** Tenant dono do domínio próprio (host já normalizado); null se o domínio não estiver cadastrado. */
  findTenantByHost(host: string): Promise<string | null>;
  saveSubmission(submission: FormSubmission): Promise<{ duplicated: boolean }>;
}

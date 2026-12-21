import 'server-only';
import type { Brand } from '@/api/domain/form/Brand';
import type { Form, FormId, FormSubmission } from '@/api/domain/form/Form';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import { mockBrands, mockCustomDomains, mockForms } from './fixtures';

const submissions = new Map<string, FormSubmission>();

export function mockSubmissions(): Map<string, FormSubmission> {
  return submissions;
}

/** Dados locais desta etapa; na integração, RepositoryFactory passa a usar a api-presencia. */
export class MockFormRepository implements FormRepository {
  async findById(id: FormId): Promise<Form | null> {
    const form = mockForms.find((f) => f.id === id);
    return form ? structuredClone(form) : null;
  }

  async findBrand(tenantId: string): Promise<Brand | null> {
    const brand = mockBrands.find((b) => b.tenantId === tenantId);
    return brand ? structuredClone(brand) : null;
  }

  async findTenantByHost(host: string): Promise<string | null> {
    return Object.hasOwn(mockCustomDomains, host) ? mockCustomDomains[host] : null;
  }

  async saveSubmission(submission: FormSubmission): Promise<{ duplicated: boolean }> {
    if (submissions.has(submission.nonce)) return { duplicated: true };
    submissions.set(submission.nonce, structuredClone(submission));
    if (process.env.NODE_ENV === 'development') {
      console.info('[forms] resposta recebida', JSON.stringify(submission));
    }
    return { duplicated: false };
  }
}

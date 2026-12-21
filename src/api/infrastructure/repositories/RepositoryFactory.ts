import 'server-only';
import type { FormDeps } from '@/api/application/form/common';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import { getEnv } from '@/config/env.server';
import { getFormsFirestore } from '../firebase/firestore';
import { FormSessionCodec } from '../session/FormSessionCodec';
import type { HostScope } from '@/api/domain/form/HostScope';
import { HostTenantResolver } from '../tenant/HostTenantResolver';
import { resolveHostScope } from '../tenant/resolveHostScope';
import { FirestoreFormRepository } from './firestore/FirestoreFormRepository';
import { MockFormRepository } from './mock/MockFormRepository';
import { mockCustomDomains } from './mock/fixtures';

export const RepositoryFactory = {
  forms(): FormRepository {
    const source = getEnv().FORMS_DATA_SOURCE;
    if (source === 'api') {
      throw new Error('FORMS_DATA_SOURCE=api depende da integração com a api-presencia');
    }
    if (source === 'firestore') return new FirestoreFormRepository(getFormsFirestore());
    return new MockFormRepository();
  },

  formDeps(): FormDeps {
    return { repo: RepositoryFactory.forms(), codec: RepositoryFactory.sessionCodec() };
  },

  tenantResolver(): HostTenantResolver {
    const env = getEnv();
    const customDomains = env.FORMS_DATA_SOURCE === 'mock' ? mockCustomDomains : {};
    return new HostTenantResolver(env.FORMS_PLATFORM_HOSTS.split(','), customDomains);
  },

  /** Escopo do host da requisição: plataforma, domínio próprio cadastrado ou desconhecido. */
  hostScope(host: string | null | undefined): Promise<HostScope> {
    return resolveHostScope(RepositoryFactory.tenantResolver(), RepositoryFactory.forms(), host);
  },

  sessionCodec(): FormSessionCodec {
    return new FormSessionCodec(Buffer.from(getEnv().FORMS_SESSION_SECRET, 'base64'));
  },
};

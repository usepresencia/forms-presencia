import 'server-only';
import type { FormDeps } from '@/api/application/form/common';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import { getEnv } from '@/config/env.server';
import { FormSessionCodec } from '../session/FormSessionCodec';
import { HostTenantResolver } from '../tenant/HostTenantResolver';
import { MockFormRepository } from './mock/MockFormRepository';
import { mockCustomDomains } from './mock/fixtures';

export const RepositoryFactory = {
  forms(): FormRepository {
    if (getEnv().FORMS_DATA_SOURCE === 'api') {
      throw new Error('FORMS_DATA_SOURCE=api depende da integração com a api-presencia');
    }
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

  sessionCodec(): FormSessionCodec {
    return new FormSessionCodec(Buffer.from(getEnv().FORMS_SESSION_SECRET, 'base64'));
  },
};

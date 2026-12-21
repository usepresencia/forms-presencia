import 'server-only';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import type { HostScope } from '@/api/domain/form/HostScope';
import { HostTenantResolver, normalizeHost } from './HostTenantResolver';

/**
 * Host da plataforma ou do mapa fixo resolve na hora; o resto procura um domínio próprio
 * cadastrado. Host ausente ou desconhecido não serve nada.
 */
export async function resolveHostScope(
  resolver: HostTenantResolver,
  repo: Pick<FormRepository, 'findTenantByHost'>,
  host: string | null | undefined,
): Promise<HostScope> {
  const scope = resolver.resolve(host);
  if (scope.mode !== 'unknown' || !host) return scope;
  const tenantId = await repo.findTenantByHost(normalizeHost(host));
  return tenantId ? { mode: 'tenant', tenantId } : { mode: 'unknown' };
}

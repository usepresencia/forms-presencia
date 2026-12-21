import { describe, expect, it, vi } from 'vitest';
import { HostTenantResolver } from './HostTenantResolver';
import { resolveHostScope } from './resolveHostScope';

const resolver = new HostTenantResolver(['forms.presencia.com.br'], {});

function repoWith(domains: Record<string, string>) {
  return { findTenantByHost: vi.fn(async (host: string) => domains[host] ?? null) };
}

describe('resolveHostScope', () => {
  it('host da plataforma não consulta o repositório', async () => {
    const repo = repoWith({});
    expect(await resolveHostScope(resolver, repo, 'forms.presencia.com.br')).toEqual({ mode: 'platform' });
    expect(repo.findTenantByHost).not.toHaveBeenCalled();
  });

  it('domínio cadastrado resolve o tenant, com o host normalizado', async () => {
    const repo = repoWith({ 'forms.cliente.com.br': 'tenant-cliente' });
    expect(await resolveHostScope(resolver, repo, 'Forms.Cliente.com.br:443')).toEqual({
      mode: 'tenant',
      tenantId: 'tenant-cliente',
    });
    expect(repo.findTenantByHost).toHaveBeenCalledWith('forms.cliente.com.br');
  });

  it('domínio não cadastrado e host ausente não servem nada', async () => {
    const repo = repoWith({});
    expect(await resolveHostScope(resolver, repo, 'evil.com')).toEqual({ mode: 'unknown' });
    expect(await resolveHostScope(resolver, repo, null)).toEqual({ mode: 'unknown' });
    expect(repo.findTenantByHost).toHaveBeenCalledTimes(1);
  });
});

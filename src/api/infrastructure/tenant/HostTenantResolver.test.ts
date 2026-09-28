import { HostTenantResolver, normalizeHost } from './HostTenantResolver';

const resolver = new HostTenantResolver(['forms.presencia.com.br', 'localhost'], { 'demo.localhost': 'tenant-demo' });

describe('HostTenantResolver', () => {
  it.each(['forms.presencia.com.br', 'Forms.Presencia.com.br:443', 'forms.presencia.com.br.', 'localhost:3000'])(
    '%s é plataforma',
    (host) => {
      expect(resolver.resolve(host)).toEqual({ mode: 'platform' });
    },
  );

  it('domínio próprio resolve o tenant', () => {
    expect(resolver.resolve('demo.localhost:3000')).toEqual({ mode: 'tenant', tenantId: 'tenant-demo' });
  });

  it('host desconhecido ou ausente não serve nada', () => {
    expect(resolver.resolve('evil.com')).toEqual({ mode: 'unknown' });
    expect(resolver.resolve(undefined)).toEqual({ mode: 'unknown' });
    expect(resolver.resolve('')).toEqual({ mode: 'unknown' });
  });

  it('normalizeHost', () => {
    expect(normalizeHost(' A.B.com:8080 ')).toBe('a.b.com');
  });
});

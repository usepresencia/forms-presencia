import 'server-only';
import type { HostScope } from '@/api/domain/form/HostScope';

export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
}

export class HostTenantResolver {
  private readonly platform: Set<string>;
  private readonly domains: Map<string, string>;

  constructor(platformHosts: string[], customDomains: Record<string, string>) {
    this.platform = new Set(platformHosts.map(normalizeHost).filter(Boolean));
    this.domains = new Map(Object.entries(customDomains).map(([host, tenantId]) => [normalizeHost(host), tenantId]));
  }

  resolve(host: string | null | undefined): HostScope {
    if (!host) return { mode: 'unknown' };
    const normalized = normalizeHost(host);
    if (this.platform.has(normalized)) return { mode: 'platform' };
    const tenantId = this.domains.get(normalized);
    return tenantId ? { mode: 'tenant', tenantId } : { mode: 'unknown' };
  }
}

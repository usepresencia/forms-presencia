import 'server-only';

/**
 * platform: host da Presencia, serve qualquer formulário publicado.
 * tenant: domínio próprio, serve só formulários daquele tenant.
 * unknown: host não reconhecido, não serve nada.
 */
export type HostScope = { mode: 'platform' } | { mode: 'tenant'; tenantId: string } | { mode: 'unknown' };

const HOST_PATTERN = /^[a-z0-9.-]+(:\d{1,5})?$/i;

/** Origem pública da requisição, a partir do Host e do X-Forwarded-Proto do proxy (Traefik). */
export function requestOrigin(host: string | null, forwardedProto: string | null): string | undefined {
  if (!host || !HOST_PATTERN.test(host)) return undefined;
  const proto = forwardedProto?.split(',')[0].trim().toLowerCase();
  const hostname = host.replace(/:\d+$/, '').toLowerCase();
  const isLocal = hostname === 'localhost' || hostname.endsWith('.localhost');
  const scheme = proto === 'http' || proto === 'https' ? proto : isLocal ? 'http' : 'https';
  return `${scheme}://${host.toLowerCase()}`;
}

export const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // Formulários de captação dos tenants não entram em buscador; o cabeçalho cobre também o que não é HTML.
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
];

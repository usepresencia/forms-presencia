import 'server-only';

export function isHttpsUrl(value: string | undefined): value is string {
  return typeof value === 'string' && /^https:\/\//i.test(value);
}

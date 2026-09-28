import 'server-only';
import type { RawAnswer } from '@/api/domain/form/validation/validateAnswer';

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

export function readRawAnswer(formData: FormData): RawAnswer {
  const values = formData.getAll('value').filter((v): v is string => typeof v === 'string');
  if (values.length === 0) return undefined;
  return values.length === 1 ? values[0] : values;
}

export function readText(formData: FormData, key: string, max: number): string | undefined {
  const value = formData.get(key);
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  return value.trim().slice(0, max);
}

/** UTMs são metadados não confiáveis: só chaves conhecidas e valores curtos. */
export function readUtm(formData: FormData): Record<string, string> {
  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const value = readText(formData, key, 100);
    if (value) utm[key] = value;
  }
  return utm;
}

/** Mesmas regras de readUtm, aplicadas à query string da página. */
export function readUtmFromQuery(query: Record<string, string | string[] | undefined>): Record<string, string> {
  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const value = query[key];
    if (typeof value === 'string' && value.trim()) utm[key] = value.trim().slice(0, 100);
  }
  return utm;
}

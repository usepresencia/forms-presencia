import 'server-only';
import { SESSION_TTL_MS, sessionCookieName } from '@/api/domain/form/FormSession';
import { ENDING_TTL_MS } from '@/api/infrastructure/session/FormSessionCodec';
import { SessionTooLargeError } from '@/api/domain/form/errors';

/** Cada cookie fica abaixo dos ~4 KB que o navegador aceita, contando nome e atributos. */
export const COOKIE_CHUNK_SIZE = 3800;
export const MAX_COOKIE_CHUNKS = 3;

interface CookieReader {
  get(name: string): { value: string } | undefined;
}

interface CookieWriter extends CookieReader {
  set(
    name: string,
    value: string,
    options: { httpOnly: boolean; secure: boolean; sameSite: 'lax'; path: string; maxAge: number },
  ): unknown;
  delete(options: { name: string; path: string }): unknown;
}

export function chunkCookieNames(formId: string): string[] {
  const base = sessionCookieName(formId);
  return Array.from({ length: MAX_COOKIE_CHUNKS }, (_, index) => (index === 0 ? base : `${base}_${index}`));
}

export function splitToken(token: string): string[] {
  const chunks: string[] = [];
  for (let start = 0; start < token.length; start += COOKIE_CHUNK_SIZE) {
    chunks.push(token.slice(start, start + COOKIE_CHUNK_SIZE));
  }
  if (chunks.length > MAX_COOKIE_CHUNKS) throw new SessionTooLargeError();
  return chunks;
}

// Nunca é um token válido: faz o codec recusar a sessão e a página mostrar o aviso de recomeço.
const BROKEN_SESSION = '!';

/** Junta os pedaços em sequência; um buraco no meio encerra a leitura e o codec recusa o token. */
export function readSessionToken(store: CookieReader, formId: string): string | undefined {
  const [first, ...rest] = chunkCookieNames(formId).map((name) => store.get(name)?.value);
  if (!first) return rest.some(Boolean) ? BROKEN_SESSION : undefined;
  let token = first;
  for (const value of rest) {
    if (!value) break;
    token += value;
  }
  return token;
}

export function writeSessionToken(store: CookieWriter, formId: string, token: string): void {
  const chunks = splitToken(token);
  const path = `/${formId}`;
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path,
    maxAge: SESSION_TTL_MS / 1000,
  };
  chunkCookieNames(formId).forEach((name, index) => {
    if (index < chunks.length) store.set(name, chunks[index], options);
    // Apaga mesmo sem ter vindo na requisição: outra aba pode ter gravado mais pedaços.
    else store.delete({ name, path });
  });
}

export function clearSessionToken(store: CookieWriter, formId: string): void {
  for (const name of chunkCookieNames(formId)) store.delete({ name, path: `/${formId}` });
}

export function endingCookieName(formId: string): string {
  return `fe_${formId}`;
}

/** Respostas da mensagem da tela final: um cookie só, de poucos minutos, enviado apenas a /{formId}. */
export function writeEndingToken(store: CookieWriter, formId: string, token: string): void {
  store.set(endingCookieName(formId), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: `/${formId}`,
    maxAge: ENDING_TTL_MS / 1000,
  });
}

export function readEndingToken(store: CookieReader, formId: string): string | undefined {
  return store.get(endingCookieName(formId))?.value;
}

export function clearEndingToken(store: CookieWriter, formId: string): void {
  store.delete({ name: endingCookieName(formId), path: `/${formId}` });
}

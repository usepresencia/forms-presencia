import 'server-only';
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { SESSION_TTL_MS, type FormSession } from '@/api/domain/form/FormSession';
import { SessionTooLargeError } from '@/api/domain/form/errors';

const IV_LENGTH = 12;
const TAG_LENGTH = 16;
/** 3 cookies de 3.800 caracteres (ver src/actions/_lib/sessionCookies.ts). */
export const MAX_TOKEN_LENGTH = 11_400;
export const ENDING_TTL_MS = 10 * 60 * 1000;

/**
 * Cifra e autentica com AES-256-GCM. O formId entra como dado associado, então um
 * token de um formulário não abre em outro. A validade é renovada a cada gravação.
 */
export class FormSessionCodec {
  constructor(private readonly key: Buffer) {
    if (key.length !== 32) throw new Error('A chave da sessão deve ter 32 bytes');
  }

  encode(session: FormSession, now: number): string {
    const token = this.seal(`session:${session.formId}`, { s: session, exp: now + SESSION_TTL_MS });
    if (token.length > MAX_TOKEN_LENGTH) throw new SessionTooLargeError();
    return token;
  }

  decode(token: string | undefined, formId: string, now: number): FormSession | null {
    const envelope = this.open<{ s: FormSession; exp: number }>(`session:${formId}`, token);
    if (!envelope || typeof envelope.exp !== 'number' || envelope.exp < now) return null;
    if (!envelope.s || envelope.s.formId !== formId) return null;
    return envelope.s;
  }

  /**
   * Emitido pela página a cada renderização. O nonce vira o nonce da sessão criada a partir
   * dele: reaproveitar o mesmo ticket gera o mesmo nonce, e o envio repetido é descartado.
   */
  issueTicket(formId: string, now: number): string {
    return this.seal(`ticket:${formId}`, { r: now, n: randomUUID(), exp: now + SESSION_TTL_MS });
  }

  readTicket(ticket: string | undefined, formId: string, now: number): { renderedAt: number; nonce: string } | null {
    const envelope = this.open<{ r: number; n: string; exp: number }>(`ticket:${formId}`, ticket);
    if (!envelope || typeof envelope.r !== 'number' || typeof envelope.n !== 'string') return null;
    if (typeof envelope.exp !== 'number' || envelope.exp < now) return null;
    return { renderedAt: envelope.r, nonce: envelope.n };
  }

  /** Respostas citadas na mensagem da tela final: vivem poucos minutos, só para a página de obrigado. */
  encodeEnding(formId: string, answers: Record<string, string>, now: number): string {
    return this.seal(`ending:${formId}`, { a: answers, exp: now + ENDING_TTL_MS });
  }

  decodeEnding(token: string | undefined, formId: string, now: number): Record<string, string> {
    const envelope = this.open<{ a: Record<string, unknown>; exp: number }>(`ending:${formId}`, token);
    if (!envelope || typeof envelope.exp !== 'number' || envelope.exp < now || !envelope.a) return {};
    return Object.fromEntries(Object.entries(envelope.a).filter(([, value]) => typeof value === 'string')) as Record<
      string,
      string
    >;
  }

  private seal(aad: string, payload: unknown): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    cipher.setAAD(Buffer.from(aad));
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
    return Buffer.concat([iv, encrypted, cipher.getAuthTag()]).toString('base64url');
  }

  private open<T>(aad: string, token: string | undefined): T | null {
    if (!token) return null;
    try {
      const buffer = Buffer.from(token, 'base64url');
      if (buffer.length <= IV_LENGTH + TAG_LENGTH) return null;
      const iv = buffer.subarray(0, IV_LENGTH);
      const tag = buffer.subarray(buffer.length - TAG_LENGTH);
      const encrypted = buffer.subarray(IV_LENGTH, buffer.length - TAG_LENGTH);
      const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
      decipher.setAAD(Buffer.from(aad));
      decipher.setAuthTag(tag);
      const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
      return JSON.parse(plain) as T;
    } catch {
      return null;
    }
  }
}

import 'server-only';
import { randomUUID } from 'node:crypto';
import type { Form } from '@/api/domain/form/Form';
import { isValidFormId } from '@/api/domain/form/Form';
import type { FormRepository } from '@/api/domain/form/FormRepository';
import type { FormSession } from '@/api/domain/form/FormSession';
import type { HostScope } from '@/api/domain/form/HostScope';
import { FormNotFoundError, SessionTooLargeError } from '@/api/domain/form/errors';
import type { FormSessionCodec } from '@/api/infrastructure/session/FormSessionCodec';

export interface FormDeps {
  repo: FormRepository;
  codec: FormSessionCodec;
}

export type StepOutcome =
  | { kind: 'continue'; token: string }
  // `endingAnswers`: respostas citadas na mensagem da tela final (texto já cortado), vazio se não há.
  | { kind: 'done'; endingAnswers?: Record<string, string> }
  | { kind: 'closed' };

export const RESTART_NOTICE = 'Sua sessão expirou ou o formulário foi atualizado. Vamos recomeçar.';
export const TOO_LONG_MESSAGE = 'Suas respostas ficaram longas demais. Tente resumir esta.';
export const CONFIRM_NOTICE = 'Confira sua resposta e toque em enviar de novo.';
export const TOO_MANY_ATTEMPTS_MESSAGE = 'Muitas tentativas de envio. Recarregue a página e tente de novo mais tarde.';

export async function loadForm(
  repo: FormRepository,
  formId: string,
  scope: HostScope,
  allowClosed: boolean,
): Promise<Form> {
  if (!isValidFormId(formId) || scope.mode === 'unknown') throw new FormNotFoundError();
  const form = await repo.findById(formId);
  if (!form || form.questions.length === 0) throw new FormNotFoundError();
  if (scope.mode === 'tenant' && form.tenantId !== scope.tenantId) throw new FormNotFoundError();
  if (form.status === 'draft') throw new FormNotFoundError();
  if (form.status === 'closed' && !allowClosed) throw new FormNotFoundError();
  return form;
}

export function newSession(
  form: Form,
  startedAt: number,
  extra: { utm?: Record<string, string>; referrer?: string; nonce?: string } = {},
): FormSession {
  return {
    formId: form.id,
    tenantId: form.tenantId,
    formVersion: form.version,
    currentIndex: 0,
    answers: {},
    startedAt,
    submitAttempts: 0,
    nonce: extra.nonce ?? randomUUID(),
    ...(extra.utm && Object.keys(extra.utm).length ? { utm: extra.utm } : {}),
    ...(extra.referrer ? { referrer: extra.referrer } : {}),
  };
}

export function readSession(deps: FormDeps, form: Form, token: string | undefined, now: number): FormSession | null {
  const session = deps.codec.decode(token, form.id, now);
  return session && session.formVersion === form.version ? session : null;
}

/** Grava a sessão; se o flash estourar o cookie, tenta de novo sem o valor digitado. */
export function encodeSession(deps: FormDeps, session: FormSession, now: number): string {
  try {
    return deps.codec.encode(session, now);
  } catch (error) {
    if (!(error instanceof SessionTooLargeError) || !session.flash?.value) throw error;
    const { value: _omitted, ...flash } = session.flash;
    return deps.codec.encode({ ...session, flash }, now);
  }
}

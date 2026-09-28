import 'server-only';
import type { AnswerValue } from './Form';

/** Mensagem de uma única exibição, gravada pela action e lida pela página. */
export interface FormSessionFlash {
  questionId: string;
  value?: string | string[];
  error?: string;
  notice?: string;
}

export interface FormSession {
  formId: string;
  tenantId: string;
  formVersion: number;
  currentIndex: number;
  answers: Record<string, AnswerValue>;
  startedAt: number;
  submitAttempts: number;
  nonce: string;
  utm?: Record<string, string>;
  referrer?: string;
  flash?: FormSessionFlash;
}

export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
export const MIN_FILL_TIME_MS = 3000;
export const MAX_SUBMIT_ATTEMPTS = 5;

export function sessionCookieName(formId: string): string {
  return `fs_${formId}`;
}

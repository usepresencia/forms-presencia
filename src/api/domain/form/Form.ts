import 'server-only';
import type { SubmissionContact, SubmissionItem } from './submissionSnapshot';

const FORM_ID_PATTERN = /^[a-z0-9]{8}$/;

export function isValidFormId(value: string): boolean {
  return FORM_ID_PATTERN.test(value);
}

export type FormId = string;
export type FormStatus = 'draft' | 'published' | 'closed';
export type InputFormat = 'short_text' | 'long_text' | 'email' | 'phone' | 'cpf' | 'cnpj' | 'number' | 'date';
type ContactField = 'name' | 'email' | 'phone';

export interface ChoiceOption {
  id: string;
  label: string;
  description?: string;
}

interface QuestionBase {
  id: string;
  title: string;
  description?: string;
  required: boolean;
  /** Usado só na integração, quando a resposta vira Contact. */
  contactField?: ContactField;
}

export interface InputQuestion extends QuestionBase {
  type: 'input';
  format: InputFormat;
  placeholder?: string;
}

export interface CardQuestion extends QuestionBase {
  type: 'card';
  options: ChoiceOption[];
}

export interface CheckboxQuestion extends QuestionBase {
  type: 'checkbox';
  options: ChoiceOption[];
  minSelected?: number;
  maxSelected?: number;
}

export interface DropdownQuestion extends QuestionBase {
  type: 'dropdown';
  options: ChoiceOption[];
}

export interface ToggleQuestion extends QuestionBase {
  type: 'toggle';
  label: string;
  mustBeTrue?: boolean;
  policyUrl?: string;
}

export type Question = InputQuestion | CardQuestion | CheckboxQuestion | DropdownQuestion | ToggleQuestion;

export type AnswerValue = string | number | boolean | string[];

export interface FormIntro {
  title: string;
  /** Frase fixa da coluna esquerda, definida por quem cria o formulário. */
  tagline: string;
}

export interface FormEnding {
  title: string;
  description?: string;
  redirectUrl?: string;
  /** Mensagem do WhatsApp, com {{saudacao}} e {{id da pergunta}}; só vale com link wa.me. */
  message?: string;
  /** Texto do link "Continuar" que aparece junto do PDF. */
  redirectLabel?: string;
  /** PDF da tela final (Cloudinary); com ele o redirecionamento deixa de ser automático. */
  download?: { url: string; label: string };
}

export interface Form {
  id: FormId;
  tenantId: string;
  version: number;
  status: FormStatus;
  intro: FormIntro;
  questions: Question[];
  ending: FormEnding;
}

interface SubmissionMeta {
  userAgent?: string;
  referrer?: string;
  utm?: Record<string, string>;
}

export interface FormSubmission {
  formId: FormId;
  tenantId: string;
  formVersion: number;
  /** Chave de idempotência: reenvio com o mesmo nonce é ignorado. */
  nonce: string;
  answers: Record<string, AnswerValue>;
  /** Retrato legível na ordem das perguntas, para a lista e o PDF do admin. */
  items: SubmissionItem[];
  contact: SubmissionContact;
  submittedAt: string;
  meta: SubmissionMeta;
}

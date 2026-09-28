import 'server-only';
import type { AnswerValue, InputFormat, Question } from '@/api/domain/form/Form';
import { isHttpsUrl } from '@/api/domain/form/url';
import { LIMITS, toRawAnswer } from '@/api/domain/form/validation/validateAnswer';

export interface OptionViewModel {
  id: string;
  label: string;
  description?: string;
}

/** Tudo o que o navegador recebe de uma pergunta. Regras de validação nunca saem do servidor. */
export interface QuestionViewModel {
  id: string;
  type: Question['type'];
  title: string;
  description?: string;
  required: boolean;
  format?: InputFormat;
  placeholder?: string;
  maxLength?: number;
  options?: OptionViewModel[];
  label?: string;
  policyUrl?: string;
  hint?: string;
  value?: string | string[];
  error?: string;
  canGoBack: boolean;
  isLast: boolean;
}

export function formatPhoneDisplay(e164: string): string {
  const digits = e164.replace(/^\+55/, '');
  const ddd = digits.slice(0, 2);
  const number = digits.slice(2);
  const split = number.length === 9 ? 5 : 4;
  return `(${ddd}) ${number.slice(0, split)}-${number.slice(split)}`;
}

export function displayValue(question: Question, stored: AnswerValue | undefined): string | string[] | undefined {
  if (question.type === 'input' && question.format === 'phone' && typeof stored === 'string') {
    return formatPhoneDisplay(stored);
  }
  return toRawAnswer(stored);
}

function selectionHint(min?: number, max?: number): string | undefined {
  if (min && max) return `Escolha de ${min} a ${max}.`;
  if (max) return `Escolha até ${max}.`;
  if (min && min > 1) return `Escolha pelo menos ${min}.`;
  return undefined;
}

function maxLengthFor(format: InputFormat): number | undefined {
  if (format === 'long_text') return LIMITS.longText;
  return format === 'short_text' || format === 'email' ? LIMITS.shortText : undefined;
}

function strip<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

export function toQuestionViewModel(
  question: Question,
  ctx: { index: number; total: number; value?: string | string[]; error?: string },
): QuestionViewModel {
  const base = {
    id: question.id,
    type: question.type,
    title: question.title,
    description: question.description,
    required: question.required,
    value: ctx.value,
    error: ctx.error,
    canGoBack: ctx.index > 0,
    isLast: ctx.index === ctx.total - 1,
  };
  const options = 'options' in question ? question.options.map((o) => strip({ ...o })) : undefined;
  switch (question.type) {
    case 'input':
      return strip({
        ...base,
        format: question.format,
        placeholder: question.placeholder,
        maxLength: maxLengthFor(question.format),
      });
    case 'card':
    case 'dropdown':
      return strip({ ...base, options });
    case 'checkbox':
      return strip({ ...base, options, hint: selectionHint(question.minSelected, question.maxSelected) });
    case 'toggle':
      return strip({
        ...base,
        label: question.label,
        policyUrl: isHttpsUrl(question.policyUrl) ? question.policyUrl : undefined,
      });
  }
}

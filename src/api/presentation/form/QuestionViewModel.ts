import 'server-only';
import type { AnswerValue, InputFormat, Question } from '@/api/domain/form/Form';
import { formatPhoneBR } from '@/api/domain/form/formatPhone';
import { formatCNPJ, formatCPF } from '@/api/domain/form/validation/validateCpfCnpj';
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

export function displayValue(question: Question, stored: AnswerValue | undefined): string | string[] | undefined {
  if (question.type === 'input' && typeof stored === 'string') {
    if (question.format === 'phone') return formatPhoneBR(stored);
    if (question.format === 'cpf') return formatCPF(stored);
    if (question.format === 'cnpj') return formatCNPJ(stored);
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
  if (format === 'cpf') return 14; // 000.000.000-00
  if (format === 'cnpj') return 18; // 00.000.000/0000-00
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

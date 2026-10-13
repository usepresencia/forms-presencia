import 'server-only';
import type { AnswerValue, ChoiceOption, Question } from './Form';
import { formatPhoneBR } from './formatPhone';
import { formatCNPJ, formatCPF } from './validation/validateCpfCnpj';

export interface SubmissionItem {
  questionId: string;
  title: string;
  type: Question['type'];
  display: string;
}

export interface SubmissionContact {
  name?: string;
  email?: string;
  phone?: string;
}

const labelOf = (options: ChoiceOption[], id: string) => options.find((option) => option.id === id)?.label ?? id;

function displayOf(question: Question, value: AnswerValue | undefined): string {
  if (question.type === 'toggle') return value === true ? 'Sim' : 'Não';
  if (value === undefined) return '';
  switch (question.type) {
    case 'input':
      if (question.format === 'phone' && typeof value === 'string') return formatPhoneBR(value);
      if (question.format === 'cpf' && typeof value === 'string') return formatCPF(value);
      if (question.format === 'cnpj' && typeof value === 'string') return formatCNPJ(value);
      if (question.format === 'date' && typeof value === 'string') {
        const [year, month, day] = value.split('-');
        return `${day}/${month}/${year}`;
      }
      if (question.format === 'number' && typeof value === 'number') return String(value).replace('.', ',');
      return String(value);
    case 'card':
    case 'dropdown':
      return labelOf(question.options, String(value));
    case 'checkbox':
      return (Array.isArray(value) ? value : [String(value)]).map((id) => labelOf(question.options, id)).join(', ');
  }
}

/**
 * Cópia legível do que a pessoa respondeu, com os textos da versão que ela viu. A lista de
 * respostas do admin e o PDF usam isto, e continuam fiéis mesmo que o formulário mude depois.
 */
export function buildSubmissionSnapshot(
  questions: Question[],
  answers: Record<string, AnswerValue>,
): { items: SubmissionItem[]; contact: SubmissionContact } {
  const contact: SubmissionContact = {};
  const items = questions.map((question) => {
    const value = answers[question.id];
    if (question.type === 'input' && question.contactField && typeof value === 'string') {
      contact[question.contactField] = value;
    }
    return { questionId: question.id, title: question.title, type: question.type, display: displayOf(question, value) };
  });
  return { items, contact };
}

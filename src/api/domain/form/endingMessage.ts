import type { Question } from './Form';
import { buildSubmissionSnapshot } from './submissionSnapshot';
import type { AnswerValue } from './Form';

/** Link do WhatsApp aceito para a mensagem personalizada: `https://wa.me/{número, só dígitos}`. */
const WHATSAPP_URL = /^https:\/\/wa\.me\/\d{8,15}$/;

export function isWhatsappUrl(value: string | undefined): value is string {
  return value !== undefined && WHATSAPP_URL.test(value);
}

const TOKEN = /\{\{(saudacao|q_[a-z0-9]{6})\}\}/g;
const ANY_TOKEN = /\{\{[^}]*\}\}/g;

/** Cada resposta usada na mensagem vai cortada neste tamanho; o texto fica curto para a URL. */
export const ANSWER_MAX_CHARS = 200;
/** Orçamento total das respostas no cookie da tela final (cabe nos ~4 KB, já cifrado). */
const ANSWERS_BUDGET_CHARS = 2400;
const MESSAGE_MAX_CHARS = 1000;

/** Pergunta que pode virar variável: CPF, CNPJ e o aceite da LGPD ficam de fora. */
export function isMessageQuestion(question: Question): boolean {
  if (question.type === 'toggle') return false;
  if (question.type === 'input') return question.format !== 'cpf' && question.format !== 'cnpj';
  return true;
}

/** Ids das perguntas citadas na mensagem que existem no formulário e podem ser usadas. */
export function messageQuestionIds(message: string | undefined, questions: Question[]): string[] {
  if (!message) return [];
  const allowed = new Set(questions.filter(isMessageQuestion).map((question) => question.id));
  const ids = new Set<string>();
  for (const match of message.matchAll(TOKEN)) {
    if (match[1] !== 'saudacao' && allowed.has(match[1])) ids.add(match[1]);
  }
  return [...ids];
}

/** Respostas citadas na mensagem, em texto e cortadas: é só isto que vai para o cookie da tela final. */
export function collectEndingAnswers(
  message: string | undefined,
  questions: Question[],
  answers: Record<string, AnswerValue>,
): Record<string, string> {
  const ids = messageQuestionIds(message, questions);
  if (ids.length === 0) return {};
  const { items } = buildSubmissionSnapshot(questions, answers);
  const display = new Map(items.map((item) => [item.questionId, item.display]));
  const result: Record<string, string> = {};
  let budget = ANSWERS_BUDGET_CHARS;
  for (const id of ids) {
    const value = (display.get(id) ?? '').trim().slice(0, Math.min(ANSWER_MAX_CHARS, budget));
    if (value) {
      result[id] = value;
      budget -= value.length;
    }
  }
  return result;
}

/** Bom dia (5h às 11h59), boa tarde (12h às 17h59) e boa noite (18h às 4h59), no horário de Brasília. */
export function greetingFor(now: number): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(
      new Date(now),
    ),
  );
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Troca as variáveis; resposta ausente vira texto vazio e a mensagem segue. */
export function renderMessage(message: string, answers: Record<string, string>, now: number): string {
  return message
    .replace(TOKEN, (_all, key: string) => (key === 'saudacao' ? greetingFor(now) : (answers[key] ?? '')))
    .replace(ANY_TOKEN, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
    .slice(0, MESSAGE_MAX_CHARS);
}

/**
 * Link final da tela final. Com mensagem e link do WhatsApp, acrescenta `?text=`; fora disso (ou
 * com a mensagem vazia) devolve o link como está.
 */
export function resolveEndingRedirect(
  ending: { redirectUrl?: string; message?: string },
  answers: Record<string, string>,
  now: number,
): string | undefined {
  const { redirectUrl, message } = ending;
  if (!redirectUrl || !message || !isWhatsappUrl(redirectUrl)) return redirectUrl;
  const text = renderMessage(message, answers, now);
  return text ? `${redirectUrl}?text=${encodeURIComponent(text)}` : redirectUrl;
}

import 'server-only';
import type { Form } from '@/api/domain/form/Form';
import { MAX_SUBMIT_ATTEMPTS, MIN_FILL_TIME_MS, type FormSession } from '@/api/domain/form/FormSession';
import type { HostScope } from '@/api/domain/form/HostScope';
import { SessionTooLargeError } from '@/api/domain/form/errors';
import { collectEndingAnswers } from '@/api/domain/form/endingMessage';
import { buildSubmissionSnapshot } from '@/api/domain/form/submissionSnapshot';
import { toRawAnswer, validateAnswer, type RawAnswer } from '@/api/domain/form/validation/validateAnswer';
import {
  CONFIRM_NOTICE,
  RESTART_NOTICE,
  TOO_LONG_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
  encodeSession,
  loadForm,
  newSession,
  readSession,
  type FormDeps,
  type StepOutcome,
} from './common';

export interface AnswerInput {
  formId: string;
  scope: HostScope;
  token?: string;
  questionId: string;
  raw: RawAnswer;
  honeypot: string;
  ticket?: string;
  userAgent?: string;
  utm?: Record<string, string>;
  referrer?: string;
  now: number;
}

export async function answerQuestion(deps: FormDeps, input: AnswerInput): Promise<StepOutcome> {
  const form = await loadForm(deps.repo, input.formId, input.scope, true);
  if (form.status === 'closed') return { kind: 'closed' };
  let session = readSession(deps, form, input.token, input.now);
  // Sessão criada nesta requisição sem ticket válido: o tempo de preenchimento é desconhecido.
  let untimed = false;

  if (!session) {
    const ticket = deps.codec.readTicket(input.ticket, form.id, input.now);
    untimed = ticket === null;
    session = newSession(form, ticket?.renderedAt ?? input.now, {
      utm: input.utm,
      referrer: input.referrer,
      nonce: ticket?.nonce,
    });
    if (input.token) {
      session.flash = { questionId: form.questions[0].id, notice: RESTART_NOTICE };
      return { kind: 'continue', token: encodeSession(deps, session, input.now) };
    }
  }

  const current = form.questions[session.currentIndex];
  if (!current || current.id !== input.questionId) {
    // Dessincronia (clique duplo, outra aba, pergunta forjada): não aplica, só reexibe a atual.
    session.flash = undefined;
    return { kind: 'continue', token: encodeSession(deps, session, input.now) };
  }

  const isLast = session.currentIndex === form.questions.length - 1;
  const result = validateAnswer(current, input.raw);
  if (!result.ok) {
    session.flash = { questionId: current.id, value: input.raw ?? '', error: result.message };
    return { kind: 'continue', token: encodeSession(deps, session, input.now) };
  }

  const previous = session.answers[current.id];
  if (result.value === undefined) delete session.answers[current.id];
  else session.answers[current.id] = result.value;
  session.flash = undefined;

  if (isLast) return submit(deps, form, session, input, untimed);

  session.currentIndex += 1;
  try {
    return { kind: 'continue', token: deps.codec.encode(session, input.now) };
  } catch (error) {
    if (!(error instanceof SessionTooLargeError)) throw error;
    session.currentIndex -= 1;
    if (previous === undefined) delete session.answers[current.id];
    else session.answers[current.id] = previous;
    session.flash = { questionId: current.id, error: TOO_LONG_MESSAGE };
    return { kind: 'continue', token: encodeSession(deps, session, input.now) };
  }
}

async function submit(
  deps: FormDeps,
  form: Form,
  session: FormSession,
  input: AnswerInput,
  untimed: boolean,
): Promise<StepOutcome> {
  session.submitAttempts += 1;
  if (session.submitAttempts > MAX_SUBMIT_ATTEMPTS) {
    session.flash = { questionId: form.questions[session.currentIndex].id, error: TOO_MANY_ATTEMPTS_MESSAGE };
    return { kind: 'continue', token: encodeAfterSubmitFailure(deps, form, session, input.now) };
  }

  // Robôs: finge sucesso para não ensinar o que foi detectado.
  if (input.honeypot.trim() !== '') return { kind: 'done' };
  if (input.now - session.startedAt < MIN_FILL_TIME_MS) {
    // Sem ticket (página aberta há mais de 2h, por exemplo) não dá para saber se é robô:
    // pede confirmação em vez de fingir sucesso e perder a resposta de uma pessoa.
    if (untimed) {
      session.flash = { questionId: form.questions[session.currentIndex].id, notice: CONFIRM_NOTICE };
      return { kind: 'continue', token: encodeAfterSubmitFailure(deps, form, session, input.now) };
    }
    return { kind: 'done' };
  }

  for (let i = 0; i < form.questions.length; i++) {
    const question = form.questions[i];
    const check = validateAnswer(question, toRawAnswer(session.answers[question.id]));
    if (!check.ok) {
      session.currentIndex = i;
      session.flash = { questionId: question.id, error: check.message };
      return { kind: 'continue', token: encodeAfterSubmitFailure(deps, form, session, input.now) };
    }
  }

  await deps.repo.saveSubmission({
    formId: form.id,
    tenantId: form.tenantId,
    formVersion: form.version,
    nonce: session.nonce,
    answers: session.answers,
    ...buildSubmissionSnapshot(form.questions, session.answers),
    submittedAt: new Date(input.now).toISOString(),
    meta: {
      ...(input.userAgent ? { userAgent: input.userAgent.slice(0, 300) } : {}),
      ...(session.referrer ? { referrer: session.referrer } : {}),
      ...(session.utm ? { utm: session.utm } : {}),
    },
  });
  const endingAnswers = collectEndingAnswers(form.ending.message, form.questions, session.answers);
  return Object.keys(endingAnswers).length > 0 ? { kind: 'done', endingAnswers } : { kind: 'done' };
}

/**
 * Nos caminhos em que o envio não conclui, a sessão leva a resposta da última pergunta.
 * Se isso estourar o cookie, descarta essa resposta e pede para resumi-la.
 */
function encodeAfterSubmitFailure(deps: FormDeps, form: Form, session: FormSession, now: number): string {
  try {
    return encodeSession(deps, session, now);
  } catch (error) {
    if (!(error instanceof SessionTooLargeError)) throw error;
    const last = form.questions[form.questions.length - 1];
    delete session.answers[last.id];
    session.currentIndex = form.questions.length - 1;
    session.flash = { questionId: last.id, error: TOO_LONG_MESSAGE };
    return encodeSession(deps, session, now);
  }
}

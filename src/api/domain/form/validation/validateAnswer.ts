import 'server-only';
import { z } from 'zod';
import type { AnswerValue, CheckboxQuestion, InputQuestion, Question } from '../Form';

import { isValidCNPJ, isValidCPF } from './validateCpfCnpj';

export type RawAnswer = string | string[] | undefined;
export type AnswerResult = { ok: true; value: AnswerValue | undefined } | { ok: false; message: string };

export const LIMITS = { shortText: 200, longText: 1000 } as const;

const MSG = {
  required: 'Esta pergunta é obrigatória.',
  email: 'Digite um e-mail válido, como nome@empresa.com.',
  phone: 'Digite um telefone com DDD, como (11) 98765-4321.',
  cpf: 'Digite um CPF válido com 11 dígitos.',
  cnpj: 'Digite um CNPJ válido com 14 dígitos.',
  number: 'Digite um número válido.',
  date: 'Digite uma data válida.',
  tooLong: (max: number) => `Use no máximo ${max} caracteres.`,
  option: 'Escolha uma das opções.',
  minSelected: (n: number) => `Escolha pelo menos ${n} ${n === 1 ? 'opção' : 'opções'}.`,
  maxSelected: (n: number) => `Escolha no máximo ${n} ${n === 1 ? 'opção' : 'opções'}.`,
  mustBeTrue: 'É preciso aceitar para continuar.',
};

const emailSchema = z.string().email();

function single(raw: RawAnswer): string {
  if (Array.isArray(raw)) return raw[0] ?? '';
  return raw ?? '';
}

function fail(message: string): AnswerResult {
  return { ok: false, message };
}

/** DDDs em uso no Brasil (Anatel). */
const VALID_DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48,
  49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89,
  91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

/** Normaliza telefone brasileiro (fixo ou celular, com DDD) para E.164. */
export function normalizePhoneBR(input: string): string | null {
  let digits = input.replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) digits = digits.slice(2);
  else if ((digits.length === 11 || digits.length === 12) && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length !== 10 && digits.length !== 11) return null;
  const ddd = Number(digits.slice(0, 2));
  if (!VALID_DDDS.has(ddd)) return null;
  const number = digits.slice(2);
  if (number.length === 9 && number[0] !== '9') return null;
  if (number.length === 8 && !/[2-5]/.test(number[0])) return null;
  return `+55${digits}`;
}

function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validateInput(q: InputQuestion, raw: RawAnswer): AnswerResult {
  const text = single(raw).trim();
  if (!text) return q.required ? fail(MSG.required) : { ok: true, value: undefined };
  switch (q.format) {
    case 'short_text':
      return text.length > LIMITS.shortText ? fail(MSG.tooLong(LIMITS.shortText)) : { ok: true, value: text };
    case 'long_text':
      return text.length > LIMITS.longText ? fail(MSG.tooLong(LIMITS.longText)) : { ok: true, value: text };
    case 'email': {
      const email = text.toLowerCase();
      return email.length <= LIMITS.shortText && emailSchema.safeParse(email).success
        ? { ok: true, value: email }
        : fail(MSG.email);
    }
    case 'phone': {
      const phone = normalizePhoneBR(text);
      return phone ? { ok: true, value: phone } : fail(MSG.phone);
    }
    case 'cpf': {
      const digits = text.replace(/\D/g, '');
      return isValidCPF(digits) ? { ok: true, value: digits } : fail(MSG.cpf);
    }
    case 'cnpj': {
      const digits = text.replace(/\D/g, '');
      return isValidCNPJ(digits) ? { ok: true, value: digits } : fail(MSG.cnpj);
    }
    case 'number': {
      const normalized = text.replace(',', '.');
      if (!/^-?\d+(\.\d+)?$/.test(normalized)) return fail(MSG.number);
      const value = Number(normalized);
      return Number.isFinite(value) ? { ok: true, value } : fail(MSG.number);
    }
    case 'date':
      return isValidIsoDate(text) ? { ok: true, value: text } : fail(MSG.date);
  }
}

function validateCheckbox(q: CheckboxQuestion, raw: RawAnswer): AnswerResult {
  const list = (Array.isArray(raw) ? raw : raw ? [raw] : []).map((v) => v.trim()).filter(Boolean);
  const unique = [...new Set(list)];
  const validIds = new Set(q.options.map((o) => o.id));
  if (unique.some((id) => !validIds.has(id))) return fail(MSG.option);
  const min = q.minSelected ?? (q.required ? 1 : 0);
  if (unique.length === 0 && min === 0) return { ok: true, value: undefined };
  if (unique.length < min) return fail(MSG.minSelected(min));
  if (q.maxSelected !== undefined && unique.length > q.maxSelected) return fail(MSG.maxSelected(q.maxSelected));
  return { ok: true, value: unique };
}

export function validateAnswer(question: Question, raw: RawAnswer): AnswerResult {
  switch (question.type) {
    case 'input':
      return validateInput(question, raw);
    case 'card':
    case 'dropdown': {
      const id = single(raw).trim();
      if (!id) return question.required ? fail(MSG.required) : { ok: true, value: undefined };
      return question.options.some((o) => o.id === id) ? { ok: true, value: id } : fail(MSG.option);
    }
    case 'checkbox':
      return validateCheckbox(question, raw);
    case 'toggle': {
      const value = single(raw) === 'on' || single(raw) === 'true';
      if (question.mustBeTrue && !value) return fail(MSG.mustBeTrue);
      return { ok: true, value };
    }
  }
}

/** Converte um valor gravado para o formato bruto, para revalidar no envio. */
export function toRawAnswer(value: AnswerValue | undefined): RawAnswer {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return value;
  if (typeof value === 'boolean') return value ? 'on' : '';
  return String(value);
}

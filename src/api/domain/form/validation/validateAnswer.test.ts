import type { Question } from '../Form';
import { LIMITS, normalizePhoneBR, toRawAnswer, validateAnswer } from './validateAnswer';

const input = (format: Extract<Question, { type: 'input' }>['format'], required = true): Question => ({
  id: 'q',
  type: 'input',
  title: 't',
  required,
  format,
});

const options = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
  { id: 'c', label: 'C' },
];

describe('validateAnswer: input', () => {
  it('obrigatório vazio falha e opcional vazio passa sem valor', () => {
    expect(validateAnswer(input('short_text'), '   ')).toEqual({ ok: false, message: 'Esta pergunta é obrigatória.' });
    expect(validateAnswer(input('short_text', false), '')).toEqual({ ok: true, value: undefined });
  });

  it('texto curto e longo respeitam os limites e são aparados', () => {
    expect(validateAnswer(input('short_text'), '  Ana  ')).toEqual({ ok: true, value: 'Ana' });
    expect(validateAnswer(input('short_text'), 'x'.repeat(LIMITS.shortText + 1)).ok).toBe(false);
    expect(validateAnswer(input('long_text'), 'x'.repeat(LIMITS.longText)).ok).toBe(true);
    expect(validateAnswer(input('long_text'), 'x'.repeat(LIMITS.longText + 1)).ok).toBe(false);
  });

  it('e-mail', () => {
    expect(validateAnswer(input('email'), ' Ana@Empresa.com ')).toEqual({ ok: true, value: 'ana@empresa.com' });
    expect(validateAnswer(input('email'), 'ana@').ok).toBe(false);
  });

  it('número aceita vírgula decimal e recusa texto', () => {
    expect(validateAnswer(input('number'), '12,5')).toEqual({ ok: true, value: 12.5 });
    expect(validateAnswer(input('number'), '120')).toEqual({ ok: true, value: 120 });
    expect(validateAnswer(input('number'), '12abc').ok).toBe(false);
  });

  it('data ISO válida', () => {
    expect(validateAnswer(input('date'), '2026-10-01')).toEqual({ ok: true, value: '2026-10-01' });
    expect(validateAnswer(input('date'), '2026-02-30').ok).toBe(false);
    expect(validateAnswer(input('date'), '01/10/2026').ok).toBe(false);
  });

  it('telefone normaliza para E.164', () => {
    expect(validateAnswer(input('phone'), '(11) 98765-4321')).toEqual({ ok: true, value: '+5511987654321' });
    expect(validateAnswer(input('phone'), '123').ok).toBe(false);
  });

  it('cpf valida e salva dígitos puros', () => {
    expect(validateAnswer(input('cpf'), '529.982.247-25')).toEqual({ ok: true, value: '52998224725' });
    expect(validateAnswer(input('cpf'), '111.111.111-11').ok).toBe(false);
    expect(validateAnswer(input('cpf'), '12345').ok).toBe(false);
  });

  it('cnpj valida e salva dígitos puros', () => {
    expect(validateAnswer(input('cnpj'), '11.222.333/0001-81')).toEqual({ ok: true, value: '11222333000181' });
    expect(validateAnswer(input('cnpj'), '00.000.000/0000-00').ok).toBe(false);
    expect(validateAnswer(input('cnpj'), '12345').ok).toBe(false);
  });
});

describe('normalizePhoneBR', () => {
  it.each([
    ['(11) 98765-4321', '+5511987654321'],
    ['+55 11 98765 4321', '+5511987654321'],
    ['11987654321', '+5511987654321'],
    ['011 98765-4321', '+5511987654321'],
    ['(21) 3456-7890', '+552134567890'],
    ['(99) 98765-4321', '+5599987654321'],
    ['(55) 98765-4321', '+5555987654321'],
  ])('%s vira %s', (raw, expected) => {
    expect(normalizePhoneBR(raw)).toBe(expected);
  });

  it.each([
    '1198765432',
    '(11) 88765-4321',
    '(05) 98765-4321',
    '(11) 1234-5678',
    '',
    '(20) 98765-4321',
    '(23) 98765-4321',
    '(30) 98765-4321',
    '(90) 98765-4321',
  ])('recusa %s', (raw) => {
    expect(normalizePhoneBR(raw)).toBeNull();
  });
});

describe('validateAnswer: escolhas', () => {
  const card: Question = { id: 'q', type: 'card', title: 't', required: true, options };
  const dropdown: Question = { id: 'q', type: 'dropdown', title: 't', required: false, options };

  it('card aceita só id existente', () => {
    expect(validateAnswer(card, 'b')).toEqual({ ok: true, value: 'b' });
    expect(validateAnswer(card, 'x')).toEqual({ ok: false, message: 'Escolha uma das opções.' });
    expect(validateAnswer(card, undefined)).toEqual({ ok: false, message: 'Esta pergunta é obrigatória.' });
  });

  it('dropdown opcional vazio passa', () => {
    expect(validateAnswer(dropdown, '')).toEqual({ ok: true, value: undefined });
  });

  it('checkbox deduplica, confere ids e limites', () => {
    const q: Question = { id: 'q', type: 'checkbox', title: 't', required: true, options, maxSelected: 2 };
    expect(validateAnswer(q, 'a')).toEqual({ ok: true, value: ['a'] });
    expect(validateAnswer(q, ['a', 'a', 'b'])).toEqual({ ok: true, value: ['a', 'b'] });
    expect(validateAnswer(q, ['a', 'b', 'c'])).toEqual({ ok: false, message: 'Escolha no máximo 2 opções.' });
    expect(validateAnswer(q, ['a', 'z']).ok).toBe(false);
    expect(validateAnswer(q, undefined)).toEqual({ ok: false, message: 'Escolha pelo menos 1 opção.' });
    const min2: Question = { ...q, minSelected: 2, maxSelected: undefined };
    expect(validateAnswer(min2, ['a'])).toEqual({ ok: false, message: 'Escolha pelo menos 2 opções.' });
    const optional: Question = { ...q, required: false, maxSelected: undefined };
    expect(validateAnswer(optional, undefined)).toEqual({ ok: true, value: undefined });
  });

  it('toggle', () => {
    const accept: Question = { id: 'q', type: 'toggle', title: 't', required: true, label: 'Aceito', mustBeTrue: true };
    expect(validateAnswer(accept, 'on')).toEqual({ ok: true, value: true });
    expect(validateAnswer(accept, undefined)).toEqual({ ok: false, message: 'É preciso aceitar para continuar.' });
    const free: Question = { id: 'q', type: 'toggle', title: 't', required: false, label: 'Quer?' };
    expect(validateAnswer(free, undefined)).toEqual({ ok: true, value: false });
  });
});

describe('toRawAnswer', () => {
  it('converte valores gravados de volta para o formato bruto', () => {
    expect(toRawAnswer('x')).toBe('x');
    expect(toRawAnswer(12.5)).toBe('12.5');
    expect(toRawAnswer(true)).toBe('on');
    expect(toRawAnswer(false)).toBe('');
    expect(toRawAnswer(['a'])).toEqual(['a']);
    expect(toRawAnswer(undefined)).toBeUndefined();
  });

  it('valor gravado revalida igual', () => {
    const phone = input('phone');
    const first = validateAnswer(phone, '(11) 98765-4321');
    expect(first.ok && validateAnswer(phone, toRawAnswer(first.value))).toEqual(first);
  });
});

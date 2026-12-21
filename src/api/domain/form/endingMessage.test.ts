import { describe, expect, it } from 'vitest';
import type { Question } from './Form';
import {
  collectEndingAnswers,
  greetingFor,
  isMessageQuestion,
  isWhatsappUrl,
  messageQuestionIds,
  renderMessage,
  resolveEndingRedirect,
} from './endingMessage';

const questions: Question[] = [
  { id: 'q_nome01', type: 'input', format: 'short_text', title: 'Seu nome?', required: true },
  { id: 'q_cpf001', type: 'input', format: 'cpf', title: 'Seu CPF?', required: true },
  { id: 'q_cnpj01', type: 'input', format: 'cnpj', title: 'Seu CNPJ?', required: false },
  {
    id: 'q_inter1',
    type: 'checkbox',
    title: 'Interesses',
    required: true,
    maxSelected: 3,
    options: [
      { id: 'o_pele01', label: 'Pele' },
      { id: 'o_corp01', label: 'Corpo' },
    ],
  },
  { id: 'q_lgpd01', type: 'toggle', title: 'Aceito', required: true, label: 'Aceito', mustBeTrue: true },
];

// 2026-12-21 em Brasília (UTC-3, sem horário de verão).
const at = (hhmm: string) => Date.parse(`2026-12-21T${hhmm}:00-03:00`);

describe('greetingFor (horário de Brasília)', () => {
  it.each([
    ['00:00', 'Boa noite'],
    ['04:59', 'Boa noite'],
    ['05:00', 'Bom dia'],
    ['11:59', 'Bom dia'],
    ['12:00', 'Boa tarde'],
    ['17:59', 'Boa tarde'],
    ['18:00', 'Boa noite'],
    ['23:59', 'Boa noite'],
  ])('%s é %s', (hhmm, expected) => {
    expect(greetingFor(at(hhmm))).toBe(expected);
  });

  it('usa Brasília mesmo com o servidor em outro fuso (UTC)', () => {
    // 14:30 UTC = 11:30 em Brasília.
    expect(greetingFor(Date.parse('2026-12-21T14:30:00Z'))).toBe('Bom dia');
  });
});

describe('isWhatsappUrl', () => {
  it('só wa.me com número de 8 a 15 dígitos', () => {
    expect(isWhatsappUrl('https://wa.me/5545999998888')).toBe(true);
    for (const url of [
      'http://wa.me/5545999998888',
      'https://wa.me/+5545999998888',
      'https://wa.me/123',
      'https://wa.me/5545999998888?text=oi',
      'https://wa.me.evil.com/5545999998888',
      'https://evil.com/https://wa.me/5545999998888',
      undefined,
    ]) {
      expect(isWhatsappUrl(url)).toBe(false);
    }
  });
});

describe('variáveis da mensagem', () => {
  it('CPF, CNPJ e o aceite da LGPD não são variáveis', () => {
    expect(questions.filter(isMessageQuestion).map((q) => q.id)).toEqual(['q_nome01', 'q_inter1']);
  });

  it('messageQuestionIds ignora saudação, perguntas inexistentes e sensíveis', () => {
    const message = '{{saudacao}} {{q_nome01}} {{q_cpf001}} {{q_lgpd01}} {{q_naoexi}} {{q_nome01}}';
    expect(messageQuestionIds(message, questions)).toEqual(['q_nome01']);
    expect(messageQuestionIds(undefined, questions)).toEqual([]);
  });

  it('collectEndingAnswers guarda só o citado, legível e cortado em 200 caracteres', () => {
    const answers = { q_nome01: 'A'.repeat(300), q_cpf001: '12345678909', q_inter1: ['o_pele01', 'o_corp01'] };
    const result = collectEndingAnswers('{{q_nome01}} {{q_inter1}} {{q_cpf001}}', questions, answers);
    expect(Object.keys(result).sort()).toEqual(['q_inter1', 'q_nome01']);
    expect(result.q_nome01).toHaveLength(200);
    expect(result.q_inter1).toBe('Pele, Corpo');
  });

  it('collectEndingAnswers respeita o orçamento total do cookie', () => {
    const many: Question[] = Array.from({ length: 20 }, (_, i) => ({
      id: `q_a${String(i).padStart(4, '0')}`,
      type: 'input',
      format: 'long_text',
      title: `P${i}`,
      required: false,
    }));
    const answers = Object.fromEntries(many.map((q) => [q.id, 'x'.repeat(200)]));
    const message = many.map((q) => `{{${q.id}}}`).join(' ');
    const total = Object.values(collectEndingAnswers(message, many, answers)).join('').length;
    expect(total).toBeLessThanOrEqual(2400);
  });

  it('sem resposta para a pergunta, nada é guardado', () => {
    expect(collectEndingAnswers('{{q_nome01}}', questions, {})).toEqual({});
  });
});

describe('renderMessage', () => {
  it('troca saudação e respostas', () => {
    expect(renderMessage('{{saudacao}}, sou {{q_nome01}}!', { q_nome01: 'Ana' }, at('15:00'))).toBe(
      'Boa tarde, sou Ana!',
    );
  });

  it('resposta ausente vira vazio e a mensagem segue; variável desconhecida some', () => {
    expect(renderMessage('{{saudacao}}, sou {{q_nome01}}. {{lixo}}Obrigado', {}, at('08:00'))).toBe(
      'Bom dia, sou . Obrigado',
    );
  });

  it('não reinterpreta variáveis que vieram dentro de uma resposta', () => {
    expect(renderMessage('Oi {{q_nome01}}', { q_nome01: '{{saudacao}}' }, at('08:00'))).toBe('Oi');
  });
});

describe('resolveEndingRedirect', () => {
  const wa = 'https://wa.me/5545999998888';

  it('com mensagem e link do WhatsApp acrescenta o texto codificado', () => {
    const url = resolveEndingRedirect(
      { redirectUrl: wa, message: 'Oi, sou {{q_nome01}}' },
      { q_nome01: 'José & Maria' },
      at('10:00'),
    );
    expect(url).toBe(`${wa}?text=${encodeURIComponent('Oi, sou José & Maria')}`);
  });

  it('sem mensagem, ou com link de outro site, devolve o link como está', () => {
    expect(resolveEndingRedirect({ redirectUrl: wa }, {}, at('10:00'))).toBe(wa);
    expect(resolveEndingRedirect({ redirectUrl: 'https://soila.com', message: 'Oi' }, {}, at('10:00'))).toBe(
      'https://soila.com',
    );
    expect(resolveEndingRedirect({ message: 'Oi' }, {}, at('10:00'))).toBeUndefined();
  });

  it('mensagem que resulta vazia mantém o link puro', () => {
    expect(resolveEndingRedirect({ redirectUrl: wa, message: '{{q_nome01}}' }, {}, at('10:00'))).toBe(wa);
  });
});

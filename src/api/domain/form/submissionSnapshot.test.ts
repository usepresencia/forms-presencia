import { describe, expect, it } from 'vitest';
import type { Question } from './Form';
import { buildSubmissionSnapshot } from './submissionSnapshot';

const questions: Question[] = [
  { id: 'q_nome01', type: 'input', format: 'short_text', title: 'Nome', required: true, contactField: 'name' },
  { id: 'q_email1', type: 'input', format: 'email', title: 'E-mail', required: true, contactField: 'email' },
  { id: 'q_whats1', type: 'input', format: 'phone', title: 'WhatsApp', required: true, contactField: 'phone' },
  { id: 'q_data01', type: 'input', format: 'date', title: 'Quando', required: false },
  { id: 'q_nume01', type: 'input', format: 'number', title: 'Quantos', required: false },
  { id: 'q_cpf001', type: 'input', format: 'cpf', title: 'CPF', required: false },
  { id: 'q_cnpj01', type: 'input', format: 'cnpj', title: 'CNPJ', required: false },
  {
    id: 'q_segm01',
    type: 'card',
    title: 'Segmento',
    required: true,
    options: [
      { id: 'o_saude1', label: 'Saúde' },
      { id: 'o_estet1', label: 'Estética' },
    ],
  },
  {
    id: 'q_cana01',
    type: 'checkbox',
    title: 'Canais',
    required: true,
    options: [
      { id: 'o_insta1', label: 'Instagram' },
      { id: 'o_whats1', label: 'WhatsApp' },
    ],
  },
  {
    id: 'q_equi01',
    type: 'dropdown',
    title: 'Equipe',
    required: false,
    options: [{ id: 'o_solo01', label: 'Só eu' }],
  },
  { id: 'q_lgpd01', type: 'toggle', title: 'Contato', required: true, label: 'Aceito' },
];

describe('buildSubmissionSnapshot', () => {
  it('monta o texto legível de cada tipo, na ordem das perguntas', () => {
    const { items, contact } = buildSubmissionSnapshot(questions, {
      q_nome01: 'Ana Souza',
      q_email1: 'ana@x.com',
      q_whats1: '+5511987654321',
      q_data01: '2026-10-05',
      q_nume01: 12.5,
      q_cpf001: '52998224725',
      q_cnpj01: '11222333000181',
      q_segm01: 'o_estet1',
      q_cana01: ['o_insta1', 'o_whats1'],
      q_equi01: 'o_solo01',
      q_lgpd01: true,
    });
    expect(items.map((item) => item.display)).toEqual([
      'Ana Souza',
      'ana@x.com',
      '(11) 98765-4321',
      '05/10/2026',
      '12,5',
      '529.982.247-25',
      '11.222.333/0001-81',
      'Estética',
      'Instagram, WhatsApp',
      'Só eu',
      'Sim',
    ]);
    expect(items[0]).toEqual({ questionId: 'q_nome01', title: 'Nome', type: 'input', display: 'Ana Souza' });
    expect(contact).toEqual({ name: 'Ana Souza', email: 'ana@x.com', phone: '+5511987654321' });
  });

  it('pergunta sem resposta fica em branco; aceite sem resposta é Não', () => {
    const { items, contact } = buildSubmissionSnapshot(questions, {});
    expect(items.map((item) => item.display)).toEqual(['', '', '', '', '', '', '', '', '', '', 'Não']);
    expect(contact).toEqual({});
  });

  it('opção que não existe mais no formulário aparece pelo id', () => {
    const { items } = buildSubmissionSnapshot([questions[7]], { q_segm01: 'o_sumiu1' });
    expect(items[0].display).toBe('o_sumiu1');
  });
});

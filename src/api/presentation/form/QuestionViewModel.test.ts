import type { Question } from '@/api/domain/form/Form';
import { formatPhoneBR } from '@/api/domain/form/formatPhone';
import { displayValue, toQuestionViewModel } from './QuestionViewModel';

const checkbox: Question = {
  id: 'q_canais',
  type: 'checkbox',
  title: 'Canais',
  required: true,
  maxSelected: 3,
  contactField: undefined,
  options: [{ id: 'a', label: 'A' }],
};

describe('toQuestionViewModel', () => {
  it('input de texto leva o mesmo limite de caracteres que o servidor valida', () => {
    const input = (format: 'short_text' | 'long_text' | 'email' | 'phone'): Question => ({
      id: 'q',
      type: 'input',
      format,
      title: 'T',
      required: true,
    });
    const ctx = { index: 0, total: 1 };
    expect(toQuestionViewModel(input('short_text'), ctx).maxLength).toBe(200);
    expect(toQuestionViewModel(input('email'), ctx).maxLength).toBe(200);
    expect(toQuestionViewModel(input('long_text'), ctx).maxLength).toBe(1000);
    expect(toQuestionViewModel(input('phone'), ctx)).not.toHaveProperty('maxLength');
  });

  it('não expõe regras nem contactField, só dica e navegação', () => {
    const vm = toQuestionViewModel(checkbox, { index: 0, total: 3 });
    expect(vm).toEqual({
      id: 'q_canais',
      type: 'checkbox',
      title: 'Canais',
      required: true,
      options: [{ id: 'a', label: 'A' }],
      hint: 'Escolha até 3.',
      canGoBack: false,
      isLast: false,
    });
    expect(vm).not.toHaveProperty('maxSelected');
    expect(vm).not.toHaveProperty('contactField');
  });

  it('dicas de seleção', () => {
    expect(
      toQuestionViewModel({ ...checkbox, minSelected: 2, maxSelected: undefined }, { index: 1, total: 2 }).hint,
    ).toBe('Escolha pelo menos 2.');
    expect(toQuestionViewModel({ ...checkbox, minSelected: 2, maxSelected: 3 }, { index: 1, total: 2 }).hint).toBe(
      'Escolha de 2 a 3.',
    );
  });

  it('última pergunta e voltar', () => {
    const vm = toQuestionViewModel(checkbox, { index: 2, total: 3, value: ['a'], error: 'Erro' });
    expect(vm).toMatchObject({ canGoBack: true, isLast: true, value: ['a'], error: 'Erro' });
  });

  it('input leva formato e placeholder; toggle leva rótulo e política', () => {
    expect(
      toQuestionViewModel(
        {
          id: 'q',
          type: 'input',
          format: 'email',
          title: 't',
          required: true,
          placeholder: 'p',
          contactField: 'email',
        },
        { index: 0, total: 1 },
      ),
    ).toMatchObject({ format: 'email', placeholder: 'p' });
    expect(
      toQuestionViewModel(
        {
          id: 'q',
          type: 'toggle',
          title: 't',
          required: true,
          label: 'Aceito',
          mustBeTrue: true,
          policyUrl: 'https://x',
        },
        { index: 0, total: 1 },
      ),
    ).toMatchObject({ label: 'Aceito', policyUrl: 'https://x' });
  });
});

describe('displayValue', () => {
  it('telefone gravado aparece formatado', () => {
    const phone: Question = { id: 'q', type: 'input', format: 'phone', title: 't', required: true };
    expect(displayValue(phone, '+5511987654321')).toBe('(11) 98765-4321');
    expect(formatPhoneBR('+552134567890')).toBe('(21) 3456-7890');
  });

  it('cpf e cnpj gravados aparecem formatados', () => {
    const cpf: Question = { id: 'q_cpf', type: 'input', format: 'cpf', title: 't', required: true };
    expect(displayValue(cpf, '52998224725')).toBe('529.982.247-25');
    const cnpj: Question = { id: 'q_cnpj', type: 'input', format: 'cnpj', title: 't', required: true };
    expect(displayValue(cnpj, '11222333000181')).toBe('11.222.333/0001-81');
  });

  it('outros valores passam pelo formato bruto', () => {
    const q: Question = { id: 'q', type: 'input', format: 'number', title: 't', required: true };
    expect(displayValue(q, 12.5)).toBe('12.5');
    expect(displayValue(q, undefined)).toBeUndefined();
  });
});

describe('policyUrl', () => {
  it('só passa URL https', () => {
    const toggle = (policyUrl: string): Question => ({
      id: 'q',
      type: 'toggle',
      title: 't',
      required: true,
      label: 'Aceito',
      policyUrl,
    });
    expect(toQuestionViewModel(toggle('https://x.com/p'), { index: 0, total: 1 }).policyUrl).toBe('https://x.com/p');
    expect(toQuestionViewModel(toggle('http://x.com/p'), { index: 0, total: 1 })).not.toHaveProperty('policyUrl');
    expect(toQuestionViewModel(toggle('javascript:alert(1)'), { index: 0, total: 1 })).not.toHaveProperty('policyUrl');
  });
});

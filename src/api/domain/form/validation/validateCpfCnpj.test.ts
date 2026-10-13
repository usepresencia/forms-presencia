import { formatCNPJ, formatCPF, isValidCNPJ, isValidCPF } from './validateCpfCnpj';

describe('isValidCPF', () => {
  it('valida CPFs reais válidos', () => {
    // CPFs com dígitos verificadores matematicamente válidos
    expect(isValidCPF('52998224725')).toBe(true);
    expect(isValidCPF('529.982.247-25')).toBe(true);
    expect(isValidCPF('00000000191')).toBe(true);
  });

  it('rejeita CPFs inválidos ou repetidos', () => {
    expect(isValidCPF('11111111111')).toBe(false);
    expect(isValidCPF('00000000000')).toBe(false);
    expect(isValidCPF('12345678901')).toBe(false);
    expect(isValidCPF('123')).toBe(false);
    expect(isValidCPF('')).toBe(false);
  });

  it('formata CPF', () => {
    expect(formatCPF('52998224725')).toBe('529.982.247-25');
  });
});

describe('isValidCNPJ', () => {
  it('valida CNPJs reais válidos', () => {
    expect(isValidCNPJ('11222333000181')).toBe(true);
    expect(isValidCNPJ('11.222.333/0001-81')).toBe(true);
    expect(isValidCNPJ('00000000000191')).toBe(true);
  });

  it('rejeita CNPJs inválidos ou repetidos', () => {
    expect(isValidCNPJ('11111111111111')).toBe(false);
    expect(isValidCNPJ('00000000000000')).toBe(false);
    expect(isValidCNPJ('11222333000100')).toBe(false);
    expect(isValidCNPJ('123')).toBe(false);
    expect(isValidCNPJ('')).toBe(false);
  });

  it('formata CNPJ', () => {
    expect(formatCNPJ('11222333000181')).toBe('11.222.333/0001-81');
  });
});

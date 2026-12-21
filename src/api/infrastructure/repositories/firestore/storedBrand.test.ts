import { describe, expect, it } from 'vitest';
import { parseStoredBrand } from './storedBrand';

const valid = {
  name: 'Clínica Demo',
  domain: 'https://example.com',
  logo: { url: 'https://cdn.example.com/logo.png', alt: 'Clínica Demo' },
  theme: { colors: { primary: '#0f766e', primaryLight: '#ccfbf1', primaryDark: '#115e59' } },
};

describe('parseStoredBrand', () => {
  it('usa o id do documento como tenantId', () => {
    expect(parseStoredBrand('tenant-demo', valid)).toEqual({ brand: { tenantId: 'tenant-demo', ...valid } });
  });

  it('aceita logoStyle e recusa valor desconhecido', () => {
    expect(parseStoredBrand('t', { ...valid, logoStyle: 'wordmark' })).toMatchObject({
      brand: { logoStyle: 'wordmark' },
    });
    expect(parseStoredBrand('t', { ...valid, logoStyle: 'banner' })).toEqual({ issues: ['logoStyle'] });
  });

  it('legalName: aceita texto e recusa vazio ou longo demais', () => {
    expect(parseStoredBrand('t', { ...valid, legalName: 'Soila Medical Institute' })).toMatchObject({
      brand: { legalName: 'Soila Medical Institute' },
    });
    expect(parseStoredBrand('t', { ...valid, legalName: '  ' })).toEqual({ issues: ['legalName'] });
    expect(parseStoredBrand('t', { ...valid, legalName: 'x'.repeat(121) })).toEqual({ issues: ['legalName'] });
  });

  it('lista os campos inválidos sem expor valores', () => {
    const result = parseStoredBrand('tenant-demo', { ...valid, name: '', theme: undefined });
    expect(result).toEqual({ issues: expect.arrayContaining(['name', 'theme']) });
  });

  it('documento que não é objeto', () => {
    expect(parseStoredBrand('tenant-demo', undefined)).toEqual({ issues: ['(documento)'] });
  });
});

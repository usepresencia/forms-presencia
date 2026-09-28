import { describe, expect, it } from 'vitest';
import { requestOrigin } from './requestOrigin';

describe('requestOrigin', () => {
  it('usa o protocolo que o proxy informa', () => {
    expect(requestOrigin('forms.presencia.com.br', 'https')).toBe('https://forms.presencia.com.br');
    expect(requestOrigin('forms.presencia.com.br', 'https,http')).toBe('https://forms.presencia.com.br');
  });

  it('sem protocolo informado: http no localhost, https no resto', () => {
    expect(requestOrigin('localhost:3000', null)).toBe('http://localhost:3000');
    expect(requestOrigin('demo.localhost:3000', null)).toBe('http://demo.localhost:3000');
    expect(requestOrigin('clinica.com.br', null)).toBe('https://clinica.com.br');
  });

  it('host malformado ou protocolo estranho não viram URL', () => {
    expect(requestOrigin('evil.com/x', 'https')).toBeUndefined();
    expect(requestOrigin('a b', 'https')).toBeUndefined();
    expect(requestOrigin(null, 'https')).toBeUndefined();
    expect(requestOrigin('clinica.com.br', 'javascript')).toBe('https://clinica.com.br');
  });
});

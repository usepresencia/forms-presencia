import { describe, expect, it } from 'vitest';
import { securityHeaders } from './headers';

describe('securityHeaders', () => {
  it('nenhuma resposta do forms entra em buscador: noindex e nofollow em todas as rotas', () => {
    expect(securityHeaders).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
  });
});

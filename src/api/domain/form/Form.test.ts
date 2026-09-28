import { isValidFormId } from './Form';
import { sessionCookieName } from './FormSession';

describe('isValidFormId', () => {
  it.each(['diag2026', 'abcdefgh', '12345678'])('aceita %s', (id) => {
    expect(isValidFormId(id)).toBe(true);
  });

  it.each(['diag202', 'diag20266', 'Diag2026', 'diag-026', '', '_next123'])('recusa %s', (id) => {
    expect(isValidFormId(id)).toBe(false);
  });
});

describe('sessionCookieName', () => {
  it('usa o prefixo fs_', () => {
    expect(sessionCookieName('diag2026')).toBe('fs_diag2026');
  });
});

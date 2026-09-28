import { cn } from './cn';

describe('cn', () => {
  it('junta classes e resolve conflitos do Tailwind', () => {
    const hidden = false;
    expect(cn('p-2', hidden && 'hidden', 'p-4')).toBe('p-4');
  });
});

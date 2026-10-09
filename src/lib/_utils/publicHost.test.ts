import { describe, expect, it } from 'vitest';
import { publicHost } from './publicHost';

const headers = (values: Record<string, string>) => ({ get: (name: string) => values[name] ?? null });

describe('publicHost', () => {
  it('prefere o host público que o proxy repassa', () => {
    // Redirect de server action: o Next remonta a página chamando a si mesmo em localhost:3000.
    expect(publicHost(headers({ host: 'localhost:3000', 'x-forwarded-host': 'forms.presencia.com.br' }))).toBe(
      'forms.presencia.com.br',
    );
  });

  it('usa o primeiro valor quando há mais de um proxy', () => {
    expect(publicHost(headers({ 'x-forwarded-host': 'forms.presencia.com.br, interno:3000' }))).toBe(
      'forms.presencia.com.br',
    );
  });

  it('sem proxy, usa o host da requisição', () => {
    expect(publicHost(headers({ host: 'localhost:3000' }))).toBe('localhost:3000');
    expect(publicHost(headers({}))).toBeNull();
  });
});

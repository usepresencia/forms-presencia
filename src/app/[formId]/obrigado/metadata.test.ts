import { beforeEach, describe, expect, it, vi } from 'vitest';

const { hostRef } = vi.hoisted(() => ({ hostRef: { value: 'demo.localhost:3000' } }));

vi.mock('next/headers', () => ({
  headers: async () => ({ get: (key: string) => (key === 'host' ? hostRef.value : null) }),
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw Object.assign(new Error('NEXT_NOT_FOUND'), { notFound: true });
  },
}));

process.env.FORMS_SESSION_SECRET = Buffer.alloc(32, 9).toString('base64');

import { generateMetadata } from './page';

beforeEach(() => {
  hostRef.value = 'demo.localhost:3000';
});

describe('metadata da tela de obrigado', () => {
  it('marca do tenant e prévia do formulário, com a origem da requisição', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ formId: 'demo2026' }) });
    expect(meta.title).toBe('Agende sua avaliação | Clínica Demo');
    expect(String(meta.metadataBase)).toBe('http://demo.localhost:3000/');
    expect(meta.alternates).toEqual({ canonical: '/demo2026' });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });
});
